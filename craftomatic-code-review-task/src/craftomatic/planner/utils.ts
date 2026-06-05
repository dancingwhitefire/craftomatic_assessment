import type { BranchTimeOff, TimeOff } from "../../utils/mock";
import { View } from "../../craftomatic/planner/enum";
import { isSameDate } from "../../utils/date";

export function getWeekNumber(date: Date) {
  // Copy date so don't modify original
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));

  // ISO week starts Monday, so shift date to nearest Thursday
  const dayNum = d.getUTCDay() || 7; // Sunday = 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);

  // First day of year
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));

  // Calculate full weeks
  const weekNumber = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);

  return weekNumber;
}

export function getDisplayedDates(view: View, year: number, month: number, week: number) {
    const tzOffset = 0;
    switch (view) {
        case View.Month:
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const datesArray = [];
            for (let day = 1; day <= daysInMonth; day++) {
                const date = new Date(year, month, day);
                date.setHours(date.getHours() + tzOffset);
                datesArray.push(date);
            }
            return datesArray;
        case View.Three_Months:
            const threeMonthDates = [];
            for (let i = 0; i < 3; i++) {
              const daysInMonth = new Date(year, month + i + 1, 0).getDate();
              for (let day = 1; day <= daysInMonth; day++) {
                const date = new Date(year, month + i, day);
                date.setHours(date.getHours() + tzOffset);
                threeMonthDates.push(date);
              }
            }
            return threeMonthDates;
        case View.Week:
            const weekDates = [];
            const firstDayOfWeek = new Date(year, 0, (week - 1) * 7 + 1);
            const dayOfWeek = firstDayOfWeek.getDay();
            const startDate = new Date(firstDayOfWeek);
            startDate.setDate(firstDayOfWeek.getDate() - dayOfWeek + 1); // set to Monday
            for (let i = 0; i < 7; i++) {
                const date = new Date(startDate);
                date.setDate(startDate.getDate() + i);
                date.setHours(date.getHours() + tzOffset);
                weekDates.push(date);
            }
            return weekDates;
        case View.Two_Weeks:
            const twoWeekDates = [];
            const firstDayOfTwoWeeks = new Date(year, 0, (week - 1) * 7 + 1);
            const dayOfWeekTwoWeeks = firstDayOfTwoWeeks.getDay();
            const startDateTwoWeeks = new Date(firstDayOfTwoWeeks);
            startDateTwoWeeks.setDate(firstDayOfTwoWeeks.getDate() - dayOfWeekTwoWeeks + 1); // set to Monday
            for (let i = 0; i < 14; i++) {
                const date = new Date(startDateTwoWeeks);
                date.setDate(startDateTwoWeeks.getDate() + i);
                date.setHours(date.getHours() + tzOffset);
                twoWeekDates.push(date);
            }
            return twoWeekDates;
        default:
            return []
    }
}

export function groupConsecutiveDays(dates: Date[], timeOffs?: TimeOff[], branchTimeOffs?: BranchTimeOff[]) {
  if (!dates.length) return [];

  // Filter out dates that fall on time off
  const filteredDates = dates.filter(d => {
    if (!timeOffs || !branchTimeOffs) return true;
    return !timeOffs?.some(to => {
      const to_start = new Date(to.start_date);
      const to_end = new Date(to.end_date);
      const isOnDate = d >= to_start && d <= to_end;
      const isRejected = to.status_id === 3;
      return isOnDate && !isRejected;
    }) && !branchTimeOffs?.some(bto => {
      const bto_date = new Date(bto.date);
      return isSameDate(d, bto_date);
    })
  });

  if (!filteredDates.length) return [];

  const result = [];
  let currentGroup = [filteredDates[0]];

  for (let i = 1; i < filteredDates.length; i++) {
    const prev = filteredDates[i - 1];
    const curr = filteredDates[i];

    const prevDay = new Date(
      prev.getFullYear(),
      prev.getMonth(),
      prev.getDate()
    );
    const currDay = new Date(
      curr.getFullYear(),
      curr.getMonth(),
      curr.getDate()
    );

    const diffInDays = (currDay.getTime() - prevDay.getTime()) / (24 * 60 * 60 * 1000);

    if (diffInDays === 1) {
      currentGroup.push(curr);
    } else {
      result.push(currentGroup);
      currentGroup = [curr];
    }
  }

  result.push(currentGroup);
  return result;
}

export const BASE_ROW_HEIGHT = 30;