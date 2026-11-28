// HTTP layer for absences: validates the body, calls the repository, sends the response.
// All routes are for the logged-in cleaner's own absences (see app.ts).
import type { Request, Response, NextFunction } from "express";
import * as absencesRepository from "../repositories/absencesRepository.js";
import { ABSENCE_REASONS, type AbsenceReason } from "../repositories/absencesRepository.js";
import { TIME_ZONE } from "../config.js";

// en-CA formats as YYYY-MM-DD, so dates compare correctly as plain strings
const todayInFinland = () => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());

// A real calendar date in YYYY-MM-DD form (rejects e.g. 2026-02-30)
function isDateString(value: unknown): value is string {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const isReason = (value: unknown): value is AbsenceReason =>
    ABSENCE_REASONS.includes(value as AbsenceReason);

// Postgres error code for a violated exclusion constraint (here: absence_no_overlap)
const EXCLUSION_VIOLATION = "23P01";

// GET /api/absences/mine
export async function listMyAbsences(req: Request, res: Response, next: NextFunction) {
    try {
        res.json(await absencesRepository.findCurrentAbsences(req.user!.id));
    } catch (err) {
        next(err);
    }
}

// POST /api/absences  { startDate: "YYYY-MM-DD", endDate?: "YYYY-MM-DD" | null, reason: "sick" | "other" }
export async function createAbsence(req: Request, res: Response, next: NextFunction) {
    const { startDate, endDate = null, reason } = req.body ?? {};

    if (!isDateString(startDate)) {
        return res.status(400).json({ message: "startDate must be a date (YYYY-MM-DD)" });
    }
    if (endDate !== null && !isDateString(endDate)) {
        return res.status(400).json({ message: "endDate must be a date (YYYY-MM-DD) or null" });
    }
    if (!isReason(reason)) {
        return res.status(400).json({ message: `reason must be one of: ${ABSENCE_REASONS.join(", ")}` });
    }
    // Past absences don't help planning, and would change history
    if (startDate < todayInFinland()) {
        return res.status(400).json({ message: "startDate can't be in the past" });
    }
    if (endDate !== null && endDate < startDate) {
        return res.status(400).json({ message: "endDate can't be before startDate" });
    }

    try {
        const absence = await absencesRepository.createAbsence({ userId: req.user!.id, startDate, endDate, reason });
        res.status(201).json(absence);
    } catch (err) {
        // The database is the final judge of overlaps, so two parallel requests can't both get through
        if ((err as { code?: string }).code === EXCLUSION_VIOLATION) {
            return res.status(409).json({ message: "Overlaps an existing absence" });
        }
        next(err);
    }
}

// POST /api/absences/:id/end  ("Palasin töihin", or cancel if not started yet)
export async function endAbsence(req: Request, res: Response, next: NextFunction) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid absence id" });
    }

    try {
        const ended = await absencesRepository.endAbsence(id, req.user!.id);
        if (!ended) {
            // Missing, someone else's or already over: same answer, like with shifts
            return res.status(404).json({ message: "Absence not found" });
        }
        res.json(ended);
    } catch (err) {
        next(err);
    }
}
