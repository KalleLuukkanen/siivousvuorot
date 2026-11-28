// SQL for the site table. No HTTP here: functions take plain values and return rows.
import { sql } from "../db.js";

export type Site = {
    id: number;
    name: string;
    address: string;
    instructions: string | null;
};

export async function findAllSites() {
    return sql<Site[]>`
        SELECT id, name, address, instructions
        FROM site
        ORDER BY name`;
}
