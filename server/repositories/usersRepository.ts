// SQL for app_user. Better Auth owns the table; here we only read it.
import { sql } from "../db.js";
import type { Role } from "../middleware/auth.js";

export async function findUserById(id: string) {
    const [user] = await sql<{ id: string; name: string; role: Role }[]>`
        SELECT id, name, role FROM app_user WHERE id = ${id}`;
    return user;
}
