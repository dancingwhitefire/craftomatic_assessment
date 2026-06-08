import type { EpochDay } from "./date.js";

/**
 * Assignment merging — the core domain algorithm.
 *
 * Part 1 review called out that the original merge (a) lived inside a React hook
 * so it could not be unit-tested (A2/M1), (b) was O(n^2) because it rebuilt the
 * array with `.find` inside `.map` (P2), and (c) mutated inputs in place
 * ("Direct mutation to avoid complexity"). This implementation is a pure,
 * framework-free, O(n log n) function (the sort dominates; everything else is
 * linear via day-union and a Map), and never mutates its inputs.
 */

export interface Mergeable {
  id: string;
  days: EpochDay[]; // assumed sorted & unique within a single assignment
  description: string;
}

export interface MergeResult<T> {
  /** The surviving assignments after merging (absorbed ones removed). */
  merged: T[];
  /** absorbedId -> survivorId, so callers can re-link children and delete absorbed rows. */
  remap: Record<string, string>;
}

/** Two assignments merge if their day spans overlap or are at most one day apart. */
export function canMerge(a: Mergeable, b: Mergeable): boolean {
  if (a.days.length === 0 || b.days.length === 0) return false;
  const aStart = a.days[0]!;
  const aEnd = a.days[a.days.length - 1]!;
  const bStart = b.days[0]!;
  const bEnd = b.days[b.days.length - 1]!;
  return aEnd + 1 >= bStart && bEnd + 1 >= aStart;
}

/** Union of two sorted, unique day arrays -> sorted, unique. Linear. */
export function unionDays(a: EpochDay[], b: EpochDay[]): EpochDay[] {
  const out: EpochDay[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const x = a[i]!;
    const y = b[j]!;
    if (x === y) {
      out.push(x);
      i++;
      j++;
    } else if (x < y) {
      out.push(x);
      i++;
    } else {
      out.push(y);
      j++;
    }
  }
  while (i < a.length) out.push(a[i++]!);
  while (j < b.length) out.push(b[j++]!);
  return out;
}

function joinDescription(a: string, b: string): string {
  if (!a) return b;
  if (!b) return a;
  if (a === b) return a;
  return `${a}\n${b}`;
}

/**
 * Merge one already-grouped list of assignments (all share the same merge key).
 * `combineExtra` lets a caller fold type-specific fields (e.g. a project's
 * `includeWeekends`) from the absorbed item into the survivor.
 */
export function mergeGroup<T extends Mergeable>(
  items: readonly T[],
  combineExtra?: (survivor: T, absorbed: T) => Partial<T>,
): MergeResult<T> {
  const present = items.filter((i) => i.days.length > 0);
  const sorted = [...present].sort((a, b) => a.days[0]! - b.days[0]!);
  const merged: T[] = [];
  const remap: Record<string, string> = {};
  if (sorted.length === 0) return { merged, remap };

  let current: T = { ...sorted[0]! };
  for (let i = 1; i < sorted.length; i++) {
    const next = sorted[i]!;
    if (canMerge(current, next)) {
      const extra = combineExtra ? combineExtra(current, next) : {};
      current = {
        ...current,
        ...extra,
        days: unionDays(current.days, next.days),
        description: joinDescription(current.description, next.description),
      };
      remap[next.id] = current.id;
    } else {
      merged.push(current);
      current = { ...next };
    }
  }
  merged.push(current);
  return { merged, remap };
}

/** Group by `keyOf`, then merge each group independently. */
export function mergeBy<T extends Mergeable>(
  items: readonly T[],
  keyOf: (item: T) => string,
  combineExtra?: (survivor: T, absorbed: T) => Partial<T>,
): MergeResult<T> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    let arr = groups.get(key);
    if (!arr) {
      arr = [];
      groups.set(key, arr);
    }
    arr.push(item);
  }
  const merged: T[] = [];
  const remap: Record<string, string> = {};
  for (const group of groups.values()) {
    const r = mergeGroup(group, combineExtra);
    merged.push(...r.merged);
    Object.assign(remap, r.remap);
  }
  return { merged, remap };
}

/**
 * Re-point children whose `assignmentId` was absorbed during a parent merge.
 * Pure: returns new child objects, never mutates (fixes the "direct mutation"
 * note in the legacy code).
 */
export function relinkChildren<C extends { assignmentId: string }>(
  children: readonly C[],
  remap: Record<string, string>,
): C[] {
  return children.map((c) =>
    remap[c.assignmentId] ? { ...c, assignmentId: remap[c.assignmentId]! } : c,
  );
}
