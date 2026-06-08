import { describe, it, expect } from "vitest";
import { diffById, isEmptyDiff } from "./diff.js";

interface Row {
  id: string;
  value: number;
}

describe("diffById", () => {
  it("detects created rows", () => {
    const d = diffById<Row>([], [{ id: "1", value: 1 }]);
    expect(d.created).toEqual([{ id: "1", value: 1 }]);
    expect(d.updated).toEqual([]);
    expect(d.deleted).toEqual([]);
  });

  it("detects deleted rows", () => {
    const d = diffById<Row>([{ id: "1", value: 1 }], []);
    expect(d.deleted).toEqual(["1"]);
  });

  it("detects updated rows by content", () => {
    const d = diffById<Row>([{ id: "1", value: 1 }], [{ id: "1", value: 2 }]);
    expect(d.updated).toEqual([{ id: "1", value: 2 }]);
  });

  it("treats unchanged rows as no-ops regardless of key order", () => {
    const prev = [{ id: "1", a: 1, b: 2 } as Record<string, unknown> & { id: string }];
    const next = [{ b: 2, a: 1, id: "1" } as Record<string, unknown> & { id: string }];
    expect(isEmptyDiff(diffById(prev, next))).toBe(true);
  });

  it("honours a custom equals (e.g. ignore volatile fields)", () => {
    const prev = [{ id: "1", value: 1, updatedAt: "t0" }];
    const next = [{ id: "1", value: 1, updatedAt: "t1" }];
    const d = diffById(prev, next, { equals: (a, b) => a.value === b.value });
    expect(isEmptyDiff(d)).toBe(true);
  });
});
