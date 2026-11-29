import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  // No baseURL: defaults to /api/auth on the page's own address (see api/client.ts)
  // Mirrors the server's user.additionalFields so session.user.role is typed
  plugins: [
    inferAdditionalFields({
      user: {
        role: { type: "string", input: false },
      },
    }),
  ],
});
