import { eachDay, isoWeek, startOfIsoWeek, type EpochDay } from "@craftomatic/domain";
import type { PlannerView } from "./store/ui.js";

export interface Window {
  from: EpochDay;
  to: EpochDay;
  days: EpochDay[];
}

/**
 * Derive the visible date window from (view, anchor). This is the heart of the
 * "fetch by viewport, not by company" strategy (Part 2 §2.4 / review A1): the
 * `from`/`to` here is exactly what the API is asked to return.
 */
export function deriveWindow(view: PlannerView, anchor: EpochDay): Window {
  switch (view) {
    case "week": {
      const { weekYear, week } = isoWeek(anchor);
      const from = startOfIsoWeek(weekYear, week);
      return finish(from, from + 6);
    }
    case "twoWeeks": {
      const { weekYear, week } = isoWeek(anchor);
      const from = startOfIsoWeek(weekYear, week);
      return finish(from, from + 13);
    }
    case "month": {
      const d = new Date(anchor * 86_400_000);
      const from = epochOf(d.getUTCFullYear(), d.getUTCMonth(), 1);
      const to = epochOf(d.getUTCFullYear(), d.getUTCMonth() + 1, 0);
      return finish(from, to);
    }
    case "threeMonths": {
      const d = new Date(anchor * 86_400_000);
      const from = epochOf(d.getUTCFullYear(), d.getUTCMonth(), 1);
      const to = epochOf(d.getUTCFullYear(), d.getUTCMonth() + 3, 0);
      return finish(from, to);
    }
  }
}

function finish(from: EpochDay, to: EpochDay): Window {
  return { from, to, days: eachDay(from, to) };
}

function epochOf(year: number, month0: number, day: number): EpochDay {
  return Math.floor(Date.UTC(year, month0, day) / 86_400_000);
}
