import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: import.meta.env.VITE_API_URL,
  // Mirrors the server's user.additionalFields so session.user.role is typed
  plugins: [
    inferAdditionalFields({
      user: {
        role: { type: "string", input: false },
      },
    }),
  ],
});
