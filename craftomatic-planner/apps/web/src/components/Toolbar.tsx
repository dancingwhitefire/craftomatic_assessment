import { useUiStore, type PlannerView } from "../store/ui.js";
import { isoWeek, epochDayToISO } from "@craftomatic/domain";
import type { Window } from "../viewport.js";

const VIEW_LABELS: Record<PlannerView, string> = {
  week: "Woche",
  twoWeeks: "Zwei Wochen",
  month: "Monat",
  threeMonths: "Drei Monate",
};

export function Toolbar({ win }: { win: Window }) {
  const { view, setView, shift, jumpToToday, anchor } = useUiStore();
  const { week, weekYear } = isoWeek(anchor);

  return (
    <div className="toolbar">
      <div className="nav">
        <button onClick={() => shift(-1)} aria-label="prev">‹</button>
        <span className="range">
          KW {week} · {epochDayToISO(win.from)} → {epochDayToISO(win.to)} · {weekYear}
        </span>
        <button onClick={() => shift(1)} aria-label="next">›</button>
        <button onClick={jumpToToday} className="today">Heute</button>
      </div>
      <select value={view} onChange={(e) => setView(e.target.value as PlannerView)}>
        {(Object.keys(VIEW_LABELS) as PlannerView[]).map((v) => (
          <option key={v} value={v}>
            {VIEW_LABELS[v]}
          </option>
        ))}
      </select>
    </div>
  );
}
