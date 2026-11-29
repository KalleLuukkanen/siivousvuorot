import postgres from "postgres";

// One shared connection pool for the whole server.
// Production (hosted database): one DATABASE_URL, which also turns on SSL with "?sslmode=require".
// Local Docker: no URL, and postgres() reads PGHOST, PGUSER, PGPASSWORD, PGDATABASE, PGPORT instead.
export const sql = process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL) : postgres();
