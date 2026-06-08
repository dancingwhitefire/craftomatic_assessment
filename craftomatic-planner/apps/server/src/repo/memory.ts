import { randomUUID } from "node:crypto";
import { isoToEpochDay, epochDayToISO, type EpochDay } from "@craftomatic/domain";
import type {
  ProjectAssignmentDTO,
  ResourceAssignmentDTO,
  BatchRequest,
  BatchResponse,
  ResourceKindDTO,
} from "../schema.js";
import { type AssignmentRepository, type Page, type ViewportArgs, DoubleBookingError } from "./types.js";

interface PARow {
  id: string;
  companyId: string;
  projectId: string;
  days: EpochDay[];
  description: string;
  includeWeekends: boolean;
  version: number;
}
interface RARow {
  id: string;
  companyId: string;
  kind: ResourceKindDTO;
  resourceId: string;
  projectId: string;
  assignmentId: string;
  days: EpochDay[];
  description: string;
  isAllDay: boolean;
  startTime: string;
  endTime: string;
  version: number;
}

const sortDays = (days: EpochDay[]): EpochDay[] => [...new Set(days)].sort((a, b) => a - b);
const firstDay = (days: EpochDay[]): EpochDay => days[0] ?? Number.MAX_SAFE_INTEGER;

function overlaps(days: EpochDay[], from: EpochDay, to: EpochDay): boolean {
  if (days.length === 0) return false;
  return days[0]! <= to && days[days.length - 1]! >= from;
}

function shareADay(a: EpochDay[], b: EpochDay[]): boolean {
  const set = new Set(a);
  return b.some((d) => set.has(d));
}

function encodeCursor(day: EpochDay, id: string): string {
  return Buffer.from(`${day}:${id}`).toString("base64url");
}
function decodeCursor(cursor: string | undefined): { day: EpochDay; id: string } | null {
  if (!cursor) return null;
  const [day, id] = Buffer.from(cursor, "base64url").toString().split(":");
  return { day: Number(day), id: id ?? "" };
}

/** After cursor (keyset on (firstDay, id)). */
function afterCursor(day: EpochDay, id: string, cursor: { day: EpochDay; id: string } | null): boolean {
  if (!cursor) return true;
  return day > cursor.day || (day === cursor.day && id > cursor.id);
}

export class MemoryRepository implements AssignmentRepository {
  private projects = new Map<string, PARow>();
  private resources = new Map<string, RARow>();

  async reset(): Promise<void> {
    this.projects.clear();
    this.resources.clear();
  }

  async listProjectAssignments(args: ViewportArgs): Promise<Page<ProjectAssignmentDTO>> {
    const from = isoToEpochDay(args.from);
    const to = isoToEpochDay(args.to);
    const cursor = decodeCursor(args.cursor);
    const rows = [...this.projects.values()]
      .filter((r) => r.companyId === args.companyId && overlaps(r.days, from, to))
      .sort((a, b) => firstDay(a.days) - firstDay(b.days) || a.id.localeCompare(b.id))
      .filter((r) => afterCursor(firstDay(r.days), r.id, cursor));

    const pageRows = rows.slice(0, args.limit);
    const next =
      pageRows.length === args.limit && pageRows.length > 0
        ? encodeCursor(firstDay(pageRows[pageRows.length - 1]!.days), pageRows[pageRows.length - 1]!.id)
        : null;
    return { items: pageRows.map(paToDTO), nextCursor: next };
  }

  async listResourceAssignments(
    args: ViewportArgs & { kind: ResourceKindDTO },
  ): Promise<Page<ResourceAssignmentDTO>> {
    const from = isoToEpochDay(args.from);
    const to = isoToEpochDay(args.to);
    const cursor = decodeCursor(args.cursor);
    const rows = [...this.resources.values()]
      .filter(
        (r) => r.companyId === args.companyId && r.kind === args.kind && overlaps(r.days, from, to),
      )
      .sort((a, b) => firstDay(a.days) - firstDay(b.days) || a.id.localeCompare(b.id))
      .filter((r) => afterCursor(firstDay(r.days), r.id, cursor));

    const pageRows = rows.slice(0, args.limit);
    const next =
      pageRows.length === args.limit && pageRows.length > 0
        ? encodeCursor(firstDay(pageRows[pageRows.length - 1]!.days), pageRows[pageRows.length - 1]!.id)
        : null;
    return { items: pageRows.map(raToDTO), nextCursor: next };
  }

