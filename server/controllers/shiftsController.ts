// HTTP layer for shifts: validates query parameters, decides what the user may see,
// calls the repository and sends the response.
import type { Request, Response, NextFunction } from "express";
import * as shiftsRepository from "../repositories/shiftsRepository.js";
import { SHIFT_SCOPES, type ShiftScope } from "../repositories/shiftsRepository.js";
import * as usersRepository from "../repositories/usersRepository.js";
import { rankSubstitutes } from "../services/substitutes.js";

// Postgres error code for a violated exclusion constraint (here: shift_no_double_booking)
const EXCLUSION_VIOLATION = "23P01";

function parseShiftId(value: string) {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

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

const isScope = (value: unknown): value is ShiftScope => SHIFT_SCOPES.includes(value as ShiftScope);

// GET /api/shifts?from=<ISO>&to=<ISO>&scope=upcoming|past
// Manager gets every shift, cleaner only their own. Defaults: from = now, to = from + 7 days, no scope.
export async function listShifts(req: Request, res: Response, next: NextFunction) {
    const fromParam = parseDateParam(req.query.from);
    const toParam = parseDateParam(req.query.to);
    if (fromParam === null || toParam === null) {
        return res.status(400).json({ message: "from and to must be ISO 8601 dates" });
    }
    const { scope } = req.query;
    if (scope !== undefined && !isScope(scope)) {
        return res.status(400).json({ message: `scope must be one of: ${SHIFT_SCOPES.join(", ")}` });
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
        res.json(await shiftsRepository.findShifts({ from, to, cleanerId, scope }));
    } catch (err) {
        next(err);
    }
}

// POST /api/shifts/:id/complete  (cleaner only, see app.ts)
export async function completeShift(req: Request, res: Response, next: NextFunction) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid shift id" });
    }
    const user = req.user!;

    try {
        // Try the update first: the conditions are checked inside one SQL statement,
        // so two quick clicks (or two tabs) can't both succeed.
        const completed = await shiftsRepository.markShiftCompleted(id, user.id);
        if (completed) {
            return res.json(completed);
        }

        // Nothing was updated: look up why, to give a useful error
        const shift = await shiftsRepository.findShiftById(id);
        // Someone else's shift gets the same answer as a missing one, so ids of other
        // people's shifts can't be probed
        if (!shift || shift.cleanerId !== user.id) {
            return res.status(404).json({ message: "Shift not found" });
        }
        if (shift.completedAt) {
            return res.status(409).json({ message: "Shift is already completed" });
        }
        return res.status(409).json({ message: "Shift has not started yet" });
    } catch (err) {
        next(err);
    }
}

// GET /api/shifts/:id/substitutes  (manager only)
// Free cleaners for the shift, best fit first (see services/substitutes.ts)
export async function listSubstitutes(req: Request, res: Response, next: NextFunction) {
    const id = parseShiftId(req.params.id);
    if (id === null) {
        return res.status(400).json({ message: "Invalid shift id" });
    }

    try {
        // Checked separately: otherwise "no such shift" and "nobody is free" would both be an empty list
        if (!(await shiftsRepository.findShiftById(id))) {
            return res.status(404).json({ message: "Shift not found" });
        }
        const candidates = await shiftsRepository.findSubstituteCandidates(id);
        res.json(rankSubstitutes(candidates));
    } catch (err) {
        next(err);
    }
}

// POST /api/shifts/:id/assign  { cleanerId }  (manager only)
export async function assignSubstitute(req: Request, res: Response, next: NextFunction) {
    const id = parseShiftId(req.params.id);
    if (id === null) {
        return res.status(400).json({ message: "Invalid shift id" });
    }
    const { cleanerId } = req.body ?? {};
    if (typeof cleanerId !== "string" || cleanerId === "") {
        return res.status(400).json({ message: "cleanerId is required" });
    }

    try {
        // Only cleaners can be put on shifts, never a manager
        const cleaner = await usersRepository.findUserById(cleanerId);
        if (!cleaner || cleaner.role !== "cleaner") {
            return res.status(400).json({ message: "cleanerId must be a cleaner" });
        }

        const assigned = await shiftsRepository.assignCleaner(id, cleanerId);
        if (assigned) {
            return res.json({ id, cleaner: { id: cleaner.id, name: cleaner.name } });
        }

        if (!(await shiftsRepository.findShiftById(id))) {
            return res.status(404).json({ message: "Shift not found" });
        }
        // The situation changed since the list was loaded: someone else covered it, it ended,
        // or the substitute reported an absence
        return res.status(409).json({ message: "Shift no longer needs cover or the cleaner is absent" });
    } catch (err) {
        // The substitute got another overlapping shift in the meantime
        if ((err as { code?: string }).code === EXCLUSION_VIOLATION) {
            return res.status(409).json({ message: "Cleaner already has an overlapping shift" });
        }
        next(err);
    }
}
