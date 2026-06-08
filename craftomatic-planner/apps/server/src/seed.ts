import { isoToEpochDay } from "@craftomatic/domain";
import type { ResourceKindDTO } from "./schema.js";
import { MemoryRepository } from "./repo/memory.js";
import { SEED_COMPANY_ID } from "./config.js";

/** Deterministic uuid-shaped id from a label, so the demo data is stable across restarts. */
function id(label: string): string {
  let h = 0;
  for (let i = 0; i < label.length; i++) h = (Math.imul(31, h) + label.charCodeAt(i)) | 0;
  const hex = (h >>> 0).toString(16).padStart(8, "0");
  return `${hex}-0000-4000-8000-${hex}00000000`.slice(0, 36);
}

const days = (iso: string[]) => iso.map(isoToEpochDay);

// Week 17 of 2026 starts Mon 2026-04-20 (matches the provided screenshot).
const MON = "2026-04-20";
const TUE = "2026-04-21";
const WED = "2026-04-22";
const THU = "2026-04-23";
const FRI = "2026-04-24";

interface SeedSpec {
  project: string;
  projectDays: string[];
  resources: { kind: ResourceKindDTO; resource: string; days: string[] }[];
}

const specs: SeedSpec[] = [
  {
    project: "p-baustelle-c",
    projectDays: [WED, THU, FRI],
    resources: [{ kind: "user", resource: "u-anna-b", days: [WED, THU, FRI] }],
  },
  {
    project: "p-schmitt",
    projectDays: [MON, TUE, WED, THU, FRI],
    resources: [
      { kind: "user", resource: "u-anna-brueckner", days: [MON, TUE, WED, THU, FRI] },
      { kind: "team", resource: "t-kolonne-1", days: [MON, TUE, WED, THU, FRI] },
    ],
  },
  {
    project: "p-maler",
    projectDays: [MON, TUE, WED],
    resources: [
      { kind: "user", resource: "u-johannes-braun", days: [MON, TUE, WED] },
      { kind: "vehicle", resource: "v-fn-ba-109", days: [MON, TUE, WED] },
      { kind: "vehicle", resource: "v-ab-cd-1", days: [MON, TUE, WED] },
    ],
  },
  {
    project: "p-fassade",
    projectDays: [MON, TUE, WED, THU, FRI],
    resources: [{ kind: "team", resource: "t-kolonne-2", days: [THU, FRI] }],
  },
];

export function buildSeededMemoryRepo(): MemoryRepository {
  const repo = new MemoryRepository();
  for (const spec of specs) {
    const projectId = id(spec.project);
    const assignmentId = id(`pa-${spec.project}`);
    repo.seedProject({
      id: assignmentId,
      companyId: SEED_COMPANY_ID,
      projectId,
      days: days(spec.projectDays),
      description: spec.project,
      includeWeekends: false,
    });
    for (const r of spec.resources) {
      repo.seedResource({
        id: id(`ra-${spec.project}-${r.resource}`),
        companyId: SEED_COMPANY_ID,
        kind: r.kind,
        resourceId: id(r.resource),
        projectId,
        assignmentId,
        days: days(r.days),
        description: spec.project,
        isAllDay: true,
        startTime: "07:00",
        endTime: "17:00",
      });
    }
  }
  return repo;
}
