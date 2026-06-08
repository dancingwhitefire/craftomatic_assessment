/**
 * Idempotency store. A write carrying an `Idempotency-Key` header is executed at
 * most once; a retry with the same key returns the stored response instead of
 * re-applying the mutation (Part 2 §2.6 / review R3). This in-memory version is
 * fine for a single instance; the Postgres-backed `idempotency_key` table (see
 * the migration) is the multi-instance equivalent.
 */
export class IdempotencyStore {
  private entries = new Map<string, { value: unknown; expires: number }>();
  constructor(private readonly ttlMs = 24 * 60 * 60 * 1000) {}

  get(key: string): unknown | undefined {
    const hit = this.entries.get(key);
    if (!hit) return undefined;
    if (hit.expires < this.now()) {
      this.entries.delete(key);
      return undefined;
    }
    return hit.value;
  }

  set(key: string, value: unknown): void {
    this.entries.set(key, { value, expires: this.now() + this.ttlMs });
  }

  // Injected so tests can control time deterministically (Date.now is non-deterministic).
  private now(): number {
    return Date.now();
  }
}
