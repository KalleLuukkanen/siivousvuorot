// SQL for the shift table. No HTTP here: functions take plain values and return rows.
import { sql } from "../db.js";

export type Shift = {
    id: number;
    startsAt: Date;
    endsAt: Date;
    completedAt: Date | null;
    site: { id: number; name: string; address: string; instructions: string | null };
    cleaner: { id: string; name: string } | null;
    // Derived, not stored: not completed, and no cleaner assigned or the cleaner is absent during the shift
    needsCover: boolean;
    // Category of the cleaner's absence overlapping the shift, if any (never free text)
    absenceReason: "sick" | "other" | null;
};

export const SHIFT_SCOPES = ["upcoming", "past", "needs-cover"] as const;
// upcoming    = still the cleaner's to-do: not completed, including ended ones that were never marked done
//               (except shifts during the cleaner's absence). Oldest first, so overdue ones come on top.
// past        = completed, or ended while the cleaner was absent. Latest first.
// needs-cover = needs a (new) cleaner and hasn't ended yet, i.e. the manager can still act. Soonest first.
export type ShiftScope = (typeof SHIFT_SCOPES)[number];

type FindShiftsFilter = {
    from: Date;
    to: Date;
    // When set, only this cleaner's shifts are returned
    cleanerId?: string;
    // When not set, every shift in the period is returned
    scope?: ShiftScope;
};

// Fixed SQL reused below. "abs" is the cleaner's absence overlapping the shift (from the LATERAL join).
const cleanerIsAbsent = sql`abs.reason IS NOT NULL`;
const needsCover = sql`(s.completed_at IS NULL AND (s.cleaner_id IS NULL OR ${cleanerIsAbsent}))`;

// Returns shifts that overlap the period [from, to)
export async function findShifts({ from, to, cleanerId, scope }: FindShiftsFilter) {
    // Fragments are fixed SQL chosen here, never text from the request
    const scopeFilter =
        scope === "upcoming" ? sql`AND s.completed_at IS NULL AND (s.ends_at > now() OR NOT ${cleanerIsAbsent})`
        : scope === "past" ? sql`AND (s.completed_at IS NOT NULL OR (s.ends_at <= now() AND ${cleanerIsAbsent}))`
        : scope === "needs-cover" ? sql`AND ${needsCover} AND s.ends_at > now()`
        : sql``;
    const order = scope === "past" ? sql`s.starts_at DESC` : sql`s.starts_at`;

    return sql<Shift[]>`
        SELECT
            s.id,
            s.starts_at    AS "startsAt",
            s.ends_at      AS "endsAt",
            s.completed_at AS "completedAt",
            json_build_object(
                'id', site.id, 'name', site.name,
                'address', site.address, 'instructions', site.instructions
            ) AS site,
            CASE WHEN u.id IS NULL THEN NULL
                 ELSE json_build_object('id', u.id, 'name', u.name)
            END AS cleaner,
            -- A completed shift never needs cover, even if an absence reported later overlaps it
            ${needsCover} AS "needsCover",
            abs.reason AS "absenceReason"
        FROM shift s
        JOIN site ON site.id = s.site_id
        LEFT JOIN app_user u ON u.id = s.cleaner_id
        -- LATERAL: the subquery runs per shift row and may use its columns (s.cleaner_id, s.starts_at...).
        -- LEFT JOIN ... ON true keeps shifts with no absence (abs.* is then NULL).
        LEFT JOIN LATERAL (
            SELECT a.reason
            FROM absence a
            WHERE a.user_id = s.cleaner_id
              AND tstzrange(a.starts_at, a.ends_at) && tstzrange(s.starts_at, s.ends_at)
            -- Two back-to-back absences could both touch one shift; one row is enough
            LIMIT 1
        ) abs ON true
        WHERE s.starts_at < ${to}
          AND s.ends_at > ${from}
          ${cleanerId ? sql`AND s.cleaner_id = ${cleanerId}` : sql``}
          ${scopeFilter}
        ORDER BY ${order}, site.name`;
}

// The fields needed to decide whether a shift may be changed
export async function findShiftById(id: number) {
    const [shift] = await sql<{ id: number; cleanerId: string | null; completedAt: Date | null }[]>`
        SELECT id, cleaner_id AS "cleanerId", completed_at AS "completedAt"
        FROM shift
        WHERE id = ${id}`;
    return shift;
}

// Marks the shift done, but only if every rule holds at the moment of the UPDATE:
// it is this cleaner's shift, it has started and it isn't done yet.
// Returns undefined if no row matched; the caller then finds out which rule failed.
export async function markShiftCompleted(id: number, cleanerId: string) {
    const [shift] = await sql<{ id: number; completedAt: Date }[]>`
        UPDATE shift
        SET completed_at = now()
        WHERE id = ${id}
          AND cleaner_id = ${cleanerId}
          AND starts_at <= now()
          AND completed_at IS NULL
        RETURNING id, completed_at AS "completedAt"`;
    return shift;
}
