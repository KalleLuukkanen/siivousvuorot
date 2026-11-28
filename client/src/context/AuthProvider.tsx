import { useMemo, type ReactNode } from "react";
import { authClient } from "../utils/auth";
import { AuthContext, ROLES, type AuthContextValue, type Role } from "./AuthContext";

const isRole = (value: unknown): value is Role => ROLES.includes(value as Role);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending } = authClient.useSession();

  const value = useMemo<AuthContextValue>(() => {
    const sessionUser = session?.user;
    const user =
      sessionUser && isRole(sessionUser.role)
        ? {
            id: sessionUser.id,
            name: sessionUser.name,
            email: sessionUser.email,
            role: sessionUser.role,
          }
        : null;

    return {
      user,
      isPending,
      signOut: async () => {
        await authClient.signOut();
      },
    };
  }, [session, isPending]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
