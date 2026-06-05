import type { AssignmentDate } from './types';

export function sortDatesArray(dates: AssignmentDate[]) {
  // remove duplicates
  const uniqueDates = Array.from(new Set(dates.map(d => d.date))).map(date => dates.find(d => d.date === date)!);
  // sort by date
  return uniqueDates.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}