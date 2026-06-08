import { useMemo } from "react";
import { useUiStore } from "../store/ui.js";
import { deriveWindow } from "../viewport.js";
import { Toolbar } from "./Toolbar.js";
import { TimelineHeader } from "./TimelineHeader.js";
import { ProjectLane } from "./ProjectLane.js";
import { ResourceLaneView } from "./ResourceLaneView.js";

export function App() {
  const view = useUiStore((s) => s.view);
  const anchor = useUiStore((s) => s.anchor);
  const win = useMemo(() => deriveWindow(view, anchor), [view, anchor]);

  return (
    <div className="planner">
      <Toolbar win={win} />

      <div className="grid-head">
        <div className="corner">Ressourcen</div>
        <TimelineHeader win={win} />
      </div>

      <ProjectLane win={win} />
      <ResourceLaneView kind="team" title="Kolonnen" win={win} />
      <ResourceLaneView kind="user" title="Mitarbeiter" win={win} />
      <ResourceLaneView kind="vehicle" title="Fahrzeuge" win={win} />

      <p className="hint">
        Klicke eine leere Zelle in <strong>Projekte</strong>, um eine Zuordnung anzulegen (mit
        automatischem Merge); klicke einen Balken, um ihn zu löschen. Änderungen werden optimistisch
        angezeigt und über den Batch-Endpunkt gespeichert.
      </p>
    </div>
  );
}
