-- A person can't have two overlapping absences (same idea as shift_no_double_booking).
-- An open-ended absence (ends_at NULL) overlaps everything after its start.
ALTER TABLE absence
    ADD CONSTRAINT absence_no_overlap EXCLUDE USING gist (
        user_id WITH =,
        tstzrange(starts_at, ends_at) WITH &&
    );

-- The constraint creates its own GiST index on exactly these columns, so this one is no longer needed
DROP INDEX absence_user_period_idx;
