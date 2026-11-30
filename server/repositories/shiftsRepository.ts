// SQL for the shift table. No HTTP here: functions take plain values and return rows.
import { sql } from "../db.js";
import { TIME_ZONE } from "../config.js";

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
    const [shift] = await sql<{ id: number; cleanerId: string | null; startsAt: Date; completedAt: Date | null }[]>`
        SELECT id, cleaner_id AS "cleanerId", starts_at AS "startsAt", completed_at AS "completedAt"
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

// The closest shift before or after the target shift, for judging how a substitute's day fits together
export type NeighborShift = {
    siteName: string;
    startsAt: string;
    endsAt: string;
    gapMinutes: number; // time between this shift and the target shift
    sameDay: boolean; // on the same Finnish calendar day as the target shift
};

export type SubstituteCandidate = {
    id: string;
    name: string;
    previousShift: NeighborShift | null;
    nextShift: NeighborShift | null;
};

// Cleaners who could take the shift: not the shift's own (absent) cleaner,
// no overlapping shift and no overlapping absence. Includes each one's previous and next shift.
export async function findSubstituteCandidates(shiftId: number) {
    return sql<SubstituteCandidate[]>`
        SELECT
            u.id,
            u.name,
            CASE WHEN prev.starts_at IS NULL THEN NULL ELSE json_build_object(
                'siteName', prev.site_name, 'startsAt', prev.starts_at, 'endsAt', prev.ends_at,
                'gapMinutes', extract(epoch FROM t.starts_at - prev.ends_at)::int / 60,
                'sameDay', (prev.ends_at AT TIME ZONE ${TIME_ZONE})::date = (t.starts_at AT TIME ZONE ${TIME_ZONE})::date
            ) END AS "previousShift",
            CASE WHEN next.starts_at IS NULL THEN NULL ELSE json_build_object(
                'siteName', next.site_name, 'startsAt', next.starts_at, 'endsAt', next.ends_at,
                'gapMinutes', extract(epoch FROM next.starts_at - t.ends_at)::int / 60,
                'sameDay', (next.starts_at AT TIME ZONE ${TIME_ZONE})::date = (t.ends_at AT TIME ZONE ${TIME_ZONE})::date
            ) END AS "nextShift"
        FROM app_user u
        -- t = the target shift; one row, so this just makes its columns available below
        CROSS JOIN (SELECT starts_at, ends_at, cleaner_id FROM shift WHERE id = ${shiftId}) t
        LEFT JOIN LATERAL (
            SELECT p.starts_at, p.ends_at, site.name AS site_name
            FROM shift p JOIN site ON site.id = p.site_id
            WHERE p.cleaner_id = u.id AND p.ends_at <= t.starts_at
            ORDER BY p.ends_at DESC
            LIMIT 1
        ) prev ON true
        LEFT JOIN LATERAL (
            SELECT n.starts_at, n.ends_at, site.name AS site_name
            FROM shift n JOIN site ON site.id = n.site_id
            WHERE n.cleaner_id = u.id AND n.starts_at >= t.ends_at
            ORDER BY n.starts_at
            LIMIT 1
        ) next ON true
        WHERE u.role = 'cleaner'
          -- IS DISTINCT FROM also works when the shift has no cleaner (NULL)
          AND u.id IS DISTINCT FROM t.cleaner_id
          AND NOT EXISTS (
              SELECT 1 FROM shift o
              WHERE o.cleaner_id = u.id
                AND tstzrange(o.starts_at, o.ends_at) && tstzrange(t.starts_at, t.ends_at)
          )
          AND NOT EXISTS (
              SELECT 1 FROM absence a
              WHERE a.user_id = u.id
                AND tstzrange(a.starts_at, a.ends_at) && tstzrange(t.starts_at, t.ends_at)
          )
        ORDER BY u.name`;
}

// Sets a substitute, but only while the shift still needs cover and the substitute isn't absent.
// A double booking is stopped by the shift_no_double_booking constraint (Postgres error 23P01).
// Returns undefined if the conditions didn't hold.
export async function assignCleaner(shiftId: number, cleanerId: string) {
    const [shift] = await sql<{ id: number }[]>`
        UPDATE shift s
        SET cleaner_id = ${cleanerId}
        WHERE s.id = ${shiftId}
          AND s.completed_at IS NULL
          AND s.ends_at > now()
          -- Still needs cover: open, or the current cleaner is absent
          AND (
              s.cleaner_id IS NULL
              OR EXISTS (
                  SELECT 1 FROM absence a
                  WHERE a.user_id = s.cleaner_id
                    AND tstzrange(a.starts_at, a.ends_at) && tstzrange(s.starts_at, s.ends_at)
              )
          )
          -- The substitute isn't absent either
          AND NOT EXISTS (
              SELECT 1 FROM absence a
              WHERE a.user_id = ${cleanerId}
                AND tstzrange(a.starts_at, a.ends_at) && tstzrange(s.starts_at, s.ends_at)
          )
        RETURNING s.id`;
    return shift;
}

export type NewShifts = {
    siteId: number;
    // null = open shift
    cleanerId: string | null;
    // Finnish calendar days, one shift per day
    dates: string[];
    // "HH:MM" Finnish time. An end not after the start means the shift ends the next day (night shift).
    startTime: string;
    endTime: string;
};

// The planned shifts as rows (date, starts_at, ends_at), for use in a WITH clause.
// date + time gives a local timestamp; AT TIME ZONE turns it into the real moment in Finnish time,
// so 18:00 stays 18:00 also on the other side of a daylight saving change.
function plannedShifts({ dates, startTime, endTime }: Pick<NewShifts, "dates" | "startTime" | "endTime">) {
    return sql`
        SELECT
            d::text AS date,
            (d + ${startTime}::time) AT TIME ZONE ${TIME_ZONE} AS starts_at,
            (d + CASE WHEN ${endTime}::time <= ${startTime}::time THEN 1 ELSE 0 END + ${endTime}::time)
                AT TIME ZONE ${TIME_ZONE} AS ends_at
        FROM unnest(${sql.array(dates)}::date[]) AS d`;
}

// Days on which the cleaner already has a shift overlapping the planned one
export async function findConflictingDates(newShifts: NewShifts & { cleanerId: string }) {
    const rows = await sql<{ date: string }[]>`
        WITH planned AS (${plannedShifts(newShifts)})
        SELECT p.date
        FROM planned p
        WHERE EXISTS (
            SELECT 1 FROM shift s
            WHERE s.cleaner_id = ${newShifts.cleanerId}
              AND tstzrange(s.starts_at, s.ends_at) && tstzrange(p.starts_at, p.ends_at)
        )
        ORDER BY p.date`;
    return rows.map((row) => row.date);
}

// Creates every shift of the series in one statement: either all rows are inserted or none.
// A double booking is stopped by the shift_no_double_booking constraint (Postgres error 23P01).
export async function createShifts(newShifts: NewShifts) {
    const rows = await sql<{ id: number }[]>`
        WITH planned AS (${plannedShifts(newShifts)})
        INSERT INTO shift (site_id, cleaner_id, starts_at, ends_at)
        SELECT ${newShifts.siteId}, ${newShifts.cleanerId}, p.starts_at, p.ends_at
        FROM planned p
        ORDER BY p.starts_at
        RETURNING id`;
    return rows.map((row) => row.id);
}

// New cleaner and time for one shift. The same rules as NewShifts, but for a single day.
export type ShiftChanges = {
    cleanerId: string | null;
    date: string;
    startTime: string;
    endTime: string;
};

// Whether the cleaner has an absence overlapping the given shift time
export async function isCleanerAbsent(cleanerId: string, { date, startTime, endTime }: Omit<ShiftChanges, "cleanerId">) {
    const [{ absent }] = await sql<{ absent: boolean }[]>`
        WITH planned AS (${plannedShifts({ dates: [date], startTime, endTime })})
        SELECT EXISTS (
            SELECT 1 FROM absence a, planned p
            WHERE a.user_id = ${cleanerId}
              AND tstzrange(a.starts_at, a.ends_at) && tstzrange(p.starts_at, p.ends_at)
        ) AS absent`;
    return absent;
}

// Changes one shift's cleaner and time. Only this row changes, also when it was created as part
// of a series: every shift is its own row. The rules are checked at the moment of the UPDATE:
// the shift hasn't started or been completed, and the new start is in the future.
// A double booking is stopped by the shift_no_double_booking constraint (Postgres error 23P01).
// Returns undefined if no row matched; the caller then finds out which rule failed.
export async function updateShift(id: number, { cleanerId, date, startTime, endTime }: ShiftChanges) {
    const [shift] = await sql<{ id: number }[]>`
        WITH planned AS (${plannedShifts({ dates: [date], startTime, endTime })})
        UPDATE shift s
        SET cleaner_id = ${cleanerId}, starts_at = p.starts_at, ends_at = p.ends_at
        FROM planned p
        WHERE s.id = ${id}
          AND s.completed_at IS NULL
          AND s.starts_at > now()
          AND p.starts_at > now()
        RETURNING s.id`;
    return shift;
}
