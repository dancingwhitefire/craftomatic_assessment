import { weekdaysShort, isSameDate, months } from "../utils/date";
import { getDisplayedDates, getWeekNumber } from "../craftomatic/planner/utils";
import { usePlannerState } from "../store/planner";
import { View } from "../craftomatic/planner/enum";

export default function PlannerTableHeaders() {
  const today = new Date();
  const { year, month, week, view } = usePlannerState();
  const datesArray = getDisplayedDates(view, year, month, week);
  const weekHeaders = computeWeekHeaders();
  const monthHeaders = computeMonthHeaders();

  function computeWeekHeaders() {
    switch (view) {
      case View.Month:
        // generate an array of calendar weeks for the current month with the number of days in each week within the month in the format [{"KW 36", 7}, {"KW 37", 2}, ...]
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const weekHeaders = [];
        let currentWeek = null;
        let span = 0;

        for (let day = 1; day <= daysInMonth; day++) {
            const d = new Date(year, month, day);
            const week = getWeekNumber(d);

            if (currentWeek === null) {
                currentWeek = week;
                span = 1;
            } else if (week === currentWeek) {
                span += 1;
            } else {
                weekHeaders.push({ weekLabel: `KW ${currentWeek}`, days: span });
                currentWeek = week;
                span = 1;
            }
        }
        // push the last week
        if (currentWeek !== null) {
            weekHeaders.push({ weekLabel: `KW ${currentWeek}`, days: span });
        }
        
        return weekHeaders;
      case View.Three_Months:
        const months = [month, (month + 1) % 12, (month + 2) % 12];
        const daysInThreeMonths = months.map(m => new Date(year, m + 1, 0).getDate());
        const threeMonthWeekHeaders = [];
        let currentWeekThreeMonths = null;
        let spanThreeMonths = 0;

        for (let i = 0; i < 3; i++) {
          for (let day = 1; day <= daysInThreeMonths[i]; day++) {
              const d = new Date(year, months[i], day);
              const week = getWeekNumber(d);

              if (currentWeekThreeMonths === null) {
                  currentWeekThreeMonths = week;
                  spanThreeMonths = 1;
              } else if (week === currentWeekThreeMonths) {
                  spanThreeMonths += 1;
              } else {
                  threeMonthWeekHeaders.push({ weekLabel: `KW ${currentWeekThreeMonths}`, days: spanThreeMonths });
                  currentWeekThreeMonths = week;
                  spanThreeMonths = 1;
              }
          }
        }
        // push the last week
        if (currentWeekThreeMonths !== null) {
            threeMonthWeekHeaders.push({ weekLabel: `KW ${currentWeekThreeMonths}`, days: spanThreeMonths });
        }
        
        return threeMonthWeekHeaders;
      case View.Week:
        return [{ weekLabel: `KW ${week}`, days: 7 }];
      case View.Two_Weeks:
        return [{ weekLabel: `KW ${week}`, days: 7 }, { weekLabel: `KW ${week < 52 ? week + 1 : 1}`, days: 7 }];
      default:
          return [];
    }
  }

  function computeMonthHeaders() {
    switch (view) {
      case View.Month:
        return [{ monthLabel: createLabel(month, year), days: datesArray.length }];
      case View.Three_Months:
        const threeMonthHeaders = [];
        for (let i = 0; i < 3; i++) {
          const m = (month + i) % 12;
          const y = month + i > 11 ? year + 1 : year;
          threeMonthHeaders.push({ monthLabel: createLabel(m, y), days: new Date(y, m + 1, 0).getDate() });
        }
        return threeMonthHeaders;
      case View.Week:
      case View.Two_Weeks:
        const monthHeaders = [];
        let currentMonth: number | null = null;
        let span = 0;
        datesArray.forEach(date => {
          const m = date.getMonth();
          if (currentMonth === null) {
            currentMonth = m;
            span = 1;
          } else if (m === currentMonth) {
            span += 1;
          } else {
            monthHeaders.push({ monthLabel: createLabel(currentMonth, date.getFullYear()), days: span });
            currentMonth = m;
            span = 1;
          }
        });
        // push the last month
        if (currentMonth !== null) {
          const lastDate = datesArray[datesArray.length - 1];
          monthHeaders.push({ monthLabel: createLabel(currentMonth, lastDate.getFullYear()), days: span });
        }
        return monthHeaders;
      default:
        return [];
    }
  }

  function createLabel(month: number, year: number) {
    return `${months[month].default.slice(0, 3)}. ${year.toString().slice(2)}`;
  }

  return (
    <div className="flex flex-col gap-1">
      {/* Month headers */}
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${datesArray.length}, minmax(0, 1fr))` }} className='gap-1'>
          {monthHeaders.map((m, i) => (
              <div 
                  key={i} 
                  className={`rounded-md py-0.5 text-center text-xs font-semibold tracking-wide bg-primary text-white`}
                  style={{ gridColumn: `span ${m.days}` }}
              >
                  {m.monthLabel}
              </div>
          ))}
      </div>

      {/* Week headers */}
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${datesArray.length}, minmax(0, 1fr))` }} className='gap-1'>
          {weekHeaders.map((w, i) => (
              <div 
                  key={i} 
                  className={`rounded-md py-0.5 text-center text-xs font-semibold tracking-wide bg-primary text-white`}
                  style={{ gridColumn: `span ${w.days}` }}
              >
                  {w.weekLabel}
              </div>
          ))}
      </div>

      {/* Day headers */}
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${datesArray.length}, minmax(0, 1fr))` }} className='gap-1'>
          {datesArray.map((date, i) => {
              const day = date.getDay();
              const dayLabel = weekdaysShort[day].default + ".";
              const dayNumber = String(date.getDate()).padStart(2, "0");
              const active = isSameDate(date, today);
              const weekend = day === 0 || day === 6;

              return (
                  <div 
                      key={i} 
                      className={`flex flex-col gap-1 items-center justify-center text-xs rounded-md py-0.5 ${active ? "bg-teal-400" : weekend ? "bg-gray-200" : "bg-gray-100"} ${active ? "text-white" : "text-slate-700"}`}
                  >
                      {view !== View.Three_Months && <div className={`font-semibold`}>{dayLabel}</div>}
                      <div className={`${active ? "text-white" : "text-slate-700"} ${view === View.Three_Months ? "text-[9px]" : ""}`}>{dayNumber}</div>
                  </div>
              )
          })}
      </div>
    </div>
  )
}