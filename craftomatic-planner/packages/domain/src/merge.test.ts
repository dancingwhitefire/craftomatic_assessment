import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { canMerge, mergeGroup, mergeBy, unionDays, relinkChildren, type Mergeable } from "./merge.js";

const a = (id: string, days: number[], description = ""): Mergeable => ({ id, days, description });

describe("canMerge", () => {
  it("merges overlapping spans", () => {
    expect(canMerge(a("1", [1, 2, 3]), a("2", [3, 4]))).toBe(true);
  });
  it("merges adjacent spans (gap of 1)", () => {
    expect(canMerge(a("1", [1, 2]), a("2", [3, 4]))).toBe(true);
  });
  it("does not merge spans with a gap > 1", () => {
    expect(canMerge(a("1", [1, 2]), a("2", [4, 5]))).toBe(false);
  });
  it("never merges empty assignments", () => {
    expect(canMerge(a("1", []), a("2", [1]))).toBe(false);
  });
});

describe("unionDays", () => {
  it("merges and de-duplicates two sorted arrays", () => {
    expect(unionDays([1, 2, 4], [2, 3, 5])).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("mergeGroup", () => {
  it("absorbs adjacent assignments and reports the remap", () => {
    const r = mergeGroup([a("1", [1, 2]), a("2", [3, 4]), a("3", [10, 11])]);
    expect(r.merged).toHaveLength(2);
    expect(r.merged[0]!.days).toEqual([1, 2, 3, 4]);
    expect(r.remap).toEqual({ "2": "1" }); // "2" absorbed into "1"
  });

  it("does not mutate its inputs", () => {
    const input = [a("1", [1, 2]), a("2", [3, 4])];
    const snapshot = JSON.stringify(input);
    mergeGroup(input);
    expect(JSON.stringify(input)).toBe(snapshot);
  });

  it("folds type-specific fields via combineExtra (project includeWeekends)", () => {
    type P = Mergeable & { includeWeekends: boolean };
    const items: P[] = [
      { id: "1", days: [1, 2], description: "", includeWeekends: true },
      { id: "2", days: [3, 4], description: "", includeWeekends: false },
    ];
    const r = mergeGroup(items, (s, n) => ({ includeWeekends: s.includeWeekends && n.includeWeekends }));
    expect(r.merged[0]!.includeWeekends).toBe(false);
  });
});

describe("mergeBy", () => {
  it("merges each group independently", () => {
    type R = Mergeable & { projectId: string };
    const items: R[] = [
      { id: "1", days: [1, 2], description: "", projectId: "p1" },
      { id: "2", days: [3], description: "", projectId: "p1" },
      { id: "3", days: [1, 2], description: "", projectId: "p2" },
    ];
    const r = mergeBy(items, (i) => i.projectId);
    expect(r.merged).toHaveLength(2);
    expect(r.remap).toEqual({ "2": "1" });
  });
});

describe("relinkChildren", () => {
  it("re-points children of absorbed parents", () => {
    const children = [
      { id: "c1", assignmentId: "2" },
      { id: "c2", assignmentId: "9" },
    ];
    expect(relinkChildren(children, { "2": "1" })).toEqual([
      { id: "c1", assignmentId: "1" },
      { id: "c2", assignmentId: "9" },
    ]);
  });
});

describe("mergeGroup — properties (fast-check)", () => {
  const arbAssignment = fc.record({
    id: fc.uuid(),
    start: fc.integer({ min: 0, max: 60 }),
    len: fc.integer({ min: 1, max: 5 }),
  });

  const toMergeable = ({ id, start, len }: { id: string; start: number; len: number }): Mergeable => ({
    id,
    days: Array.from({ length: len }, (_, i) => start + i),
    description: "",
  });

  it("preserves the full covered day-set (never drops or invents a day)", () => {
    fc.assert(
      fc.property(fc.array(arbAssignment, { maxLength: 12 }), (raw) => {
        const items = dedupeIds(raw).map(toMergeable);
        const before = new Set(items.flatMap((i) => i.days));
        const after = new Set(mergeGroup(items).merged.flatMap((i) => i.days));
        expect(after).toEqual(before);
      }),
    );
  });

  it("survivors are pairwise non-mergeable (fully reduced)", () => {
    fc.assert(
      fc.property(fc.array(arbAssignment, { maxLength: 12 }), (raw) => {
        const items = dedupeIds(raw).map(toMergeable);
        const { merged } = mergeGroup(items);
        for (let i = 0; i < merged.length; i++) {
          for (let j = i + 1; j < merged.length; j++) {
            expect(canMerge(merged[i]!, merged[j]!)).toBe(false);
          }
        }
      }),
    );
  });

  it("is order-independent in the covered day-set", () => {
    fc.assert(
      fc.property(fc.array(arbAssignment, { maxLength: 10 }), (raw) => {
        const items = dedupeIds(raw).map(toMergeable);
        const reversed = [...items].reverse();
        const days = (xs: Mergeable[]) => new Set(mergeGroup(xs).merged.flatMap((i) => i.days));
        expect(days(items)).toEqual(days(reversed));
      }),
    );
  });
});

function dedupeIds<T extends { id: string }>(xs: T[]): T[] {
  const seen = new Set<string>();
  return xs.filter((x) => (seen.has(x.id) ? false : (seen.add(x.id), true)));
}
