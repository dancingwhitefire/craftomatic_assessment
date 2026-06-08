import { useMemo } from "react";
import { useProjectAssignments, useApplyProjectPlan } from "../hooks/useAssignments.js";
import { planCreateProject, planDeleteProject } from "../planning.js";
import { daysToSegments, colorOf } from "../segments.js";
import { COMPANY_ID } from "../config.js";
import type { Window } from "../viewport.js";
import { Lane, type LaneRow } from "./Lane.js";

export function ProjectLane({ win }: { win: Window }) {
  const query = useProjectAssignments(win);
  const mutation = useApplyProjectPlan(win);
  const data = query.data ?? [];

  const rows = useMemo<LaneRow[]>(() => {
    const byProject = new Map<string, typeof data>();
    for (const pa of data) {
      const arr = byProject.get(pa.projectId) ?? [];
      arr.push(pa);
      byProject.set(pa.projectId, arr);
    }
    return [...byProject.entries()].map(([projectId, list], i) => ({
      id: projectId,
      label: list[0]?.description || `Projekt ${i + 1}`,
      bars: list.map((pa) => ({
        id: pa.id,
        label: pa.description,
        color: colorOf(pa.projectId),
        segments: daysToSegments(pa.days, win.from, win.to),
      })),
    }));
  }, [data, win.from, win.to]);

  if (query.isLoading) return <LaneSkeleton title="Projekte" />;
  if (query.isError) return <LaneError title="Projekte" onRetry={() => query.refetch()} />;

  return (
    <Lane
      title="Projekte"
      rows={rows}
      win={win}
      busy={mutation.isPending}
      onCellClick={(projectId, dayIndex) =>
        mutation.mutate(planCreateProject(data, COMPANY_ID, projectId, win.days[dayIndex]!))
      }
      onBarClick={(barId) => mutation.mutate(planDeleteProject(data, barId))}
    />
  );
}

export function LaneSkeleton({ title }: { title: string }) {
  return (
    <section className="lane">
      <div className="lane-title">{title}</div>
      <div className="lane-empty">Lädt…</div>
    </section>
  );
}

export function LaneError({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <section className="lane">
      <div className="lane-title">{title}</div>
      <div className="lane-empty error">
        Fehler beim Laden. <button onClick={onRetry}>Erneut versuchen</button>
      </div>
    </section>
  );
}
