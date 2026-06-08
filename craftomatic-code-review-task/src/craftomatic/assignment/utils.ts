import type { AssignmentDate } from './types';

type LocalSyncFlags = {
  isCreated?: boolean;
  isUpdated?: boolean;
  isDeleted?: boolean;
};

export function sortDatesArray(dates: AssignmentDate[]) {
  // remove duplicates
  const uniqueDates = Array.from(new Set(dates.map(d => d.date))).map(date => dates.find(d => d.date === date)!);
  // sort by date
  return uniqueDates.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

export function stripLocalSyncFlags<T extends LocalSyncFlags>(assignment: T): Omit<T, keyof LocalSyncFlags> {
  const { isCreated, isUpdated, isDeleted, ...apiAssignment } = assignment;
  return apiAssignment;
}
