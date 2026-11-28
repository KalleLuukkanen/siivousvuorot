import type { Request, Response, NextFunction } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../auth.js";

export const ROLES = ["manager", "cleaner"] as const;
export type Role = (typeof ROLES)[number];

export type AuthUser = {
    id: string;
    role: Role;
};

// Tell TypeScript that every Express request may carry the logged-in user.
declare global {
    namespace Express {
        interface Request {
            user?: AuthUser;
        }
    }
}

const isRole = (value: unknown): value is Role =>
    ROLES.includes(value as Role);

// Reads the session cookie and attaches req.user if the session is valid.
// Does not reject anything by itself; see requireAuth / requireRole.
export const attachUser = async (req: Request, _res: Response, next: NextFunction) => {
    try {
        const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
        if (session && isRole(session.user.role)) {
            req.user = { id: session.user.id, role: session.user.role };
        }
        next();
    } catch (err) {
        next(err);
    }
};

export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
        return res.status(401).json({ message: "Unauthorized" });
    }
    next();
};

export const requireRole = (role: Role) =>
    (req: Request, res: Response, next: NextFunction) => {
        if (!req.user) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        if (req.user.role !== role) {
            return res.status(403).json({ message: "Forbidden" });
        }
        next();
    };
