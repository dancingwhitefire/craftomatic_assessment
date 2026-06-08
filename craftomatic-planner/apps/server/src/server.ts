import { buildApp } from "./app.js";
import { config, SEED_COMPANY_ID } from "./config.js";
import { buildSeededMemoryRepo } from "./seed.js";
import type { AssignmentRepository } from "./repo/types.js";

async function main(): Promise<void> {
  let repo: AssignmentRepository;

  if (config.databaseUrl) {
    const { PgRepository } = await import("./repo/pg.js");
    repo = new PgRepository(config.databaseUrl);
    console.log("[server] using PostgreSQL repository");
  } else {
    repo = buildSeededMemoryRepo();
    console.log(`[server] using in-memory repository (seeded). Company id: ${SEED_COMPANY_ID}`);
    console.log("[server] set DATABASE_URL to use PostgreSQL.");
  }

  const app = await buildApp({ repo, logger: true });
  await app.listen({ port: config.port, host: config.host });
  console.log(`[server] listening on http://localhost:${config.port}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
