// HTTP layer for the manager's employee list
import type { Request, Response, NextFunction } from "express";
import * as usersRepository from "../repositories/usersRepository.js";

// GET /api/employees  (manager only)
export async function listEmployees(_req: Request, res: Response, next: NextFunction) {
    try {
        res.json(await usersRepository.findCleanersWithAbsences());
    } catch (err) {
        next(err);
    }
}
