import {
  mergeGroup,
  mergeBy,
  diffById,
  epochDayToISO,
  isoToEpochDay,
  type EpochDay,
  type ResourceKind,
} from "@craftomatic/domain";
import type { ProjectAssignmentDTO, ResourceAssignmentDTO, BatchRequest, WireDiff } from "./api/wire.js";

/**
 * Pure planning: given current state + an intent, compute the optimistic next
 * state AND the batch to POST. This reuses the framework-free domain package
 * (mergeGroup / mergeBy / diffById) — the same logic the server-side tests cover
 * — which is exactly what the legacy code trapped inside a React hook (A2/M1).
 */

export interface Plan {
  batch: BatchRequest;
  /** Optimistic full project list for the window (if projects changed). */
  nextProjects?: ProjectAssignmentDTO[];
  /** Optimistic full resource list per kind (if that kind changed). */
  nextResources?: Partial<Record<ResourceKind, ResourceAssignmentDTO[]>>;
}

function emptyDiff<T>(): WireDiff<T> {
  return { created: [], updated: [], deleted: [] };
}
function emptyBatch(): BatchRequest {
  return { projects: emptyDiff(), resources: emptyDiff() };
}

// --- project assignments ----------------------------------------------------

type PAWork = Omit<ProjectAssignmentDTO, "days"> & { days: EpochDay[] };
const paToWork = (p: ProjectAssignmentDTO): PAWork => ({ ...p, days: p.days.map(isoToEpochDay) });
const paToDTO = (p: PAWork): ProjectAssignmentDTO => ({ ...p, days: p.days.map(epochDayToISO) });

function mergeProjects(all: ProjectAssignmentDTO[], projectId: string, extra: PAWork[]): ProjectAssignmentDTO[] {
  const group = all.filter((p) => p.projectId === projectId).map(paToWork);
  const others = all.filter((p) => p.projectId !== projectId);
  const { merged } = mergeGroup<PAWork>([...group, ...extra], (s, n) => ({
    includeWeekends: s.includeWeekends && n.includeWeekends,
  }));
  return [...others, ...merged.map(paToDTO)];
}

export function planCreateProject(
  all: ProjectAssignmentDTO[],
  companyId: string,
  projectId: string,
  day: EpochDay,
): Plan {
  const created: PAWork = { id: crypto.randomUUID(), companyId, projectId, days: [day], description: "", includeWeekends: false };
  const next = mergeProjects(all, projectId, [created]);
  return { batch: { projects: diffById(all, next), resources: emptyDiff() }, nextProjects: next };
}

export function planDeleteProject(all: ProjectAssignmentDTO[], id: string): Plan {
  const next = all.filter((p) => p.id !== id);
  return { batch: { projects: diffById(all, next), resources: emptyDiff() }, nextProjects: next };
}

// --- resource assignments ---------------------------------------------------

type RAWork = Omit<ResourceAssignmentDTO, "days"> & { days: EpochDay[] };
const raToWork = (r: ResourceAssignmentDTO): RAWork => ({ ...r, days: r.days.map(isoToEpochDay) });
const raToDTO = (r: RAWork): ResourceAssignmentDTO => ({ ...r, days: r.days.map(epochDayToISO) });

/** Merge a kind's resource assignments per (resourceId, projectId) group. */
function mergeResources(all: ResourceAssignmentDTO[], extra: RAWork[]): ResourceAssignmentDTO[] {
  const { merged } = mergeBy<RAWork>(
    [...all.map(raToWork), ...extra],
    (r) => `${r.resourceId}:${r.projectId}`,
  );
  return merged.map(raToDTO);
}

/**
 * Assign a resource to a project on a day. If the project has no parent
 * assignment covering that day yet, one is created in the SAME batch and the new
 * child references it by its temp id — the server reconciles both ids atomically
 * (Part 2 §2.6, child->parent linking; review R2).
 */
export function planCreateResource(args: {
  projects: ProjectAssignmentDTO[];
  resources: ResourceAssignmentDTO[];
  companyId: string;
  kind: ResourceKind;
  resourceId: string;
  projectId: string;
  day: EpochDay;
}): Plan {
  const { projects, resources, companyId, kind, resourceId, projectId, day } = args;
  const iso = epochDayToISO(day);
  const batch = emptyBatch();

  // Find (or create) the parent project assignment covering this day.
  let parent = projects.find((p) => p.projectId === projectId && p.days.includes(iso));
  let nextProjects: ProjectAssignmentDTO[] | undefined;

  if (!parent) {
    const createdPA: PAWork = { id: crypto.randomUUID(), companyId, projectId, days: [day], description: "", includeWeekends: false };
    nextProjects = mergeProjects(projects, projectId, [createdPA]);
    batch.projects = diffById(projects, nextProjects);
    parent = paToDTO(createdPA); // temp parent; server remaps the id
  }

  const createdRA: RAWork = {
    id: crypto.randomUUID(),
    companyId,
    kind,
    resourceId,
    projectId,
    assignmentId: parent.id,
    days: [day],
    description: parent.description,
    isAllDay: true,
    startTime: "07:00",
    endTime: "17:00",
  };
  const nextResources = mergeResources(resources, [createdRA]);
  batch.resources = diffById(resources, nextResources);

  return { batch, nextProjects, nextResources: { [kind]: nextResources } };
}

export function planDeleteResource(
  resources: ResourceAssignmentDTO[],
  kind: ResourceKind,
  id: string,
): Plan {
  const next = resources.filter((r) => r.id !== id);
  return { batch: { projects: emptyDiff(), resources: diffById(resources, next) }, nextResources: { [kind]: next } };
}
