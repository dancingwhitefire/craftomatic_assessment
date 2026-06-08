import type { FastifyInstance } from "fastify";
import { batchRequest, viewportQuery } from "../schema.js";
import type { AssignmentRepository } from "../repo/types.js";
import { DoubleBookingError } from "../repo/types.js";
import { IdempotencyStore } from "../idempotency.js";

export interface RouteDeps {
  repo: AssignmentRepository;
  idempotency: IdempotencyStore;
}

export async function registerAssignmentRoutes(app: FastifyInstance, deps: RouteDeps): Promise<void> {
  const { repo, idempotency } = deps;
  const base = "/api/companies/:companyId";

  // Viewport read — project assignments overlapping [from, to], keyset-paginated.
  app.get(`${base}/project-assignments`, async (req, reply) => {
    const { companyId } = req.params as { companyId: string };
    const parsed = viewportQuery.safeParse(req.query);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    const page = await repo.listProjectAssignments({ companyId, ...parsed.data });
    return reply.send(page);
  });

  // Viewport read — resource assignments of one kind (user|team|vehicle).
  app.get(`${base}/resource-assignments`, async (req, reply) => {
    const { companyId } = req.params as { companyId: string };
    const parsed = viewportQuery.safeParse(req.query);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    if (!parsed.data.kind) return reply.code(400).send({ error: "kind is required" });
    const page = await repo.listResourceAssignments({
      companyId,
      kind: parsed.data.kind,
      from: parsed.data.from,
      to: parsed.data.to,
      cursor: parsed.data.cursor,
      limit: parsed.data.limit,
    });
    return reply.send(page);
  });

  // Atomic batch write (the outbox target). Idempotent via the Idempotency-Key header.
  app.post(`${base}/assignments/batch`, async (req, reply) => {
    const { companyId } = req.params as { companyId: string };
    const idemKey = req.headers["idempotency-key"];

    if (typeof idemKey === "string") {
      const cached = idempotency.get(`${companyId}:${idemKey}`);
      if (cached !== undefined) return reply.header("Idempotent-Replay", "true").send(cached);
    }

    const parsed = batchRequest.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });

    try {
      const result = await repo.applyBatch(companyId, parsed.data);
      if (typeof idemKey === "string") idempotency.set(`${companyId}:${idemKey}`, result);
      return reply.send(result);
    } catch (err) {
      if (err instanceof DoubleBookingError) {
        return reply.code(409).send({
          error: "double_booking",
          message: err.message,
          resourceId: err.resourceId,
          conflictingId: err.conflictingId,
        });
      }
      req.log.error(err);
      return reply.code(500).send({ error: "internal_error" });
    }
  });
}
