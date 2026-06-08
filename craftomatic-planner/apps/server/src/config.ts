export const config = {
  port: Number(process.env.PORT ?? 3001),
  host: process.env.HOST ?? "0.0.0.0",
  databaseUrl: process.env.DATABASE_URL ?? null,
};

/** Stable demo company id, shared with the web app's seed config. */
export const SEED_COMPANY_ID = "11111111-1111-1111-1111-111111111111";
