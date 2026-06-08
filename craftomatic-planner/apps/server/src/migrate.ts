import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import pg from "pg";
import { config } from "./config.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

async function main(): Promise<void> {
  if (!config.databaseUrl) {
    console.error("DATABASE_URL is not set. Nothing to migrate (the in-memory repo needs no migration).");
    process.exit(1);
  }
  const sql = await readFile(join(__dirname, "..", "migrations", "0001_init.sql"), "utf8");
  const client = new pg.Client({ connectionString: config.databaseUrl });
  await client.connect();
  try {
    await client.query(sql);
    console.log("[migrate] applied migrations/0001_init.sql");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
