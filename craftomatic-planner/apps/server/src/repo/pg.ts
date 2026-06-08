import { randomUUID } from "node:crypto";
import pg from "pg";
import { isoToEpochDay, epochDayToISO, type EpochDay } from "@craftomatic/domain";
import type {
  ProjectAssignmentDTO,
  ResourceAssignmentDTO,
  BatchRequest,
  BatchResponse,
  ResourceKindDTO,
} from "../schema.js";
import { type AssignmentRepository, type Page, type ViewportArgs, DoubleBookingError } from "./types.js";

const { Pool } = pg;

/** Build a Postgres `datemultirange` literal from a set of epoch days (gaps preserved). */
function daysToMultirange(daysIso: string[]): string {
  const days = [...new Set(daysIso.map(isoToEpochDay))].sort((a, b) => a - b);
  const ranges: string[] = [];
  let runStart: EpochDay | null = null;
  let prev: EpochDay | null = null;
  const flush = () => {
    if (runStart !== null && prev !== null) {
      ranges.push(`[${epochDayToISO(runStart)},${epochDayToISO(prev + 1)})`); // [start, end+1)
    }
  };
  for (const d of days) {
    if (runStart === null) runStart = prev = d;
    else if (prev !== null && d === prev + 1) prev = d;
    else {
      flush();
      runStart = prev = d;
    }
  }
  flush();
  return `{${ranges.join(",")}}`;
}

/**
 * Production repository. The schema (see migrations/0001_init.sql) stores each
 * assignment's day-set as a `datemultirange` with a GiST index, and enforces
 * "no resource double-booked" with a btree_gist EXCLUSION constraint — moving a
 * critical invariant out of fragile client code (Part 2 §2.7).
 */
