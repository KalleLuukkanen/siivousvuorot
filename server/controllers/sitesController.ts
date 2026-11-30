// HTTP layer for sites: reads the request, calls the repository, sends the response.
import type { Request, Response, NextFunction } from "express";
import * as sitesRepository from "../repositories/sitesRepository.js";

export async function listSites(_req: Request, res: Response, next: NextFunction) {
    try {
        res.json(await sitesRepository.findAllSites());
    } catch (err) {
        // Express 4 doesn't catch errors from async handlers by itself
        next(err);
    }
}

// Same limits as the columns in V3__sites_shifts_absences.sql, plus a sanity limit for the free text
const MAX_NAME = 200;
const MAX_ADDRESS = 300;
const MAX_INSTRUCTIONS = 2000;

type ValidationResult = { fields: sitesRepository.SiteFields } | { error: string };

// Trims the values; an empty or missing instructions text is stored as NULL
function validateSiteFields(body: unknown): ValidationResult {
    const { name, address, instructions = null } = (body ?? {}) as Record<string, unknown>;

    if (typeof name !== "string" || name.trim() === "" || name.trim().length > MAX_NAME) {
        return { error: `name is required (max ${MAX_NAME} characters)` };
    }
    if (typeof address !== "string" || address.trim() === "" || address.trim().length > MAX_ADDRESS) {
        return { error: `address is required (max ${MAX_ADDRESS} characters)` };
    }
    if (instructions !== null && (typeof instructions !== "string" || instructions.trim().length > MAX_INSTRUCTIONS)) {
        return { error: `instructions must be text (max ${MAX_INSTRUCTIONS} characters) or null` };
    }

    return {
        fields: {
            name: name.trim(),
            address: address.trim(),
            instructions: instructions?.trim() || null,
        },
    };
}

// POST /api/sites  { name, address, instructions }  (manager only)
// Same fields and checks as editing. Answers 201 Created with the saved site, so the client gets its id.
export async function createSite(req: Request, res: Response, next: NextFunction) {
    const result = validateSiteFields(req.body);
    if ("error" in result) {
        return res.status(400).json({ message: result.error });
    }

    try {
        res.status(201).json(await sitesRepository.createSite(result.fields));
    } catch (err) {
        next(err);
    }
}

// PUT /api/sites/:id  { name, address, instructions }  (manager only)
// PUT because the edit form always sends every editable field
export async function updateSite(req: Request, res: Response, next: NextFunction) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid site id" });
    }
    const result = validateSiteFields(req.body);
    if ("error" in result) {
        return res.status(400).json({ message: result.error });
    }

    try {
        const site = await sitesRepository.updateSite(id, result.fields);
        if (!site) {
            return res.status(404).json({ message: "Site not found" });
        }
        res.json(site);
    } catch (err) {
        next(err);
    }
}
