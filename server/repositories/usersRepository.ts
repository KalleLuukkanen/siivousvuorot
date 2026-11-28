// SQL for app_user. Better Auth owns the table (sign-up, passwords); here we only read it.
import { sql } from "../db.js";
import type { Role } from "../middleware/auth.js";
import { absenceEndDate, absenceIsCurrent, absenceStartDate, type Absence } from "./absencesRepository.js";

export async function findUserById(id: string) {
    const [user] = await sql<{ id: string; name: string; role: Role }[]>`
        SELECT id, name, role FROM app_user WHERE id = ${id}`;
    return user;
}

export type Employee = {
    id: string;
    name: string;
    email: string;
    // Not yet completed shifts starting within the next 7 days
    upcomingShiftCount: number;
    // Current and upcoming absences, earliest first
    absences: Absence[];
};

// Every cleaner with their workload for the coming week and their absences, in one query
export async function findCleanersWithAbsences() {
    return sql<Employee[]>`
        SELECT
            u.id,
            u.name,
            u.email,
            (
                SELECT count(*)::int
                FROM shift s
                WHERE s.cleaner_id = u.id
                  AND s.completed_at IS NULL
                  AND s.starts_at >= now()
                  AND s.starts_at < now() + interval '7 days'
            ) AS "upcomingShiftCount",
            -- json_agg collects the absences into one JSON array per cleaner; COALESCE turns "none" into []
            COALESCE(
                (
                    SELECT json_agg(json_build_object(
                        'id', a.id,
                        'startDate', ${absenceStartDate},
                        'endDate', ${absenceEndDate},
                        'reason', a.reason,
                        'hasStarted', a.starts_at <= now()
                    ) ORDER BY a.starts_at)
                    FROM absence a
                    WHERE a.user_id = u.id AND ${absenceIsCurrent}
                ),
                '[]'
            ) AS absences
        FROM app_user u
        WHERE u.role = 'cleaner'
        ORDER BY u.name`;
}

// Case-insensitive, like the app_user_email_unique index
export async function emailExists(email: string) {
    const [row] = await sql`SELECT 1 FROM app_user WHERE lower(email) = lower(${email})`;
    return row !== undefined;
}
