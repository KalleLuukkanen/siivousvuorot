import { apiFetch } from "./client";

export type Site = {
  id: number;
  name: string;
  address: string;
  instructions: string | null;
};

export const getSites = () => apiFetch<Site[]>("/api/sites");

export type SiteFields = Omit<Site, "id">;

// Creates a site; returns it with its new id (trimmed by the server)
export const createSite = (fields: SiteFields) =>
  apiFetch<Site>("/api/sites", { method: "POST", body: JSON.stringify(fields) });

// Replaces the site's editable fields; returns the saved site (trimmed by the server)
export const updateSite = (id: number, fields: SiteFields) =>
  apiFetch<Site>(`/api/sites/${id}`, { method: "PUT", body: JSON.stringify(fields) });
