import express from "express";
import cors from "cors";
import morgan from "morgan";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./auth.js";
import { attachUser, requireAuth, requireRole } from "./middleware/auth.js";

const app = express();

app.use(cors({
    origin: "http://localhost:5173",
    credentials: true,
}));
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

// Temporary route to verify role checks; replace with real manager routes
app.get("/api/manager-only", requireRole("manager"), (_req, res) => {
    res.json({ message: "Hello, manager" });
});

export default app;
