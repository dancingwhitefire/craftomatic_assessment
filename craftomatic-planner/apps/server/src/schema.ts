import { z } from "zod";

/**
 * Wire DTOs and validation (Zod) for the API boundary.
 *
 * Dates cross the wire as ISO 'YYYY-MM-DD' strings (stable, timezone-free); the
 * server converts to/from epoch days internally. Validating at the boundary is
 * the Part 2 §2.6 answer to the legacy code's `as`-cast type holes (review M2).
 */

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");
const uuid = z.string().uuid();

export const resourceKind = z.enum(["user", "team", "vehicle"]);
export type ResourceKindDTO = z.infer<typeof resourceKind>;

export const projectAssignmentDTO = z.object({
  id: uuid,
  companyId: uuid,
  projectId: uuid,
  days: z.array(isoDate).min(1),
  description: z.string().default(""),
  includeWeekends: z.boolean().default(false),
  version: z.number().int().optional(),
});
export type ProjectAssignmentDTO = z.infer<typeof projectAssignmentDTO>;

export const resourceAssignmentDTO = z.object({
  id: uuid,
  companyId: uuid,
  kind: resourceKind,
  resourceId: uuid,
  projectId: uuid,
  assignmentId: uuid,
  days: z.array(isoDate).min(1),
  description: z.string().default(""),
  isAllDay: z.boolean().default(true),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).default("07:00"),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).default("17:00"),
  version: z.number().int().optional(),
});
export type ResourceAssignmentDTO = z.infer<typeof resourceAssignmentDTO>;

function diffSchema<T extends z.ZodTypeAny>(item: T) {
  return z.object({
    created: z.array(item).default([]),
    updated: z.array(item).default([]),
    deleted: z.array(uuid).default([]),
  });
}

export const batchRequest = z.object({
  projects: diffSchema(projectAssignmentDTO).default({ created: [], updated: [], deleted: [] }),
  resources: diffSchema(resourceAssignmentDTO).default({ created: [], updated: [], deleted: [] }),
});
export type BatchRequest = z.infer<typeof batchRequest>;

export const viewportQuery = z.object({
  from: isoDate,
  to: isoDate,
  kind: resourceKind.optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(200),
});
export type ViewportQuery = z.infer<typeof viewportQuery>;

export interface BatchResponse {
  projects: ProjectAssignmentDTO[];
  resources: ResourceAssignmentDTO[];
  /** temp (client) id -> canonical (server) id, for outbox reconciliation (review R2). */
  idRemap: Record<string, string>;
}
