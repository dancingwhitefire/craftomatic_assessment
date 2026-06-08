# Craftomatic Planner — greenfield implementation

This monorepo implements the architecture proposed in
[`../TECHNICAL_ASSESSMENT.md`](../TECHNICAL_ASSESSMENT.md) (Parts 2–4): a resource
planner (Projects / Teams / Employees / Vehicles on a timeline) built on
**React + TypeScript + Node.js + PostgreSQL**.

It is the concrete answer to the three root causes identified in the Part 1 review:

| Part 1 root cause | How this implementation fixes it |
|---|---|
| Loads the whole company dataset on mount (A1) | **Viewport fetching** — the API and client only ever load the visible date window (`apps/web/src/api/assignments.ts`, `GET /assignments?from&to`). |
| All domain logic trapped in a React hook (A2/M1) | **Framework-free `@craftomatic/domain`** package with the merge/diff logic and full unit tests. The React layer only orchestrates. |
| Fire-and-forget, assumed-success writes (R1/R3) | **Outbox + idempotency keys + atomic batch endpoint**; optimistic updates roll back on failure. DB **exclusion constraint** prevents double-booking. |

## Layout

```
packages/
  domain/        Framework-free TS: types, date math, merge/diff. Vitest unit + property tests.
apps/
  server/        Fastify + TypeScript API. Drizzle schema + SQL migration (daterange, GiST,
                 btree_gist exclusion constraint). Viewport/CRUD/batch routes, Zod, idempotency.
                 Runs against Postgres, or an in-memory repo when DATABASE_URL is unset.
  web/           React + Vite. TanStack Query (viewport cache), Zustand (UI), optimistic outbox,
                 virtualized grid. Consumes @craftomatic/domain directly.
```

## Quick start

```bash
npm install

# 1. Run the domain tests (no DB, no network needed) — the highest-value verification
npm run test:domain

# 2. Typecheck everything
npm run typecheck

# 3. Run the API (uses the in-memory repo + seed data if DATABASE_URL is unset)
npm run dev:server          # http://localhost:3001

# 4. Run the web app (proxies /api to the server)
npm run dev:web             # http://localhost:5173
```

### With a real PostgreSQL

```bash
export DATABASE_URL="postgres://user:pass@localhost:5432/planner"   # PowerShell: $env:DATABASE_URL="..."
npm run migrate --workspace @craftomatic/server   # applies apps/server/migrations/0001_init.sql
npm run dev:server
```

The migration creates the range-indexed schema with the GiST exclusion constraint
that enforces "no resource double-booked" at the database level (Part 2 §2.7, Part 4 #4).

## Testing (Part 4)

- `npm run test:domain` — unit + property-based tests for `canMerge` / `mergeAssignments` /
  date math (incl. 53-week years). This is the highest-priority surface from Part 4.
- The server route handlers are written against an interface (`AssignmentRepository`) so they
  can be integration-tested against Testcontainers Postgres (idempotency, batch atomicity,
  exclusion constraint) — see `apps/server/README.md`.
