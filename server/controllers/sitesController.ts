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
