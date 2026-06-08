import { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { Window } from "../viewport.js";
import type { Segment } from "../segments.js";

export interface Bar {
  id: string;
  label: string;
  color: string;
  segments: Segment[];
}
export interface LaneRow {
  id: string;
  label: string;
  bars: Bar[];
}

const ROW_H = 38;
const MAX_VISIBLE_ROWS = 6;

/**
 * A virtualized resource/project lane. Only the rows in view are mounted
 * (`@tanstack/react-virtual`), so a lane with thousands of resources costs the
 * same to render as one with ten — the Part 2 §2.2 answer to review P4.
 */
export function Lane(props: {
  title: string;
  rows: LaneRow[];
  win: Window;
  busy?: boolean;
  onCellClick?: (rowId: string, dayIndex: number) => void;
  onBarClick?: (barId: string) => void;
}) {
  const { title, rows, win, busy, onCellClick, onBarClick } = props;
  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_H,
    overscan: 8,
  });

  const height = Math.max(1, Math.min(rows.length, MAX_VISIBLE_ROWS)) * ROW_H;
  const cols = `repeat(${win.days.length}, 1fr)`;

  return (
    <section className="lane">
      <div className="lane-title">
        {title} <span className="count">{rows.length}</span>
        {busy && <span className="spinner" aria-label="saving" />}
      </div>
      <div ref={parentRef} className="lane-scroll" style={{ height }}>
        <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
          {virtualizer.getVirtualItems().map((vi) => {
            const row = rows[vi.index]!;
            return (
              <div
                key={row.id}
                className="lane-row"
                style={{ transform: `translateY(${vi.start}px)`, height: ROW_H }}
              >
                <div className="lane-label" title={row.label}>
                  {row.label}
                </div>
                <div className="lane-track">
                  <div className="cells" style={{ gridTemplateColumns: cols }}>
                    {win.days.map((day, i) => (
                      <button
                        key={day}
                        className="cell"
                        onClick={onCellClick ? () => onCellClick(row.id, i) : undefined}
                        disabled={!onCellClick}
                      />
                    ))}
                  </div>
                  <div className="bars" style={{ gridTemplateColumns: cols }}>
                    {row.bars.flatMap((bar) =>
                      bar.segments.map((seg, si) => (
                        <div
                          key={`${bar.id}-${si}`}
                          className="bar"
                          title={bar.label}
                          style={{
                            gridColumn: `${seg.startCol} / span ${seg.span}`,
                            background: bar.color,
                          }}
                          onClick={onBarClick ? () => onBarClick(bar.id) : undefined}
                        >
                          {bar.label}
                        </div>
                      )),
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
