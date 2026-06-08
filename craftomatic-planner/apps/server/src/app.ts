import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import { registerAssignmentRoutes } from "./routes/assignments.js";
import type { AssignmentRepository } from "./repo/types.js";
import { IdempotencyStore } from "./idempotency.js";

export interface AppOptions {
  repo: AssignmentRepository;
  logger?: boolean;
}

export async function buildApp(opts: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger: opts.logger ?? false });
  await app.register(cors, { origin: true, exposedHeaders: ["Idempotent-Replay"] });

  app.get("/health", async () => ({ ok: true }));

  await registerAssignmentRoutes(app, {
    repo: opts.repo,
    idempotency: new IdempotencyStore(),
  });

  return app;
}
