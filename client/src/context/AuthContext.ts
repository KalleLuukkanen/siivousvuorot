import { createContext, useContext } from "react";

export const ROLES = ["manager", "cleaner"] as const;
export type Role = (typeof ROLES)[number];

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

export type AuthContextValue = {
  /** null when not logged in */
  user: User | null;
  /** true while the session is being fetched on first load */
  isPending: boolean;
  signOut: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export const useAuth = (): AuthContextValue => {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return value;
};
