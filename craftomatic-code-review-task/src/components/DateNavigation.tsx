import { CaretLeft, CaretRight, CaretDoubleLeft, CaretDoubleRight } from "@phosphor-icons/react";
import { isSameDate, months } from "../utils/date";
import { ArrowUDownLeftIcon } from "@phosphor-icons/react";
import { usePlannerState } from "../store/planner";
import useMediaQuery from "../hooks/useMediaQuery";
import { getDisplayedDates, getWeekNumber } from "../craftomatic/planner/utils";
import { View } from "../craftomatic/planner/enum";

export default function DateNavigation() {
  const { year, setYear, month, setMonth, week, setWeek, view, setView } = usePlannerState();
  const viewOptions: Record<number, string> = { [View.Month]: 'Monat', [View.Three_Months]: 'Drei Monate', [View.Week]: 'Woche', [View.Two_Weeks]: 'Zwei Wochen' };
  const isMobile = useMediaQuery("(max-width: 768px)");
  const today = new Date();
  const displayedDates = getDisplayedDates(view, year, month, week);
  const viewIncludesToday = displayedDates.some(date => isSameDate(date, today));
  const monthlyView = view === View.Month || view === View.Three_Months;

  function onNavigate(direction: 'prev' | 'next', step: 'month' | 'week' | 'year') {
    if (step === 'month') {
      if (direction === 'prev') {
          if (month !== 0) {
              setMonth(month - 1);
          } else {
              setYear(year - 1);
              setMonth(11);
          }
      } else {
          if (month !== 11) {
              setMonth(month + 1);
          } else {
              setYear(year + 1);
              setMonth(0);
          }
      }
    } else if (step === 'week') {
      if (direction === 'prev') {
          if (week > 1) {
              setWeek(week - 1);
          } else {
              setYear(year - 1);
              setWeek(52);
          }
      } else {
          if (week < 52) {
              setWeek(week + 1);
          } else {
              setYear(year + 1);
              setWeek(1);
          }
      }
    } else {
      if (direction === 'prev') {
          setYear(year - 1);
      } else {
          setYear(year + 1);
      }
    }
  }

  function jumpToToday() {
    setYear(today.getFullYear());
    setMonth(today.getMonth());
    setWeek(getWeekNumber(today));
  }

  return (
    <div className="flex items-center gap-3 justify-between overflow-y-auto [scrollbar-gutter:stable]">
      {/* Back button */}
      <button onClick={() => window.history.back()} className="text-gray-400">
          <ArrowUDownLeftIcon size={24} />
      </button>

      {/* Date navigation */}
      <div className="flex items-center gap-2 flex-1 justify-center">
          <button 
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              onClick={() => onNavigate('prev', 'year')}
          >
              <CaretDoubleLeft size={16} />
          </button>
          <button 
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              onClick={() => onNavigate('prev', monthlyView ? 'month' : 'week')}
          >
              <CaretLeft size={16} />
          </button>
          <div>
              <select 
                  className="appearance-none rounded-lg border border-slate-200 px-4 py-2 pr-8 text-sm text-slate-700"
                  value={monthlyView ? month : week}
                  onChange={(e) => monthlyView ? setMonth(parseInt(e.target.value)) : setWeek(parseInt(e.target.value))}
              >
                  {monthlyView ?
                    Array.from({ length: 12 }, (_, month) => {
                        const monthName = months[month].default;
                        return <option key={month} value={month}>{monthName} {year}</option>;
                    })
                  :
                    Array.from({ length: 52 }, (_, i) => i + 1).map(weekNum => (
                        <option key={weekNum} value={weekNum}>KW {weekNum}</option>
                    ))
                  }
              </select>
          </div>
          <button 
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              onClick={() => onNavigate('next', monthlyView ? 'month' : 'week')}
          >
              <CaretRight size={16} />
          </button>
          <button 
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              onClick={() => onNavigate('next', 'year')}
          >
              <CaretDoubleRight size={16} />
          </button>
      </div>
      
      {!isMobile && (
        <div className="flex items-center gap-2">
          {/* Today button */}
          {!viewIncludesToday && (
            <button 
              className="rounded-lg p-2 bg-slate-200 hover:bg-slate-300 border border-slate-300 text-sm text-slate-700"
              onClick={jumpToToday}
            >
              Heute
            </button>
          )}

          {/* View selector */}
          <select 
            className="appearance-none rounded-lg border border-slate-200 px-4 py-2 pr-8 text-sm text-slate-700"
            value={view}
            onChange={(e) => setView(Number(e.target.value))}
          >
            {Object.keys(viewOptions).map(option => (
                <option key={option} value={option}>{viewOptions[Number(option)]}</option>
            ))}
          </select>
        </div>
      )}
    </div>
  )
}