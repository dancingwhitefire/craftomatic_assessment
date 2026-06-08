import { describe, it, expect } from "vitest";
import {
  epochDayFromParts,
  isoToEpochDay,
  epochDayToISO,
  isoWeek,
  weeksInIsoYear,
  startOfIsoWeek,
  isWeekend,
  eachDay,
} from "./date.js";

describe("epoch-day conversions", () => {
  it("round-trips ISO <-> epoch day", () => {
    for (const iso of ["1970-01-01", "2000-02-29", "2026-04-20", "2024-12-31"]) {
      expect(epochDayToISO(isoToEpochDay(iso))).toBe(iso);
    }
  });

  it("epoch day 0 is 1970-01-01", () => {
    expect(epochDayFromParts(1970, 1, 1)).toBe(0);
  });

  it("is timezone-stable (no DST drift): consecutive days differ by exactly 1", () => {
    const a = isoToEpochDay("2026-03-29"); // EU DST transition weekend
    const b = isoToEpochDay("2026-03-30");
    expect(b - a).toBe(1);
  });

  it("rejects malformed input", () => {
    expect(() => isoToEpochDay("nope")).toThrow();
  });
});

describe("ISO week numbering (review R6)", () => {
  it("knows 2026 is a 53-week year", () => {
    expect(weeksInIsoYear(2026)).toBe(53);
  });

  it("knows 2025 is a 52-week year", () => {
    expect(weeksInIsoYear(2025)).toBe(52);
  });

  it("assigns the right week across the year boundary", () => {
    // 2021-01-01 is a Friday -> ISO week 53 of week-year 2020.
    expect(isoWeek(isoToEpochDay("2021-01-01"))).toEqual({ weekYear: 2020, week: 53 });
    // 2024-12-30 (Mon) -> ISO week 1 of 2025.
    expect(isoWeek(isoToEpochDay("2024-12-30"))).toEqual({ weekYear: 2025, week: 1 });
  });

  it("week 1 always contains Jan 4th", () => {
    for (const year of [2020, 2024, 2025, 2026, 2027]) {
      expect(isoWeek(epochDayFromParts(year, 1, 4)).week).toBe(1);
    }
  });

  it("startOfIsoWeek lands on a Monday and matches isoWeek", () => {
    const start = startOfIsoWeek(2026, 17);
    expect(new Date(start * 86_400_000).getUTCDay()).toBe(1); // Monday
    expect(isoWeek(start)).toEqual({ weekYear: 2026, week: 17 });
  });
});

describe("day helpers", () => {
  it("flags weekends", () => {
    expect(isWeekend(isoToEpochDay("2026-04-25"))).toBe(true); // Saturday
    expect(isWeekend(isoToEpochDay("2026-04-26"))).toBe(true); // Sunday
    expect(isWeekend(isoToEpochDay("2026-04-27"))).toBe(false); // Monday
  });

  it("eachDay is inclusive", () => {
    const from = isoToEpochDay("2026-04-20");
    const to = isoToEpochDay("2026-04-22");
    expect(eachDay(from, to)).toEqual([from, from + 1, to]);
  });
});
