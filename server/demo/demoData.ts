// Fictional demo data: users, sites, shifts and one absence.
// Shift dates are relative to "today", so the demo always shows the current week.
import { auth } from "../auth.js";
import { sql } from "../db.js";
import type { Role } from "../middleware/auth.js";
import { TIME_ZONE } from "../config.js";

// Shared password for every demo account, handed to reviewers with the demo link
export const DEMO_PASSWORD = "demo1234";

// Fictional people. The .example domain is reserved (RFC 2606) and can never be a real address.
const DEMO_USERS: { name: string; email: string; role: Role }[] = [
    { name: "Maija Mäkinen", email: "maija.makinen@siivousyritys.example", role: "manager" },
    { name: "Sami Siivonen", email: "sami.siivonen@siivousyritys.example", role: "cleaner" },
    { name: "Aino Laine", email: "aino.laine@siivousyritys.example", role: "cleaner" },
    { name: "Jussi Koskinen", email: "jussi.koskinen@siivousyritys.example", role: "cleaner" },
    { name: "Liisa Niemi", email: "liisa.niemi@siivousyritys.example", role: "cleaner" },
    { name: "Pekka Heikkinen", email: "pekka.heikkinen@siivousyritys.example", role: "cleaner" },
];

const WEEKDAYS = [1, 2, 3, 4, 5]; // ISO weekday numbers: 1 = Monday ... 7 = Sunday
const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];

// Fictional sites, each with a recurring schedule and a regular cleaner.
// Regular cleaners are chosen so that nobody has overlapping shifts.
const DEMO_SITES = [
    {
        name: "Kauppakeskus Itäkulma",
        address: "Esimerkkikatu 10, Helsinki",
        instructions: "Huoltokäytävän ovi B. Avain vartijalta, kulkukortti palautetaan vuoron jälkeen.",
        schedule: { days: EVERY_DAY, start: "06:00", end: "10:00", cleaner: "sami.siivonen@siivousyritys.example" },
    },
    {
        name: "Toimisto Kuusikko, 3. krs",
        address: "Mallitie 4, Espoo",
        instructions: "Siivous vasta kun toimisto on tyhjä. Neuvotteluhuoneiden roskat lajitellaan.",
        schedule: { days: WEEKDAYS, start: "17:00", end: "20:00", cleaner: "aino.laine@siivousyritys.example" },
    },
    {
        name: "Päiväkoti Satakieli",
        address: "Leikkikuja 2, Vantaa",
        instructions: "Vain hajusteettomat aineet. Lelut desinfioidaan perjantaisin.",
        schedule: { days: WEEKDAYS, start: "17:30", end: "19:30", cleaner: "jussi.koskinen@siivousyritys.example" },
    },
    {
        name: "Hammaslääkäriasema Hymy",
        address: "Testikatu 7, Helsinki",
        instructions: "Hoitohuoneet ensin, valmis ennen klo 9 vastaanoton avausta.",
        schedule: { days: WEEKDAYS, start: "07:00", end: "09:00", cleaner: "liisa.niemi@siivousyritys.example" },
    },
    {
        name: "As Oy Koivurinne, porraskäytävät",
        address: "Koivupolku 15, Helsinki",
        instructions: "Porraskäytävät A–C ja pesutupa. Kulku huoltoyhtiön avaimella.",
        schedule: { days: [2, 5], start: "09:00", end: "12:00", cleaner: "pekka.heikkinen@siivousyritys.example" },
    },
];

// Shifts are generated from yesterday to 6 days ahead; yesterday's are already completed
const FIRST_DAY = -1;
const LAST_DAY = 6;

export async function seedUsers() {
    for (const user of DEMO_USERS) {
        const [existing] = await sql`SELECT id FROM app_user WHERE email = ${user.email}`;
        if (existing) {
            console.log(`skip    ${user.email} (already exists)`);
            continue;
        }

        // Goes through Better Auth so the password is hashed and the account row is created
        const { user: created } = await auth.api.signUpEmail({
            body: { name: user.name, email: user.email, password: DEMO_PASSWORD },
        });

        // role has input: false, so it can't be passed to sign-up; set it directly instead
        await sql`UPDATE app_user SET role = ${user.role} WHERE id = ${created.id}`;
        console.log(`created ${user.email} (${user.role})`);
    }
}

