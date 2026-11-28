-- Each user has exactly one role: a manager plans shifts, a cleaner carries them out.
-- New users default to the least-privileged role.
ALTER TABLE "app_user"
    ADD COLUMN "role" VARCHAR(20) NOT NULL DEFAULT 'cleaner'
    CHECK ("role" IN ('manager', 'cleaner'));
