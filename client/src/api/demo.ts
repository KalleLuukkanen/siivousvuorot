import { apiFetch } from "./client";

// Recreates all sites, shifts and absences relative to today (manager only, demo environment only)
export const resetDemoData = () => apiFetch<{ ok: true }>("/api/demo/reset", { method: "POST" });
