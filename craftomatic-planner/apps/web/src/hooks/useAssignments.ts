import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ResourceKind } from "@craftomatic/domain";
import type { EpochDay } from "@craftomatic/domain";
import { fetchProjectAssignments, fetchResourceAssignments, postBatch } from "../api/client.js";
import type { ProjectAssignmentDTO, ResourceAssignmentDTO, BatchRequest } from "../api/wire.js";
import { COMPANY_ID } from "../config.js";
import type { Window } from "../viewport.js";
import type { Plan } from "../planning.js";

const projectKey = (from: EpochDay, to: EpochDay) => ["project-assignments", COMPANY_ID, from, to] as const;
const resourceKey = (kind: ResourceKind, from: EpochDay, to: EpochDay) =>
  ["resource-assignments", COMPANY_ID, kind, from, to] as const;

export function useProjectAssignments(win: Window) {
  return useQuery({
    queryKey: projectKey(win.from, win.to),
    queryFn: () => fetchProjectAssignments(win.from, win.to),
    staleTime: 30_000,
  });
}

export function useResourceAssignments(kind: ResourceKind, win: Window) {
  return useQuery({
    queryKey: resourceKey(kind, win.from, win.to),
    queryFn: () => fetchResourceAssignments(kind, win.from, win.to),
    staleTime: 30_000,
  });
}

/**
 * The optimistic "outbox" mutation for project assignments. Directly addresses
 * the legacy reliability bugs:
 *  - optimistic update + **rollback on error** (review R1: no more assume-success),
 *  - **idempotency key** per attempt (review R3),
 *  - **temp-id -> server-id reconciliation** from the response (review R2).
 */
export function useApplyProjectPlan(win: Window) {
  const qc = useQueryClient();
  const key = projectKey(win.from, win.to);

  return useMutation({
    mutationFn: async (plan: Plan) => {
      const idempotencyKey = crypto.randomUUID();
      return postBatch(plan.batch, idempotencyKey);
    },
    onMutate: async (plan: Plan) => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<ProjectAssignmentDTO[]>(key);
      if (plan.nextProjects) qc.setQueryData<ProjectAssignmentDTO[]>(key, plan.nextProjects);
      return { previous };
    },
    onError: (_err, _plan, ctx) => {
      if (ctx?.previous) qc.setQueryData(key, ctx.previous);
    },
    onSuccess: (res) => {
      if (Object.keys(res.idRemap).length === 0) return;
      qc.setQueryData<ProjectAssignmentDTO[]>(key, (cur) =>
        (cur ?? []).map((p) => {
          const serverId = res.idRemap[p.id];
          if (!serverId) return p;
          const canonical = res.projects.find((sp) => sp.id === serverId);
          return canonical ?? { ...p, id: serverId };
        }),
      );
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: key });
    },
  });
}

/**
 * Mutation for resource assignments, handling both optimistic updates and
 * temp-id reconciliation when parent project assignments are auto-created.
 */
export function useApplyResourcePlan(kind: ResourceKind, win: Window) {
  const qc = useQueryClient();
  const projKey = projectKey(win.from, win.to);
  const resourceKey_ = resourceKey(kind, win.from, win.to);

  return useMutation({
    mutationFn: async (plan: Plan) => {
      const idempotencyKey = crypto.randomUUID();
      return postBatch(plan.batch, idempotencyKey);
    },
    onMutate: async (plan: Plan) => {
      await qc.cancelQueries({ queryKey: resourceKey_ });
      await qc.cancelQueries({ queryKey: projKey });
      const prevResources = qc.getQueryData<ResourceAssignmentDTO[]>(resourceKey_);
      const prevProjects = qc.getQueryData<ProjectAssignmentDTO[]>(projKey);
      if (plan.nextResources?.[kind]) {
        qc.setQueryData<ResourceAssignmentDTO[]>(resourceKey_, plan.nextResources[kind]);
      }
      if (plan.nextProjects) {
        qc.setQueryData<ProjectAssignmentDTO[]>(projKey, plan.nextProjects);
      }
      return { prevResources, prevProjects };
    },
    onError: (_err, _plan, ctx) => {
      if (ctx?.prevResources) qc.setQueryData(resourceKey_, ctx.prevResources);
      if (ctx?.prevProjects) qc.setQueryData(projKey, ctx.prevProjects);
    },
    onSuccess: (res) => {
      if (Object.keys(res.idRemap).length === 0) return;
      qc.setQueryData<ResourceAssignmentDTO[]>(resourceKey_, (cur) =>
        (cur ?? []).map((r) => {
          const serverId = res.idRemap[r.id];
          if (!serverId) return r;
          const canonical = res.resources.find((sr) => sr.id === serverId);
          return canonical ?? { ...r, id: serverId };
        }),
      );
      qc.setQueryData<ProjectAssignmentDTO[]>(projKey, (cur) =>
        (cur ?? []).map((p) => {
          const serverId = res.idRemap[p.id];
          if (!serverId) return p;
          const canonical = res.projects.find((sp) => sp.id === serverId);
          return canonical ?? { ...p, id: serverId };
        }),
      );
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: resourceKey_ });
      void qc.invalidateQueries({ queryKey: projKey });
    },
  });
}

export type { ResourceAssignmentDTO };
