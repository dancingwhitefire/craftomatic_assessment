import { useState, useMemo } from "react";
import type { ResourceKind } from "@craftomatic/domain";
import { useResourceAssignments, useApplyResourcePlan, useProjectAssignments } from "../hooks/useAssignments.js";
import { daysToSegments, colorOf } from "../segments.js";
import { planCreateResource, planDeleteResource } from "../planning.js";
import type { Window } from "../viewport.js";
import { Lane, type LaneRow } from "./Lane.js";
import { LaneSkeleton, LaneError } from "./ProjectLane.js";
import { COMPANY_ID } from "../config.js";

const SINGULAR: Record<ResourceKind, string> = {
  user: "Mitarbeiter",
  team: "Kolonne",
  vehicle: "Fahrzeug",
};

export function ResourceLaneView({
  kind,
  title,
  win,
}: {
  kind: ResourceKind;
  title: string;
  win: Window;
}) {
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const resourceQuery = useResourceAssignments(kind, win);
  const projectQuery = useProjectAssignments(win);
  const mutation = useApplyResourcePlan(kind, win);

  const data = resourceQuery.data ?? [];
  const projects = projectQuery.data ?? [];

  const rows = useMemo<LaneRow[]>(() => {
    const byResource = new Map<string, typeof data>();
    for (const ra of data) {
      const arr = byResource.get(ra.resourceId) ?? [];
      arr.push(ra);
      byResource.set(ra.resourceId, arr);
    }
    return [...byResource.entries()].map(([resourceId, list], i) => ({
      id: resourceId,
      label: `${SINGULAR[kind]} ${i + 1}`,
      bars: list.map((ra) => ({
        id: ra.id,
        label: ra.description,
        color: colorOf(ra.projectId),
        segments: daysToSegments(ra.days, win.from, win.to),
      })),
    }));
  }, [data, kind, win.from, win.to]);

  const handleCellClick = (rowId: string, dayIndex: number) => {
    if (!selectedProjectId) {
      alert("Please select a project first");
      return;
    }
    const day = win.days[dayIndex]!;
    const plan = planCreateResource({
      projects,
      resources: data,
      companyId: COMPANY_ID,
      kind,
      resourceId: rowId,
      projectId: selectedProjectId,
      day,
    });
    mutation.mutate(plan);
  };

  const handleBarClick = (barId: string) => {
    const plan = planDeleteResource(data, kind, barId);
    mutation.mutate(plan);
  };

  if (resourceQuery.isLoading || projectQuery.isLoading) return <LaneSkeleton title={title} />;
  if (resourceQuery.isError || projectQuery.isError)
    return <LaneError title={title} onRetry={() => Promise.all([resourceQuery.refetch(), projectQuery.refetch()])} />;

  if (rows.length === 0)
    return (
      <section className="lane">
        <div className="lane-title">
          {title} <span className="count">0</span>
        </div>
        <div className="lane-empty">Keine Einträge im Zeitraum.</div>
      </section>
    );

  const projectOptions = projects.map((p) => ({ id: p.id, label: p.description || p.projectId }));
  const uniqueProjects = Array.from(new Map(projectOptions.map((p) => [p.id, p])).values());

  return (
    <>
      <div className="project-selector" style={{ padding: "8px", display: "flex", gap: "8px", alignItems: "center" }}>
        <label htmlFor={`project-select-${kind}`} style={{ marginRight: "4px" }}>
          Projekt:
        </label>
        <select
          id={`project-select-${kind}`}
          value={selectedProjectId}
          onChange={(e) => setSelectedProjectId(e.target.value)}
          style={{ flex: 1 }}
        >
          <option value="">-- Projekt auswählen --</option>
          {uniqueProjects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
      <Lane
        title={title}
        rows={rows}
        win={win}
        busy={mutation.isPending}
        onCellClick={handleCellClick}
        onBarClick={handleBarClick}
      />
    </>
  );
}
