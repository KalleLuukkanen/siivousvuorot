import postgres from "postgres";

// One shared connection pool for the whole server.
// With no arguments postgres() reads PGHOST, PGUSER, PGPASSWORD, PGDATABASE, PGPORT from the environment.
export const sql = postgres();
