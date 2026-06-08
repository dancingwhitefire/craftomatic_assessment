import { isWeekend, epochDayFromDate } from "@craftomatic/domain";
import type { Window } from "../viewport.js";

const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

export function TimelineHeader({ win }: { win: Window }) {
  const today = epochDayFromDate(new Date());
  return (
    <div className="timeline-header" style={{ gridTemplateColumns: `repeat(${win.days.length}, 1fr)` }}>
      {win.days.map((day) => {
        const d = new Date(day * 86_400_000);
        const isToday = day === today;
        return (
          <div
            key={day}
            className={`day-head${isWeekend(day) ? " weekend" : ""}${isToday ? " today" : ""}`}
          >
            <span className="dow">{WEEKDAYS[d.getUTCDay()]}</span>
            <span className="dom">{String(d.getUTCDate()).padStart(2, "0")}</span>
          </div>
        );
      })}
    </div>
  );
}
