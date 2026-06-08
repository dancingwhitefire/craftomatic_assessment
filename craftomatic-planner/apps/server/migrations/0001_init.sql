-- Craftomatic Planner — initial schema.
-- Implements Part 2 §2.7: range-indexed assignments with a DB-enforced
-- "no resource double-booked" invariant. Requires PostgreSQL 14+ (datemultirange).

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Parent assignment: a block of work on a project over a set of days.
CREATE TABLE IF NOT EXISTS project_assignment (
  id               uuid PRIMARY KEY,
  company_id       uuid NOT NULL,
  project_id       uuid NOT NULL,
  during           datemultirange NOT NULL,   -- the day-set (gaps preserved)
  days             date[] NOT NULL,           -- explicit days, canonical for the app
  description      text NOT NULL DEFAULT '',
  include_weekends boolean NOT NULL DEFAULT false,
  updated_at       timestamptz NOT NULL DEFAULT now(),
  version          integer NOT NULL DEFAULT 1
);

-- Core viewport query: overlap of company's assignments with the visible window.
CREATE INDEX IF NOT EXISTS pa_company_during_gist
  ON project_assignment USING gist (company_id, during);
CREATE INDEX IF NOT EXISTS pa_company_project
  ON project_assignment (company_id, project_id);
-- Backs keyset pagination ORDER BY lower(during), id.
CREATE INDEX IF NOT EXISTS pa_keyset
  ON project_assignment (company_id, (lower(during)), id);

-- Child assignment: links a concrete resource (user/team/vehicle) to a parent.
CREATE TABLE IF NOT EXISTS resource_assignment (
  id            uuid PRIMARY KEY,
  company_id    uuid NOT NULL,
  kind          text NOT NULL CHECK (kind IN ('user', 'team', 'vehicle')),
  resource_id   uuid NOT NULL,
  project_id    uuid NOT NULL,
  assignment_id uuid NOT NULL REFERENCES project_assignment(id) ON DELETE CASCADE,
  during        datemultirange NOT NULL,
  days          date[] NOT NULL,
  description   text NOT NULL DEFAULT '',
  is_all_day    boolean NOT NULL DEFAULT true,
  start_time    text NOT NULL DEFAULT '07:00',
  end_time      text NOT NULL DEFAULT '17:00',
  updated_at    timestamptz NOT NULL DEFAULT now(),
  version       integer NOT NULL DEFAULT 1,

  -- The invariant: a single resource may not be booked on overlapping days.
  -- Enforced centrally so it cannot be violated by a client bug or a race.
  CONSTRAINT ra_no_double_booking
    EXCLUDE USING gist (resource_id WITH =, during WITH &&)
);

CREATE INDEX IF NOT EXISTS ra_company_during_gist
  ON resource_assignment USING gist (company_id, during);
CREATE INDEX IF NOT EXISTS ra_company_resource
  ON resource_assignment (company_id, resource_id);
CREATE INDEX IF NOT EXISTS ra_assignment
  ON resource_assignment (assignment_id);
CREATE INDEX IF NOT EXISTS ra_keyset
  ON resource_assignment (company_id, kind, (lower(during)), id);

-- Idempotency keys for safe write retries (Part 2 §2.6, review R3).
CREATE TABLE IF NOT EXISTS idempotency_key (
  key        text PRIMARY KEY,
  response   jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
