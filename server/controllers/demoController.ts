// Demo maintenance. The route exists only when DEMO_MODE=true (see app.ts).
import type { Request, Response, NextFunction } from "express";
import { resetDemoData } from "../demo/demoData.js";

// POST /api/demo/reset  (manager only)
// Recreates sites, shifts and absences relative to today. Users and passwords are kept.
export async function resetDemo(_req: Request, res: Response, next: NextFunction) {
    try {
        await resetDemoData();
        res.json({ ok: true });
    } catch (err) {
        next(err);
    }
}
