/**
 * Diffing previous vs. next state to produce a persistence payload.
 *
 * This is what powers the **outbox / batch endpoint** (Part 2 §2.4/§2.6): the
 * client applies an edit optimistically to produce `next`, diffs it against the
 * last server-confirmed snapshot, and ships the resulting create/update/delete
 * set to `POST /assignments/batch` to be committed in a single transaction.
 * Replacing the legacy per-entity `isCreated/isUpdated/isDeleted` flags with a
 * computed diff removes the dirty-flag race (review R1/R3).
 */

export interface Diff<T> {
  created: T[];
  updated: T[];
  deleted: string[]; // ids
}

export interface DiffOptions<T> {
  /** Equality used to decide whether a row in both sets counts as "updated". */
  equals?: (a: T, b: T) => boolean;
}

function defaultEquals<T>(a: T, b: T): boolean {
  return stableStringify(a) === stableStringify(b);
}

/** Order-independent JSON for stable comparison. */
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(",")}}`;
}

export function diffById<T extends { id: string }>(
  previous: readonly T[],
  next: readonly T[],
  options: DiffOptions<T> = {},
): Diff<T> {
  const equals = options.equals ?? defaultEquals;
  const prevById = new Map(previous.map((p) => [p.id, p]));
  const nextById = new Map(next.map((n) => [n.id, n]));

  const created: T[] = [];
  const updated: T[] = [];
  const deleted: string[] = [];

  for (const n of next) {
    const prev = prevById.get(n.id);
    if (!prev) created.push(n);
    else if (!equals(prev, n)) updated.push(n);
  }
  for (const p of previous) {
    if (!nextById.has(p.id)) deleted.push(p.id);
  }

  return { created, updated, deleted };
}

export function isEmptyDiff<T>(d: Diff<T>): boolean {
  return d.created.length === 0 && d.updated.length === 0 && d.deleted.length === 0;
}
