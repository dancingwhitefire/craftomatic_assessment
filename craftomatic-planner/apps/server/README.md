# @craftomatic/server

Fastify + PostgreSQL API for the planner.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/companies/:companyId/project-assignments?from&to&cursor&limit` | Viewport read, keyset-paginated |
| GET | `/api/companies/:companyId/resource-assignments?kind&from&to&cursor&limit` | Viewport read for one resource kind |
| POST | `/api/companies/:companyId/assignments/batch` | Atomic project+resource diff write; `Idempotency-Key` header supported |
| GET | `/health` | Liveness |

All dates are ISO `YYYY-MM-DD`. Bodies/queries validated with Zod.

## Repositories

Handlers depend on the `AssignmentRepository` interface, with two implementations:

- **`MemoryRepository`** — default when `DATABASE_URL` is unset. Seeded with demo data
  (`src/seed.ts`) matching the original screenshot (KW 17 / April 2026). Enforces the same
  no-double-booking invariant in code, so the behaviour matches Postgres for local dev/tests.
- **`PgRepository`** — used when `DATABASE_URL` is set. Stores day-sets as `datemultirange`,
  paginates by `(lower(during), id)`, and relies on the DB **exclusion constraint** for the
  invariant. See `migrations/0001_init.sql`.

## Run

```bash
npm run dev --workspace @craftomatic/server     # in-memory, seeded, :3001
npm run test --workspace @craftomatic/server    # route tests via fastify.inject
```

### With PostgreSQL 14+

```bash
export DATABASE_URL="postgres://user:pass@localhost:5432/planner"
npm run migrate --workspace @craftomatic/server
npm run dev --workspace @craftomatic/server
```

## Tested behaviour (Part 4)

`src/app.test.ts` covers the highest-priority write workflows: viewport read-back, child→parent
id reconciliation, idempotent replay, **double-booking rejection with batch rollback**, and
validation failures. For the real Postgres exclusion constraint, run the same suite against a
Testcontainers Postgres by pointing `DATABASE_URL` at it and instantiating `PgRepository`.
