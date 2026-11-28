-- Needed for the exclusion constraint below: lets a GiST index compare plain values (cleaner_id) with "=".
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- A place to be cleaned, e.g. an office floor or a shopping centre.
CREATE TABLE site (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    address VARCHAR(300) NOT NULL,
    instructions TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One cleaning job at one site at a given time.
-- cleaner_id NULL = open shift that nobody has been assigned to.
-- Whether a shift "needs cover" is not stored: it is derived from cleaner_id and absence.
CREATE TABLE shift (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    site_id INTEGER NOT NULL REFERENCES site (id),
    -- If a user is deleted, their shifts become open instead of disappearing
    cleaner_id VARCHAR(255) REFERENCES app_user (id) ON DELETE SET NULL,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT shift_time_order CHECK (ends_at > starts_at),

    -- A cleaner can't be in two shifts at once. tstzrange is half-open [start, end),
    -- so back-to-back shifts (one ends 12:00, next starts 12:00) are allowed.
    -- NULL cleaner_id never equals anything, so any number of open shifts may overlap.
    CONSTRAINT shift_no_double_booking EXCLUDE USING gist (
        cleaner_id WITH =,
        tstzrange(starts_at, ends_at) WITH &&
    )
);

CREATE INDEX shift_starts_at_idx ON shift (starts_at);
CREATE INDEX shift_site_id_idx ON shift (site_id);

-- A period when a person can't work, reported by the cleaner (or a manager).
-- Linked to the person and a time range, not to single shifts: every shift of that
-- person overlapping the range needs cover.
CREATE TABLE absence (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    starts_at TIMESTAMPTZ NOT NULL,
    -- NULL = until further notice (return date unknown, typical on the first sick day).
    -- tstzrange(starts_at, NULL) has no upper bound, so it overlaps every later shift.
    ends_at TIMESTAMPTZ,
    -- Only a category, no free text: health details are sensitive data and not needed for planning
    reason VARCHAR(20) NOT NULL CHECK (reason IN ('sick', 'other')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- Passes when ends_at is NULL (comparison is unknown, and CHECK only rejects false)
    CONSTRAINT absence_time_order CHECK (ends_at > starts_at)
);

-- Speeds up "does this person have an absence overlapping this shift?"
CREATE INDEX absence_user_period_idx ON absence USING gist (user_id, tstzrange(starts_at, ends_at));
