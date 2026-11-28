import { apiFetch } from "./client";
import type { Absence } from "./absences";

export type Employee = {
  id: string;
  name: string;
  email: string;
  // Not yet completed shifts starting within the next 7 days
  upcomingShiftCount: number;
  // Current and upcoming absences, earliest first
  absences: Absence[];
};

// Every cleaner, alphabetically (manager only)
export const getEmployees = () => apiFetch<Employee[]>("/api/employees");

export type NewEmployee = { name: string; email: string; password: string };

// Creates a cleaner who can log in right away with this email and password
export const createEmployee = (employee: NewEmployee) =>
  apiFetch<Employee>("/api/employees", { method: "POST", body: JSON.stringify(employee) });
