import { create } from "zustand";
import { epochDayFromDate, isoWeek, startOfIsoWeek, type EpochDay } from "@craftomatic/domain";

export type PlannerView = "week" | "twoWeeks" | "month" | "threeMonths";

interface UiState {
  view: PlannerView;
  /** Anchor epoch-day that the current window is built around. */
  anchor: EpochDay;
  setView: (view: PlannerView) => void;
  shift: (direction: -1 | 1) => void;
  jumpToToday: () => void;
}

const today = (): EpochDay => epochDayFromDate(new Date());

/**
 * Only UI state lives here (Part 2 §2.3) — never server data. Not persisted, so
 * there is no stale-cache-of-the-database problem like the legacy store (A5).
 */
export const useUiStore = create<UiState>((set) => ({
  view: "week",
  anchor: today(),
  setView: (view) => set({ view }),
  jumpToToday: () => set({ anchor: today() }),
  shift: (direction) =>
    set((state) => ({ anchor: shiftAnchor(state.anchor, state.view, direction) })),
}));

function shiftAnchor(anchor: EpochDay, view: PlannerView, dir: -1 | 1): EpochDay {
  switch (view) {
    case "week":
      return anchor + dir * 7;
    case "twoWeeks":
      return anchor + dir * 14;
    case "month":
      return shiftByMonths(anchor, dir);
    case "threeMonths":
      return shiftByMonths(anchor, dir * 3);
  }
}

function shiftByMonths(anchor: EpochDay, months: number): EpochDay {
  const d = new Date(anchor * 86_400_000);
  return epochDayFromDate(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, d.getUTCDate())));
}

/** Convenience: current ISO week label for the anchor. */
export function anchorWeekLabel(anchor: EpochDay): string {
  const { week } = isoWeek(anchor);
  return `KW ${week}`;
}

export { startOfIsoWeek };
