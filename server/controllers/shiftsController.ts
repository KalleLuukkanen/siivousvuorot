// HTTP layer for shifts: validates query parameters, decides what the user may see,
// calls the repository and sends the response.
import type { Request, Response, NextFunction } from "express";
import * as shiftsRepository from "../repositories/shiftsRepository.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_DAYS = 7;
// Upper limit so one request can't fetch the whole history
const MAX_DAYS = 62;

// Parses an optional ISO date/time query parameter. Returns undefined if missing, null if invalid.
function parseDateParam(value: unknown): Date | undefined | null {
    if (value === undefined) return undefined;
    if (typeof value !== "string") return null; // e.g. ?from=a&from=b gives an array
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

// GET /api/shifts?from=<ISO>&to=<ISO>
// Manager gets every shift, cleaner only their own. Defaults: from = now, to = from + 7 days.
export async function listShifts(req: Request, res: Response, next: NextFunction) {
    const fromParam = parseDateParam(req.query.from);
    const toParam = parseDateParam(req.query.to);
    if (fromParam === null || toParam === null) {
        return res.status(400).json({ message: "from and to must be ISO 8601 dates" });
    }

    const from = fromParam ?? new Date();
    const to = toParam ?? new Date(from.getTime() + DEFAULT_DAYS * DAY_MS);
    if (to <= from) {
        return res.status(400).json({ message: "to must be after from" });
    }
    if (to.getTime() - from.getTime() > MAX_DAYS * DAY_MS) {
        return res.status(400).json({ message: `Period can be at most ${MAX_DAYS} days` });
    }

    // requireAuth runs before this, so req.user is always set here.
    // The filter comes from the session, never from the request: a cleaner can't ask for others' shifts.
    const user = req.user!;
    const cleanerId = user.role === "cleaner" ? user.id : undefined;

    try {
        res.json(await shiftsRepository.findShifts({ from, to, cleanerId }));
    } catch (err) {
        next(err);
    }
}
