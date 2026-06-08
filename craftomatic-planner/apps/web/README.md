# @craftomatic/web

React + Vite planner UI.

## What it demonstrates

| Concern | Where |
|---|---|
| **Viewport fetching** (not whole-company) | `viewport.ts` derives `[from,to]` from `(view, anchor)`; `api/client.ts` requests exactly that window and follows keyset cursors. |
| **Server state vs UI state split** | TanStack Query owns server data (`hooks/useAssignments.ts`); Zustand owns only UI state (`store/ui.ts`, not persisted). |
| **Optimistic outbox with rollback** | `useApplyProjectPlan` — `onMutate` applies optimistically, `onError` rolls back, `onSuccess` reconciles temp→server ids from `idRemap`, all writes carry an `Idempotency-Key`. |
| **Domain reuse on the client** | `planning.ts` calls `@craftomatic/domain` `mergeGroup` + `diffById` — the same pure logic the server-side tests cover. |
| **Virtualized rendering** | `Lane.tsx` mounts only visible rows via `@tanstack/react-virtual`. |
| **Loading / error / empty states** | every lane renders them (the legacy code had none — review R4). |

## Run

```bash
npm run dev --workspace @craftomatic/server   # terminal 1 (:3001, seeded)
npm run dev --workspace @craftomatic/web      # terminal 2 (:5173, proxies /api)
```

Open http://localhost:5173. The default view is the seeded week (KW 17 / April 2026).
Click an empty cell in **Projekte** to create an assignment (auto-merges with adjacent
ones); click a bar to delete it. Edits show instantly and persist via the batch endpoint;
if the server rejects a write, the optimistic change rolls back.
