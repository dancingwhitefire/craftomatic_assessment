import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import pg from "pg";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app.js";
import { PgRepository } from "./repo/pg.js";
import type { BatchRequest } from "./schema.js";

/**
 * Real-Postgres integration tests. These exercise the GiST exclusion constraint,
 * keyset pagination and batch atomicity against an actual database — the Part 4
 * integration layer. They run only when DATABASE_URL is set (point it at a local
 * or Testcontainers Postgres 14+); otherwise the suite is skipped.
 */
const DATABASE_URL = process.env.DATABASE_URL;
const __dirname = dirname(fileURLToPath(import.meta.url));

const COMPANY = "11111111-1111-1111-1111-111111111111";
const PROJECT = "22222222-2222-2222-2222-222222222222";
const RESOURCE = "33333333-3333-3333-3333-333333333333";

function emptyBatch(): BatchRequest {
  return {
    projects: { created: [], updated: [], deleted: [] },
    resources: { created: [], updated: [], deleted: [] },
  };
}

describe.skipIf(!DATABASE_URL)("PgRepository (real Postgres)", () => {
  let app: FastifyInstance;
  let repo: PgRepository;
  let pool: pg.Pool;

  beforeAll(async () => {
    pool = new pg.Pool({ connectionString: DATABASE_URL });
    const sql = await readFile(join(__dirname, "..", "migrations", "0001_init.sql"), "utf8");
    await pool.query(sql);
    repo = new PgRepository(DATABASE_URL!);
    app = await buildApp({ repo });
  });

  afterAll(async () => {
    await repo.close();
    await pool.end();
  });

  beforeEach(async () => {
    await pool.query("TRUNCATE resource_assignment, project_assignment, idempotency_key");
  });

  it("creates and reads back via the viewport (datemultirange overlap query)", async () => {
    const pa = {
      id: randomUUID(),
      companyId: COMPANY,
      projectId: PROJECT,
      days: ["2026-04-20", "2026-04-22"], // gap on the 21st -> two daterange runs
      description: "pg",
      includeWeekends: false,
    };
    const batch = emptyBatch();
    batch.projects.created.push(pa);

    const post = await app.inject({ method: "POST", url: `/api/companies/${COMPANY}/assignments/batch`, payload: batch });
    expect(post.statusCode).toBe(200);

    const get = await app.inject({ method: "GET", url: `/api/companies/${COMPANY}/project-assignments?from=2026-04-19&to=2026-04-25` });
    const items = get.json().items;
    expect(items).toHaveLength(1);
    expect(items[0].days).toEqual(["2026-04-20", "2026-04-22"]);
  });

  it("enforces the no-double-booking exclusion constraint (23P01 -> 409) and rolls back the batch", async () => {
    const mk = (paDays: string[], raDays: string[]) => {
      const paId = randomUUID();
      const b = emptyBatch();
      b.projects.created.push({ id: paId, companyId: COMPANY, projectId: PROJECT, days: paDays, description: "x", includeWeekends: false });
      b.resources.created.push({
        id: randomUUID(), companyId: COMPANY, kind: "user", resourceId: RESOURCE, projectId: PROJECT,
        assignmentId: paId, days: raDays, description: "x", isAllDay: true, startTime: "07:00", endTime: "17:00",
      });
      return b;
    };

    const r1 = await app.inject({ method: "POST", url: `/api/companies/${COMPANY}/assignments/batch`, payload: mk(["2026-04-20", "2026-04-21"], ["2026-04-20", "2026-04-21"]) });
    expect(r1.statusCode).toBe(200);

    const r2 = await app.inject({ method: "POST", url: `/api/companies/${COMPANY}/assignments/batch`, payload: mk(["2026-04-21", "2026-04-22"], ["2026-04-21", "2026-04-22"]) });
    expect(r2.statusCode).toBe(409);

    // The whole second batch rolled back: only the first project assignment exists.
    const get = await app.inject({ method: "GET", url: `/api/companies/${COMPANY}/project-assignments?from=2026-04-19&to=2026-04-26` });
    expect(get.json().items).toHaveLength(1);
  });

  it("paginates by keyset cursor", async () => {
    // Insert 5 single-day project assignments on consecutive days.
    for (let i = 0; i < 5; i++) {
      const b = emptyBatch();
      b.projects.created.push({
        id: randomUUID(), companyId: COMPANY, projectId: randomUUID(),
        days: [`2026-04-${20 + i}`], description: `p${i}`, includeWeekends: false,
      });
      await app.inject({ method: "POST", url: `/api/companies/${COMPANY}/assignments/batch`, payload: b });
    }
    const first = await app.inject({ method: "GET", url: `/api/companies/${COMPANY}/project-assignments?from=2026-04-01&to=2026-04-30&limit=2` });
    const p1 = first.json();
    expect(p1.items).toHaveLength(2);
    expect(p1.nextCursor).toBeTruthy();

    const second = await app.inject({ method: "GET", url: `/api/companies/${COMPANY}/project-assignments?from=2026-04-01&to=2026-04-30&limit=2&cursor=${p1.nextCursor}` });
    expect(second.json().items).toHaveLength(2);
    // No overlap between pages.
    const ids1 = p1.items.map((x: { id: string }) => x.id);
    const ids2 = second.json().items.map((x: { id: string }) => x.id);
    expect(ids1.some((id: string) => ids2.includes(id))).toBe(false);
  });
});