// Deletes all sites, shifts and absences and recreates them relative to today.
// Also removes users added through the app, so a public demo doesn't collect reviewers' accounts.
// Runs in one transaction: if anything fails, the old data stays untouched.
export async function resetDemoData() {
    const demoEmails = DEMO_USERS.map((user) => user.email);
    await sql.begin(async (tx) => {
        await tx`DELETE FROM absence`;
        await tx`DELETE FROM shift`;
        await tx`DELETE FROM site`;

        // session and account have no ON DELETE CASCADE (Better Auth's schema), so delete them first
        // tx(demoEmails) expands the array into a list: ('maija...', 'sami...', ...)
        await tx`DELETE FROM session WHERE "userId" IN (SELECT id FROM app_user WHERE email NOT IN ${tx(demoEmails)})`;
        await tx`DELETE FROM account WHERE "userId" IN (SELECT id FROM app_user WHERE email NOT IN ${tx(demoEmails)})`;
        await tx`DELETE FROM app_user WHERE email NOT IN ${tx(demoEmails)}`;

        for (const site of DEMO_SITES) {
            const [{ id: siteId }] = await tx`
                INSERT INTO site (name, address, instructions)
                VALUES (${site.name}, ${site.address}, ${site.instructions})
                RETURNING id`;

            const { days, start, end, cleaner } = site.schedule;
            // One shift per matching day. "local date + local time AT TIME ZONE" turns a
            // Finnish wall-clock time into an exact moment, so DST changes are handled by Postgres.
            await tx`
                INSERT INTO shift (site_id, cleaner_id, starts_at, ends_at, completed_at)
                SELECT
                    ${siteId},
                    (SELECT id FROM app_user WHERE email = ${cleaner}),
                    (day + ${start}::time) AT TIME ZONE ${TIME_ZONE},
                    (day + ${end}::time) AT TIME ZONE ${TIME_ZONE},
                    CASE WHEN day < today THEN (day + ${end}::time) AT TIME ZONE ${TIME_ZONE} END
                FROM (SELECT (now() AT TIME ZONE ${TIME_ZONE})::date AS today) t,
                     generate_series(today + ${FIRST_DAY}::int, today + ${LAST_DAY}::int, interval '1 day') AS g(day_ts),
                     LATERAL (SELECT day_ts::date AS day) d
                WHERE extract(isodow FROM day) = ANY(${days}::int[])`;
        }

        // Exception 1: an extra shift (window washing) that nobody has been assigned to yet
        await tx`
            INSERT INTO shift (site_id, cleaner_id, starts_at, ends_at)
            SELECT id, NULL,
                ((now() AT TIME ZONE ${TIME_ZONE})::date + 2 + time '12:00') AT TIME ZONE ${TIME_ZONE},
                ((now() AT TIME ZONE ${TIME_ZONE})::date + 2 + time '15:00') AT TIME ZONE ${TIME_ZONE}
            FROM site WHERE name = 'Kauppakeskus Itäkulma'`;

        // Exception 2: Jussi is sick from tomorrow, return date unknown (ends_at NULL)
        await tx`
            INSERT INTO absence (user_id, starts_at, ends_at, reason)
            SELECT id, ((now() AT TIME ZONE ${TIME_ZONE})::date + 1)::timestamp AT TIME ZONE ${TIME_ZONE}, NULL, 'sick'
            FROM app_user WHERE email = 'jussi.koskinen@siivousyritys.example'`;
    });
    console.log("Demo sites, shifts and absences created.");
}

// Used on container start: creates the demo data only once, so restarts don't wipe changes
export async function seedDemoDataIfEmpty() {
    const [{ count }] = await sql`SELECT count(*)::int AS count FROM site`;
    if (count > 0) {
        console.log("skip    demo sites/shifts (already exist)");
        return;
    }
    await resetDemoData();
}

// Used on container start in a demo environment (DEMO_MODE=true). A reviewer may open the demo
// weeks later, when every shift is in the past. If no shift starts within the next 48 hours, the
// data is stale (or missing) and is recreated relative to today. Fresh data is kept, so a reviewer's
// changes survive Render's free-tier sleep and restart.
export async function refreshDemoDataIfStale() {
    const [{ upcoming }] = await sql`
        SELECT count(*)::int AS upcoming FROM shift
        WHERE starts_at BETWEEN now() AND now() + interval '48 hours'`;
    if (upcoming > 0) {
        console.log("skip    demo sites/shifts (upcoming shifts exist)");
        return;
    }
    console.log("Demo data is stale or missing, recreating it.");
    await resetDemoData();
}
