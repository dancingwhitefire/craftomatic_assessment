/**
 * Date primitives for the planner.
 *
 * Part 1 review (P3) flagged that the original code parsed `new Date(...)` and
 * formatted `toDateString()` inside hot loops, and (R6) that week math assumed
 * 52-week years and used a placeholder `tzOffset = 0`. We avoid all of that by
 * normalising every calendar date to an **integer epoch-day** (days since the
 * Unix epoch, UTC). Integers are cheap to compare/sort, allocation-free, and
 * have no DST ambiguity — a calendar day is a day regardless of timezone.
 */

export type EpochDay = number;

const MS_PER_DAY = 86_400_000;

/** Calendar date (y, 1-based month, day) -> epoch day. */
export function epochDayFromParts(year: number, month1: number, day: number): EpochDay {
  return Math.floor(Date.UTC(year, month1 - 1, day) / MS_PER_DAY);
}

/** A JS Date interpreted as its *local* calendar date -> epoch day. */
export function epochDayFromDate(date: Date): EpochDay {
  return epochDayFromParts(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/** 'YYYY-MM-DD' -> epoch day. Throws on malformed input. */
export function isoToEpochDay(iso: string): EpochDay {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) throw new Error(`Invalid ISO date: ${iso}`);
  return epochDayFromParts(Number(m[1]), Number(m[2]), Number(m[3]));
}

/** Epoch day -> 'YYYY-MM-DD'. */
export function epochDayToISO(day: EpochDay): string {
  const d = new Date(day * MS_PER_DAY);
  const y = d.getUTCFullYear().toString().padStart(4, "0");
  const mo = (d.getUTCMonth() + 1).toString().padStart(2, "0");
  const da = d.getUTCDate().toString().padStart(2, "0");
  return `${y}-${mo}-${da}`;
}

export function addDays(day: EpochDay, n: number): EpochDay {
  return day + n;
}

/** Saturday/Sunday for the given epoch day. */
export function isWeekend(day: EpochDay): boolean {
  const dow = new Date(day * MS_PER_DAY).getUTCDay();
  return dow === 0 || dow === 6;
}

/** Inclusive list of epoch days in [start, end]. */
export function eachDay(start: EpochDay, end: EpochDay): EpochDay[] {
  const out: EpochDay[] = [];
  for (let d = start; d <= end; d++) out.push(d);
  return out;
}

/**
 * ISO-8601 week number and ISO week-year for an epoch day.
 * Correctly handles December/January boundary weeks and 53-week years
 * (the original `getWeekNumber` did not — see review R6).
 */
export function isoWeek(day: EpochDay): { weekYear: number; week: number } {
  const d = new Date(day * MS_PER_DAY);
  // Shift to the Thursday of the current ISO week (Mon=0..Sun=6).
  const dow = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dow + 3);
  const weekYear = d.getUTCFullYear();

  // Thursday of ISO week 1 is always in the week containing Jan 4th.
  const jan4 = new Date(Date.UTC(weekYear, 0, 4));
  const jan4Dow = (jan4.getUTCDay() + 6) % 7;
  jan4.setUTCDate(jan4.getUTCDate() - jan4Dow + 3);

  const week = 1 + Math.round((d.getTime() - jan4.getTime()) / (7 * MS_PER_DAY));
  return { weekYear, week };
}

/** Number of ISO weeks (52 or 53) in a given ISO week-year. */
export function weeksInIsoYear(year: number): 52 | 53 {
  const p = (y: number) => (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400)) % 7;
  return p(year) === 4 || p(year - 1) === 3 ? 53 : 52;
}

/** Epoch day of the Monday starting ISO week `week` of `weekYear`. */
export function startOfIsoWeek(weekYear: number, week: number): EpochDay {
  // Jan 4th is always in week 1; find its Monday, then add (week-1) weeks.
  const jan4 = epochDayFromParts(weekYear, 1, 4);
  const dow = (new Date(jan4 * MS_PER_DAY).getUTCDay() + 6) % 7; // Mon=0
  const week1Monday = jan4 - dow;
  return week1Monday + (week - 1) * 7;
}
