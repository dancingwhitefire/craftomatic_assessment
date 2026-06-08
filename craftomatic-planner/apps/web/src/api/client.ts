import type { ResourceKind } from "@craftomatic/domain";
import { epochDayToISO, type EpochDay } from "@craftomatic/domain";
import { COMPANY_ID } from "../config.js";
import type { BatchRequest, BatchResponse, Page, ProjectAssignmentDTO, ResourceAssignmentDTO } from "./wire.js";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: unknown,
  ) {
    super(`API error ${status}`);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      body = await res.text();
    }
    throw new ApiError(res.status, body);
  }
  return (await res.json()) as T;
}

/** Follow keyset cursors until the whole window is loaded (Part 2 §2.4). */
async function fetchAllPages<T>(makeUrl: (cursor?: string) => string): Promise<T[]> {
  const out: T[] = [];
  let cursor: string | undefined;
  do {
    const page = await request<Page<T>>(makeUrl(cursor));
    out.push(...page.items);
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return out;
}

const base = `/api/companies/${COMPANY_ID}`;

export function fetchProjectAssignments(from: EpochDay, to: EpochDay): Promise<ProjectAssignmentDTO[]> {
  const q = `from=${epochDayToISO(from)}&to=${epochDayToISO(to)}`;
  return fetchAllPages<ProjectAssignmentDTO>((c) => `${base}/project-assignments?${q}${c ? `&cursor=${c}` : ""}`);
}

export function fetchResourceAssignments(
  kind: ResourceKind,
  from: EpochDay,
  to: EpochDay,
): Promise<ResourceAssignmentDTO[]> {
  const q = `kind=${kind}&from=${epochDayToISO(from)}&to=${epochDayToISO(to)}`;
  return fetchAllPages<ResourceAssignmentDTO>((c) => `${base}/resource-assignments?${q}${c ? `&cursor=${c}` : ""}`);
}

export function postBatch(batch: BatchRequest, idempotencyKey: string): Promise<BatchResponse> {
  return request<BatchResponse>(`${base}/assignments/batch`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
    body: JSON.stringify(batch),
  });
}
