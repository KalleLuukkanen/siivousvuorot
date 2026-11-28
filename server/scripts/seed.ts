// Creates fictional demo data. Safe to run many times: existing rows are skipped.
// Run inside the server container: docker compose exec server npm run seed
import "dotenv/config";
import { auth } from "../auth.js";
import { sql } from "../db.js";
import type { Role } from "../middleware/auth.js";

// Shared password for every demo account, handed to reviewers with the demo link
const DEMO_PASSWORD = "demo1234";

// Fictional people. The .example domain is reserved (RFC 2606) and can never be a real address.
const DEMO_USERS: { name: string; email: string; role: Role }[] = [
    { name: "Maija Mäkinen", email: "maija.makinen@siivousyritys.example", role: "manager" },
    { name: "Sami Siivonen", email: "sami.siivonen@siivousyritys.example", role: "cleaner" },
    { name: "Aino Laine", email: "aino.laine@siivousyritys.example", role: "cleaner" },
    { name: "Jussi Koskinen", email: "jussi.koskinen@siivousyritys.example", role: "cleaner" },
    { name: "Liisa Niemi", email: "liisa.niemi@siivousyritys.example", role: "cleaner" },
    { name: "Pekka Heikkinen", email: "pekka.heikkinen@siivousyritys.example", role: "cleaner" },
];

async function seedUsers() {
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

try {
    await seedUsers();
    console.log("Seed done.");
} catch (err) {
    console.error("Seed failed:", err);
    process.exitCode = 1;
} finally {
    // Close the pool, otherwise open connections keep the process running
    await sql.end();
}
