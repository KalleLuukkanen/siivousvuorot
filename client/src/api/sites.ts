import { apiFetch } from "./client";

export type Site = {
  id: number;
  name: string;
  address: string;
  instructions: string | null;
};

export const getSites = () => apiFetch<Site[]>("/api/sites");