export class PgRepository implements AssignmentRepository {
  private pool: pg.Pool;
  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString });
  }

  async listProjectAssignments(args: ViewportArgs): Promise<Page<ProjectAssignmentDTO>> {
    const cur = decodeCursor(args.cursor);
    const { rows } = await this.pool.query(
      `SELECT id, company_id, project_id, days, description, include_weekends, version,
              lower(during) AS lo
       FROM project_assignment
       WHERE company_id = $1
         AND during && datemultirange(daterange($2::date, ($3::date + 1)))
         AND ($4::date IS NULL OR (lower(during), id) > ($4::date, $5::uuid))
       ORDER BY lower(during), id
       LIMIT $6`,
      [args.companyId, args.from, args.to, cur?.lo ?? null, cur?.id ?? null, args.limit],
    );
    return this.toPage(rows.map(rowToPa), args.limit, (r) => encodeCursor(isoOf(r.lo), r.id), rows);
  }

  async listResourceAssignments(
    args: ViewportArgs & { kind: ResourceKindDTO },
  ): Promise<Page<ResourceAssignmentDTO>> {
    const cur = decodeCursor(args.cursor);
    const { rows } = await this.pool.query(
      `SELECT id, company_id, kind, resource_id, project_id, assignment_id, days, description,
              is_all_day, start_time, end_time, version, lower(during) AS lo
       FROM resource_assignment
       WHERE company_id = $1 AND kind = $2
         AND during && datemultirange(daterange($3::date, ($4::date + 1)))
         AND ($5::date IS NULL OR (lower(during), id) > ($5::date, $6::uuid))
       ORDER BY lower(during), id
       LIMIT $7`,
      [args.companyId, args.kind, args.from, args.to, cur?.lo ?? null, cur?.id ?? null, args.limit],
    );
    return this.toPage(rows.map(rowToRa), args.limit, (r) => encodeCursor(isoOf(r.lo), r.id), rows);
  }

  private toPage<T>(items: T[], limit: number, cursorOf: (raw: any) => string, raw: any[]): Page<T> {
    const nextCursor = items.length === limit && raw.length > 0 ? cursorOf(raw[raw.length - 1]) : null;
    return { items, nextCursor };
  }

  async applyBatch(companyId: string, batch: BatchRequest): Promise<BatchResponse> {
    const client = await this.pool.connect();
    const idRemap: Record<string, string> = {};
    try {
      await client.query("BEGIN");

      const touchedProjects: string[] = [];
      for (const pa of batch.projects.created) {
        const id = randomUUID();
        idRemap[pa.id] = id;
        await client.query(
          `INSERT INTO project_assignment
             (id, company_id, project_id, during, days, description, include_weekends)
           VALUES ($1,$2,$3,$4::datemultirange,$5::date[],$6,$7)`,
          [id, companyId, pa.projectId, daysToMultirange(pa.days), pa.days, pa.description, pa.includeWeekends],
        );
        touchedProjects.push(id);
      }
      for (const pa of batch.projects.updated) {
        await client.query(
          `UPDATE project_assignment
             SET during=$3::datemultirange, days=$4::date[], description=$5,
                 include_weekends=$6, updated_at=now(), version=version+1
           WHERE id=$1 AND company_id=$2`,
          [pa.id, companyId, daysToMultirange(pa.days), pa.days, pa.description, pa.includeWeekends],
        );
        touchedProjects.push(pa.id);
      }
      if (batch.projects.deleted.length) {
        await client.query(
          `DELETE FROM project_assignment WHERE company_id=$1 AND id = ANY($2::uuid[])`,
          [companyId, batch.projects.deleted],
        );
      }

      const touchedResources: string[] = [];
      for (const ra of batch.resources.created) {
        const id = randomUUID();
        idRemap[ra.id] = id;
        const assignmentId = idRemap[ra.assignmentId] ?? ra.assignmentId;
        await client.query(
          `INSERT INTO resource_assignment
             (id, company_id, kind, resource_id, project_id, assignment_id, during, days,
              description, is_all_day, start_time, end_time)
           VALUES ($1,$2,$3,$4,$5,$6,$7::datemultirange,$8::date[],$9,$10,$11,$12)`,
          [id, companyId, ra.kind, ra.resourceId, ra.projectId, assignmentId,
           daysToMultirange(ra.days), ra.days, ra.description, ra.isAllDay, ra.startTime, ra.endTime],
        );
        touchedResources.push(id);
      }
      for (const ra of batch.resources.updated) {
        const assignmentId = idRemap[ra.assignmentId] ?? ra.assignmentId;
        await client.query(
          `UPDATE resource_assignment
             SET assignment_id=$3, during=$4::datemultirange, days=$5::date[], description=$6,
                 is_all_day=$7, start_time=$8, end_time=$9, updated_at=now(), version=version+1
           WHERE id=$1 AND company_id=$2`,
          [ra.id, companyId, assignmentId, daysToMultirange(ra.days), ra.days, ra.description,
           ra.isAllDay, ra.startTime, ra.endTime],
        );
        touchedResources.push(ra.id);
      }
      if (batch.resources.deleted.length) {
        await client.query(
          `DELETE FROM resource_assignment WHERE company_id=$1 AND id = ANY($2::uuid[])`,
          [companyId, batch.resources.deleted],
        );
      }

      const projects = await this.fetchProjects(client, companyId, touchedProjects);
      const resources = await this.fetchResources(client, companyId, touchedResources);

      await client.query("COMMIT");
      return { projects, resources, idRemap };
    } catch (err) {
      await client.query("ROLLBACK");
      // 23P01 = exclusion_violation -> a double-booking was attempted.
      if (err && typeof err === "object" && (err as { code?: string }).code === "23P01") {
        throw new DoubleBookingError("unknown", "unknown");
      }
      throw err;
    } finally {
      client.release();
    }
  }

  private async fetchProjects(c: pg.PoolClient, companyId: string, ids: string[]): Promise<ProjectAssignmentDTO[]> {
    if (!ids.length) return [];
    const { rows } = await c.query(
      `SELECT id, company_id, project_id, days, description, include_weekends, version
       FROM project_assignment WHERE company_id=$1 AND id = ANY($2::uuid[])`,
      [companyId, ids],
    );
    return rows.map(rowToPa);
  }
  private async fetchResources(c: pg.PoolClient, companyId: string, ids: string[]): Promise<ResourceAssignmentDTO[]> {
    if (!ids.length) return [];
    const { rows } = await c.query(
      `SELECT id, company_id, kind, resource_id, project_id, assignment_id, days, description,
              is_all_day, start_time, end_time, version
       FROM resource_assignment WHERE company_id=$1 AND id = ANY($2::uuid[])`,
      [companyId, ids],
    );
    return rows.map(rowToRa);
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

function isoOf(d: unknown): string {
  return d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10);
}

function rowToPa(r: any): ProjectAssignmentDTO {
  return {
    id: r.id,
    companyId: r.company_id,
    projectId: r.project_id,
    days: (r.days as (Date | string)[]).map(isoOf),
    description: r.description,
    includeWeekends: r.include_weekends,
    version: r.version,
  };
}
function rowToRa(r: any): ResourceAssignmentDTO {
  return {
    id: r.id,
    companyId: r.company_id,
    kind: r.kind,
    resourceId: r.resource_id,
    projectId: r.project_id,
    assignmentId: r.assignment_id,
    days: (r.days as (Date | string)[]).map(isoOf),
    description: r.description,
    isAllDay: r.is_all_day,
    startTime: r.start_time,
    endTime: r.end_time,
    version: r.version,
  };
}

function encodeCursor(lo: string, id: string): string {
  return Buffer.from(`${lo}:${id}`).toString("base64url");
}
function decodeCursor(cursor: string | undefined): { lo: string; id: string } | null {
  if (!cursor) return null;
  const raw = Buffer.from(cursor, "base64url").toString();
  const idx = raw.indexOf(":");
  return { lo: raw.slice(0, idx), id: raw.slice(idx + 1) };
}
