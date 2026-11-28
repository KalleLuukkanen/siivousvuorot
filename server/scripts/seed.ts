// Creates fictional demo data. Safe to run many times: existing data is kept.
// Runs automatically when the server container starts (see compose.yaml),
// or manually: docker compose exec server npm run seed
// To recreate shifts relative to today:  docker compose exec server npm run seed -- --reset
import "dotenv/config";
import { sql } from "../db.js";
import { resetDemoData, seedDemoDataIfEmpty, seedUsers } from "../demo/demoData.js";

const reset = process.argv.includes("--reset");

try {
    await seedUsers();
    if (reset) {
        await resetDemoData();
    } else {
        await seedDemoDataIfEmpty();
    }
    console.log("Seed done.");
} catch (err) {
    console.error("Seed failed:", err);
    process.exitCode = 1;
} finally {
    // Close the pool, otherwise open connections keep the process running
    await sql.end();
}
