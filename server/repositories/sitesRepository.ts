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

export type SiteFields = Omit<Site, "id">;

export async function createSite({ name, address, instructions }: SiteFields) {
    const [site] = await sql<Site[]>`
        INSERT INTO site (name, address, instructions)
        VALUES (${name}, ${address}, ${instructions})
        RETURNING id, name, address, instructions`;
    return site;
}

// Replaces the editable fields. Returns undefined if there is no such site.
export async function updateSite(id: number, { name, address, instructions }: SiteFields) {
    const [site] = await sql<Site[]>`
        UPDATE site
        SET name = ${name}, address = ${address}, instructions = ${instructions}
        WHERE id = ${id}
        RETURNING id, name, address, instructions`;
    return site;
}
