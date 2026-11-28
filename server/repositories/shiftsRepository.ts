// SQL for the shift table. No HTTP here: functions take plain values and return rows.
import { sql } from "../db.js";

export type Shift = {
    id: number;
    startsAt: Date;
    endsAt: Date;
    completedAt: Date | null;
    site: { id: number; name: string; address: string; instructions: string | null };
    cleaner: { id: string; name: string } | null;
    // Derived, not stored: no cleaner assigned, or the cleaner is absent during the shift
    needsCover: boolean;
};

type FindShiftsFilter = {
    from: Date;
    to: Date;
    // When set, only this cleaner's shifts are returned
    cleanerId?: string;
};

// Returns shifts that overlap the period [from, to), in start order.
export async function findShifts({ from, to, cleanerId }: FindShiftsFilter) {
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
            (
                s.cleaner_id IS NULL
                OR EXISTS (
                    SELECT 1 FROM absence a
                    WHERE a.user_id = s.cleaner_id
                      AND tstzrange(a.starts_at, a.ends_at) && tstzrange(s.starts_at, s.ends_at)
                )
            ) AS "needsCover"
        FROM shift s
        JOIN site ON site.id = s.site_id
        LEFT JOIN app_user u ON u.id = s.cleaner_id
        WHERE s.starts_at < ${to}
          AND s.ends_at > ${from}
          ${cleanerId ? sql`AND s.cleaner_id = ${cleanerId}` : sql``}
        ORDER BY s.starts_at, site.name`;
}
