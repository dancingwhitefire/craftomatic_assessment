import type { EpochDay } from "./date.js";

/** The four resource lanes shown in the planner. */
export type ResourceKind = "user" | "team" | "vehicle";

/** Status codes carried over from the legacy data (kept explicit, see review M4). */
export const ProjectStatus = {
  Active: 1,
  Planned: 2,
  Closed: 3,
} as const;

export const TimeOffStatus = {
  Pending: 1,
  Approved: 2,
  Rejected: 3,
} as const;

/**
 * Parent assignment: a block of work on a project over a set of days.
 * `days` is a sorted, de-duplicated list of epoch days (the canonical
 * representation — `start`/`end` are derived, never the source of truth).
 */
export interface ProjectAssignment {
  id: string;
  companyId: string;
  projectId: string;
  days: EpochDay[];
  description: string;
  includeWeekends: boolean;
}

/**
 * Child assignment linking a concrete resource (user/team/vehicle) to a parent
 * project assignment for a set of days.
 */
export interface ResourceAssignment {
  id: string;
  companyId: string;
  kind: ResourceKind;
  resourceId: string;
  projectId: string;
  /** FK to the parent ProjectAssignment.id. */
  assignmentId: string;
  days: EpochDay[];
  description: string;
  isAllDay: boolean;
  startTime: string; // 'HH:MM'
  endTime: string; // 'HH:MM'
}

export interface DateRange {
  /** inclusive */
  from: EpochDay;
  /** inclusive */
  to: EpochDay;
}

/** Derived [start, end] of an assignment's day set. */
export function span(days: EpochDay[]): { start: EpochDay; end: EpochDay } | null {
  if (days.length === 0) return null;
  return { start: days[0]!, end: days[days.length - 1]! };
}

export function overlapsRange(days: EpochDay[], range: DateRange): boolean {
  const s = span(days);
  if (!s) return false;
  return s.start <= range.to && s.end >= range.from;
}
