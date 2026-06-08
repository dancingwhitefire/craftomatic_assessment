import type {
  ProjectAssignmentDTO,
  ResourceAssignmentDTO,
  BatchRequest,
  BatchResponse,
  ResourceKindDTO,
} from "../schema.js";

export interface ViewportArgs {
  companyId: string;
  from: string; // ISO
  to: string; // ISO
  cursor?: string;
  limit: number;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

/**
 * The route handlers depend only on this interface, so they can be driven by the
 * in-memory repo (zero-dependency local dev + fast tests) or the Postgres repo
 * (production). This is the seam the Part 4 integration tests target.
 */
export interface AssignmentRepository {
  listProjectAssignments(args: ViewportArgs): Promise<Page<ProjectAssignmentDTO>>;
  listResourceAssignments(args: ViewportArgs & { kind: ResourceKindDTO }): Promise<Page<ResourceAssignmentDTO>>;

  /** Apply a project+resource diff atomically. Rejects on resource double-booking. */
  applyBatch(companyId: string, batch: BatchRequest): Promise<BatchResponse>;

  /** Optional convenience for tests/seeding. */
  reset?(): Promise<void>;
}

/** Thrown when an edit would double-book a resource (mirrors the DB exclusion constraint). */
export class DoubleBookingError extends Error {
  constructor(
    public readonly resourceId: string,
    public readonly conflictingId: string,
  ) {
    super(`Resource ${resourceId} is already booked on overlapping days (conflicts with ${conflictingId})`);
    this.name = "DoubleBookingError";
  }
}
