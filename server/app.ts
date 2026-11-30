import express, { type Request, type Response, type NextFunction } from "express";
import morgan from "morgan";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./auth.js";
import { attachUser, requireAuth, requireRole } from "./middleware/auth.js";
import * as sitesController from "./controllers/sitesController.js";
import * as shiftsController from "./controllers/shiftsController.js";
import * as absencesController from "./controllers/absencesController.js";
import * as demoController from "./controllers/demoController.js";
import * as employeesController from "./controllers/employeesController.js";

const app = express();

// No CORS: the browser reaches the API through the client's address (Vite proxy / host rewrite),
// so every request is same-origin
app.use(morgan("dev"));

// Auth route must come before express.json() — Better Auth reads the raw body itself
app.all("/api/auth/*", toNodeHandler(auth));

app.use(express.json());

app.use(attachUser);

// Everything under /api below this line requires a logged-in user
app.use("/api", requireAuth);

app.get("/api/me", (req, res) => {
    res.json(req.user);
});

app.get("/api/sites", requireRole("manager"), sitesController.listSites);
app.post("/api/sites", requireRole("manager"), sitesController.createSite);
app.put("/api/sites/:id", requireRole("manager"), sitesController.updateSite);

app.get("/api/employees", requireRole("manager"), employeesController.listEmployees);
app.post("/api/employees", requireRole("manager"), employeesController.createEmployee);

// Both roles: the controller limits cleaners to their own shifts
app.get("/api/shifts", shiftsController.listShifts);
app.post("/api/shifts", requireRole("manager"), shiftsController.createShifts);
app.put("/api/shifts/:id", requireRole("manager"), shiftsController.updateShift);
app.post("/api/shifts/:id/complete", requireRole("cleaner"), shiftsController.completeShift);
app.get("/api/shifts/:id/substitutes", requireRole("manager"), shiftsController.listSubstitutes);
app.post("/api/shifts/:id/assign", requireRole("manager"), shiftsController.assignSubstitute);

// A cleaner's own absences; the user always comes from the session, never from the request
app.get("/api/absences/mine", requireRole("cleaner"), absencesController.listMyAbsences);
app.post("/api/absences", requireRole("cleaner"), absencesController.createAbsence);
app.post("/api/absences/:id/end", requireRole("cleaner"), absencesController.endAbsence);

// Wipes and recreates all sites, shifts and absences, so it is only registered in a demo environment.
// Without DEMO_MODE=true the route doesn't exist at all (404).
if (process.env.DEMO_MODE === "true") {
    app.post("/api/demo/reset", requireRole("manager"), demoController.resetDemo);
}

// Errors passed with next(err) end up here. Log the details, but don't leak them to the client.
// Express recognises an error handler by its four parameters, so _next must stay.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
});

export default app;
