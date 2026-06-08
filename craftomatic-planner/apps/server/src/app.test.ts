import { describe, it, expect, beforeEach } from "vitest";
import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app.js";
import { MemoryRepository } from "./repo/memory.js";
import type { BatchRequest } from "./schema.js";

const COMPANY = "11111111-1111-1111-1111-111111111111";
const PROJECT = "22222222-2222-2222-2222-222222222222";
const RESOURCE = "33333333-3333-3333-3333-333333333333";

function emptyBatch(): BatchRequest {
  return {
    projects: { created: [], updated: [], deleted: [] },
    resources: { created: [], updated: [], deleted: [] },
  };
}

function projectCreate(days: string[]) {
  return {
    id: randomUUID(),
    companyId: COMPANY,
    projectId: PROJECT,
    days,
    description: "test",
    includeWeekends: false,
  };
}

function resourceCreate(assignmentId: string, days: string[], resourceId = RESOURCE) {
  return {
    id: randomUUID(),
    companyId: COMPANY,
    kind: "user" as const,
    resourceId,
    projectId: PROJECT,
    assignmentId,
    days,
    description: "test",
    isAllDay: true,
    startTime: "07:00",
    endTime: "17:00",
  };
}

describe("assignment API (memory repo)", () => {
  let app: FastifyInstance;
  let repo: MemoryRepository;

  beforeEach(async () => {
    repo = new MemoryRepository();
    app = await buildApp({ repo });
  });

  it("creates a project assignment and reads it back in the viewport", async () => {
    const pa = projectCreate(["2026-04-20", "2026-04-21"]);
    const batch = emptyBatch();
    batch.projects.created.push(pa);

    const post = await app.inject({
      method: "POST",
      url: `/api/companies/${COMPANY}/assignments/batch`,
      payload: batch,
    });
    expect(post.statusCode).toBe(200);
    const body = post.json();
    expect(body.projects).toHaveLength(1);
    // The server assigns a canonical id and returns the remap (review R2).
    expect(body.idRemap[pa.id]).toBeDefined();
    expect(body.projects[0].id).toBe(body.idRemap[pa.id]);

    const get = await app.inject({
      method: "GET",
      url: `/api/companies/${COMPANY}/project-assignments?from=2026-04-19&to=2026-04-26`,
    });
    expect(get.statusCode).toBe(200);
    expect(get.json().items).toHaveLength(1);
  });

  it("re-links a child to its parent's canonical id within one batch", async () => {
    const pa = projectCreate(["2026-04-20", "2026-04-21"]);
    const ra = resourceCreate(pa.id, ["2026-04-20", "2026-04-21"]); // references the temp parent id
    const batch = emptyBatch();
    batch.projects.created.push(pa);
    batch.resources.created.push(ra);

    const res = await app.inject({
      method: "POST",
      url: `/api/companies/${COMPANY}/assignments/batch`,
      payload: batch,
    });
    const body = res.json();
    const serverParentId = body.idRemap[pa.id];
    expect(body.resources[0].assignmentId).toBe(serverParentId);
  });

  it("is idempotent: replaying a key does not double-apply", async () => {
    const pa = projectCreate(["2026-04-20"]);
    const batch = emptyBatch();
    batch.projects.created.push(pa);
    const headers = { "idempotency-key": "key-123" };

    const first = await app.inject({ method: "POST", url: `/api/companies/${COMPANY}/assignments/batch`, payload: batch, headers });
    const second = await app.inject({ method: "POST", url: `/api/companies/${COMPANY}/assignments/batch`, payload: batch, headers });

    expect(second.headers["idempotent-replay"]).toBe("true");
    expect(first.json().idRemap).toEqual(second.json().idRemap);

    const get = await app.inject({ method: "GET", url: `/api/companies/${COMPANY}/project-assignments?from=2026-04-19&to=2026-04-26` });
    expect(get.json().items).toHaveLength(1); // not 2
  });

  it("rejects double-booking a resource with 409 (mirrors the DB exclusion constraint)", async () => {
    // First booking succeeds.
    const pa1 = projectCreate(["2026-04-20", "2026-04-21"]);
    const b1 = emptyBatch();
    b1.projects.created.push(pa1);
    b1.resources.created.push(resourceCreate(pa1.id, ["2026-04-20", "2026-04-21"]));
    const r1 = await app.inject({ method: "POST", url: `/api/companies/${COMPANY}/assignments/batch`, payload: b1 });
    expect(r1.statusCode).toBe(200);

    // Overlapping booking for the same resource is rejected...
    const pa2 = projectCreate(["2026-04-21", "2026-04-22"]);
    const b2 = emptyBatch();
    b2.projects.created.push(pa2);
    b2.resources.created.push(resourceCreate(pa2.id, ["2026-04-21", "2026-04-22"]));
    const r2 = await app.inject({ method: "POST", url: `/api/companies/${COMPANY}/assignments/batch`, payload: b2 });
    expect(r2.statusCode).toBe(409);
    expect(r2.json().error).toBe("double_booking");

    // ...and the whole batch rolled back (the project from b2 was not persisted).
    const get = await app.inject({ method: "GET", url: `/api/companies/${COMPANY}/project-assignments?from=2026-04-19&to=2026-04-26` });
    expect(get.json().items).toHaveLength(1);
  });

  it("rejects invalid payloads with 400", async () => {
    const res = await app.inject({
      method: "POST",
      url: `/api/companies/${COMPANY}/assignments/batch`,
      payload: { projects: { created: [{ id: "not-a-uuid" }] } },
    });
    expect(res.statusCode).toBe(400);
  });
});