  async applyBatch(companyId: string, batch: BatchRequest): Promise<BatchResponse> {
    // Work on copies so a constraint violation rolls the whole batch back (atomicity).
    const nextProjects = new Map(this.projects);
    const nextResources = new Map(this.resources);
    const idRemap: Record<string, string> = {};

    // 1) Created project assignments get fresh server ids (client ids are temporary).
    for (const pa of batch.projects.created) {
      const serverId = randomUUID();
      idRemap[pa.id] = serverId;
      nextProjects.set(serverId, paFromDTO({ ...pa, id: serverId, companyId }));
    }
    // 2) Updated project assignments (must exist, tenant-scoped).
    for (const pa of batch.projects.updated) {
      const existing = nextProjects.get(pa.id);
      if (!existing || existing.companyId !== companyId) continue;
      nextProjects.set(pa.id, { ...paFromDTO({ ...pa, companyId }), version: existing.version + 1 });
    }
    // 3) Deleted project assignments (cascade to children).
    for (const id of batch.projects.deleted) {
      const existing = nextProjects.get(id);
      if (!existing || existing.companyId !== companyId) continue;
      nextProjects.delete(id);
      for (const [rid, r] of nextResources) if (r.assignmentId === id) nextResources.delete(rid);
    }

    // 4) Created resource assignments — fresh ids, re-link to remapped parents.
    for (const ra of batch.resources.created) {
      const serverId = randomUUID();
      idRemap[ra.id] = serverId;
      const assignmentId = idRemap[ra.assignmentId] ?? ra.assignmentId;
      nextResources.set(serverId, raFromDTO({ ...ra, id: serverId, assignmentId, companyId }));
    }
    // 5) Updated resource assignments.
    for (const ra of batch.resources.updated) {
      const existing = nextResources.get(ra.id);
      if (!existing || existing.companyId !== companyId) continue;
      const assignmentId = idRemap[ra.assignmentId] ?? ra.assignmentId;
      nextResources.set(ra.id, {
        ...raFromDTO({ ...ra, assignmentId, companyId }),
        version: existing.version + 1,
      });
    }
    // 6) Deleted resource assignments.
    for (const id of batch.resources.deleted) {
      const existing = nextResources.get(id);
      if (!existing || existing.companyId !== companyId) continue;
      nextResources.delete(id);
    }

    // 7) Enforce the no-double-booking invariant (mirrors the Postgres exclusion constraint).
    this.assertNoDoubleBooking(nextResources);

    // Commit only after validation succeeds.
    this.projects = nextProjects;
    this.resources = nextResources;

    const touchedProjects = [
      ...batch.projects.created.map((p) => idRemap[p.id]!),
      ...batch.projects.updated.map((p) => p.id),
    ];
    const touchedResources = [
      ...batch.resources.created.map((r) => idRemap[r.id]!),
      ...batch.resources.updated.map((r) => r.id),
    ];

    return {
      projects: touchedProjects.map((id) => paToDTO(this.projects.get(id)!)).filter(Boolean),
      resources: touchedResources.map((id) => raToDTO(this.resources.get(id)!)).filter(Boolean),
      idRemap,
    };
  }

  private assertNoDoubleBooking(resources: Map<string, RARow>): void {
    const byResource = new Map<string, RARow[]>();
    for (const r of resources.values()) {
      const arr = byResource.get(r.resourceId) ?? [];
      arr.push(r);
      byResource.set(r.resourceId, arr);
    }
    for (const list of byResource.values()) {
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          if (shareADay(list[i]!.days, list[j]!.days)) {
            throw new DoubleBookingError(list[i]!.resourceId, list[j]!.id);
          }
        }
      }
    }
  }

  // --- seeding -------------------------------------------------------------

  seedProject(row: Omit<PARow, "version">): void {
    this.projects.set(row.id, { ...row, version: 1 });
  }
  seedResource(row: Omit<RARow, "version">): void {
    this.resources.set(row.id, { ...row, version: 1 });
  }
}

// --- row <-> DTO ------------------------------------------------------------

function paToDTO(r: PARow): ProjectAssignmentDTO {
  return {
    id: r.id,
    companyId: r.companyId,
    projectId: r.projectId,
    days: r.days.map(epochDayToISO),
    description: r.description,
    includeWeekends: r.includeWeekends,
    version: r.version,
  };
}
function paFromDTO(d: ProjectAssignmentDTO): PARow {
  return {
    id: d.id,
    companyId: d.companyId,
    projectId: d.projectId,
    days: sortDays(d.days.map(isoToEpochDay)),
    description: d.description,
    includeWeekends: d.includeWeekends,
    version: d.version ?? 1,
  };
}
function raToDTO(r: RARow): ResourceAssignmentDTO {
  return {
    id: r.id,
    companyId: r.companyId,
    kind: r.kind,
    resourceId: r.resourceId,
    projectId: r.projectId,
    assignmentId: r.assignmentId,
    days: r.days.map(epochDayToISO),
    description: r.description,
    isAllDay: r.isAllDay,
    startTime: r.startTime,
    endTime: r.endTime,
    version: r.version,
  };
}
function raFromDTO(d: ResourceAssignmentDTO): RARow {
  return {
    id: d.id,
    companyId: d.companyId,
    kind: d.kind,
    resourceId: d.resourceId,
    projectId: d.projectId,
    assignmentId: d.assignmentId,
    days: sortDays(d.days.map(isoToEpochDay)),
    description: d.description,
    isAllDay: d.isAllDay,
    startTime: d.startTime,
    endTime: d.endTime,
    version: d.version ?? 1,
  };
}
