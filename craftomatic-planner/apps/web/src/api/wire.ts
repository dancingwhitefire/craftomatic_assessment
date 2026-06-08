import type { ResourceKind } from "@craftomatic/domain";

/** Wire DTOs — must stay in sync with apps/server/src/schema.ts. Dates are ISO 'YYYY-MM-DD'. */

export interface ProjectAssignmentDTO {
  id: string;
  companyId: string;
  projectId: string;
  days: string[];
  description: string;
  includeWeekends: boolean;
  version?: number;
}

export interface ResourceAssignmentDTO {
  id: string;
  companyId: string;
  kind: ResourceKind;
  resourceId: string;
  projectId: string;
  assignmentId: string;
  days: string[];
  description: string;
  isAllDay: boolean;
  startTime: string;
  endTime: string;
  version?: number;
}

export interface WireDiff<T> {
  created: T[];
  updated: T[];
  deleted: string[];
}

export interface BatchRequest {
  projects: WireDiff<ProjectAssignmentDTO>;
  resources: WireDiff<ResourceAssignmentDTO>;
}

export interface BatchResponse {
  projects: ProjectAssignmentDTO[];
  resources: ResourceAssignmentDTO[];
  idRemap: Record<string, string>;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}
