// SQL for the absence table. No HTTP here: functions take plain values and return rows.
//
// The API talks in Finnish calendar days ("YYYY-MM-DD"), the table in exact moments:
//   starts_at = first day 00:00 Finnish time
//   ends_at   = the day after the last day, 00:00 (ranges are half-open, so that moment is not included)
//               or NULL = until further notice
import { sql } from "../db.js";
import { TIME_ZONE } from "../config.js";

export const ABSENCE_REASONS = ["sick", "other"] as const;
export type AbsenceReason = (typeof ABSENCE_REASONS)[number];

export type Absence = {
    id: number;
    startDate: string; // first day of absence
    endDate: string | null; // last day of absence, null = until further notice
    reason: AbsenceReason;
    hasStarted: boolean;
};

// Fixed SQL shared with other queries (e.g. the employee list). They expect the table alias "a".
// ::text keeps dates as "YYYY-MM-DD" instead of turning them into JS Dates (which have a time and time zone)
export const absenceStartDate = sql`(a.starts_at AT TIME ZONE ${TIME_ZONE})::date::text`;
export const absenceEndDate = sql`((a.ends_at AT TIME ZONE ${TIME_ZONE})::date - 1)::text`;
// Current or upcoming = hasn't ended yet
export const absenceIsCurrent = sql`(a.ends_at IS NULL OR a.ends_at > now())`;

// The user's current and upcoming absences
export async function findCurrentAbsences(userId: string) {
    return sql<Absence[]>`
        SELECT
            a.id,
            ${absenceStartDate} AS "startDate",
            ${absenceEndDate} AS "endDate",
            a.reason,
            a.starts_at <= now() AS "hasStarted"
        FROM absence a
        WHERE a.user_id = ${userId}
          AND ${absenceIsCurrent}
        ORDER BY a.starts_at`;
}

type NewAbsence = {
    userId: string;
    startDate: string;
    endDate: string | null;
    reason: AbsenceReason;
};

// Throws a Postgres error with code 23P01 if it overlaps another absence (absence_no_overlap)
export async function createAbsence({ userId, startDate, endDate, reason }: NewAbsence) {
    const [absence] = await sql<{ id: number }[]>`
        INSERT INTO absence (user_id, starts_at, ends_at, reason)
        VALUES (
            ${userId},
            ${startDate}::date::timestamp AT TIME ZONE ${TIME_ZONE},
            (${endDate}::date + 1)::timestamp AT TIME ZONE ${TIME_ZONE},
            ${reason}
        )
        RETURNING id`;
    return absence;
}

// "Back to work" / "cancel": an absence that has started ends now,
// one that hasn't started yet is removed. Returns undefined if the user has no such ongoing absence.
export async function endAbsence(id: number, userId: string) {
    return sql.begin(async (tx) => {
        const [cancelled] = await tx`
            DELETE FROM absence
            WHERE id = ${id} AND user_id = ${userId} AND starts_at > now()
            RETURNING id`;
        if (cancelled) return { id, result: "cancelled" as const };

        const [ended] = await tx`
            UPDATE absence
            SET ends_at = now()
            WHERE id = ${id} AND user_id = ${userId}
              AND starts_at <= now()
              AND (ends_at IS NULL OR ends_at > now())
            RETURNING id`;
        if (ended) return { id, result: "ended" as const };

        return undefined;
    });
}
