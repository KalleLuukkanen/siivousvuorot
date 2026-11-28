// HTTP layer for the manager's employee list
import type { Request, Response, NextFunction } from "express";
import { auth } from "../auth.js";
import * as usersRepository from "../repositories/usersRepository.js";
import type { Employee } from "../repositories/usersRepository.js";

// GET /api/employees  (manager only)
export async function listEmployees(_req: Request, res: Response, next: NextFunction) {
    try {
        res.json(await usersRepository.findCleanersWithAbsences());
    } catch (err) {
        next(err);
    }
}

const MAX_TEXT = 255; // app_user.name and email are VARCHAR(255)
// Better Auth's own defaults; checked here too so the manager gets a clear message
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;
// Deliberately simple: "something@something.something". Real validation = an email that arrives.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Postgres error code for a unique violation (here: app_user_email_unique)
const UNIQUE_VIOLATION = "23505";

// POST /api/employees  { name, email, password }  (manager only)
// Creates a cleaner. Public sign-up is blocked (auth.ts), so this is the only way to add users.
export async function createEmployee(req: Request, res: Response, next: NextFunction) {
    const { name, email, password } = (req.body ?? {}) as Record<string, unknown>;

    if (typeof name !== "string" || name.trim() === "" || name.trim().length > MAX_TEXT) {
        return res.status(400).json({ message: `name is required (max ${MAX_TEXT} characters)` });
    }
    if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim()) || email.trim().length > MAX_TEXT) {
        return res.status(400).json({ message: "email must be a valid email address" });
    }
    if (typeof password !== "string" || password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
        return res.status(400).json({ message: `password must be ${MIN_PASSWORD}–${MAX_PASSWORD} characters` });
    }
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    try {
        // With autoSignIn: false Better Auth answers a taken email with a generic success,
        // so check it here to give the manager a real answer
        if (await usersRepository.emailExists(cleanEmail)) {
            return res.status(409).json({ message: "Email is already in use" });
        }

        // Server-side call (no HTTP request), so the sign-up block in auth.ts doesn't apply.
        // Hashes the password and creates the account row; role gets its default "cleaner".
        const { user } = await auth.api.signUpEmail({
            body: { name: cleanName, email: cleanEmail, password },
        });

        const employee: Employee = { id: user.id, name: user.name, email: user.email, upcomingShiftCount: 0, absences: [] };
        res.status(201).json(employee);
    } catch (err) {
        // Two requests with the same email at the same moment: the unique index stops the second one
        if ((err as { code?: string }).code === UNIQUE_VIOLATION) {
            return res.status(409).json({ message: "Email is already in use" });
        }
        next(err);
    }
}
