import { isoToEpochDay, type EpochDay } from "@craftomatic/domain";

export interface Segment {
  /** 1-based CSS grid column where the bar starts. */
  startCol: number;
  /** number of day-columns the bar spans. */
  span: number;
}

/**
 * Collapse an assignment's day-set into contiguous runs clipped to the window,
 * so weekend/holiday gaps render as separate bars (like the original planner).
 */
export function daysToSegments(daysIso: string[], from: EpochDay, to: EpochDay): Segment[] {
  const days = daysIso
    .map(isoToEpochDay)
    .filter((d) => d >= from && d <= to)
    .sort((a, b) => a - b);

  const segments: Segment[] = [];
  let runStart: EpochDay | null = null;
  let prev: EpochDay | null = null;
  const flush = () => {
    if (runStart !== null && prev !== null) {
      segments.push({ startCol: runStart - from + 1, span: prev - runStart + 1 });
    }
  };
  for (const d of days) {
    if (runStart === null) runStart = prev = d;
    else if (prev !== null && d === prev + 1) prev = d;
    else {
      flush();
      runStart = prev = d;
    }
  }
  flush();
  return segments;
}

/** Deterministic pleasant colour from any id string. */
export function colorOf(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360;
  return `hsl(${h} 70% 78%)`;
}
