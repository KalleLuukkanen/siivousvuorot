import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { PostgresJSDialect } from "kysely-postgres-js";
import { sql } from "./db.js";

const dialect = new PostgresJSDialect({
    postgres: sql,
});

export const auth = betterAuth({
    // The address users open in the browser. Better Auth trusts requests from this origin
    // only, so no separate trustedOrigins list is needed.
    baseURL: process.env.BETTER_AUTH_URL,
    database: {
        dialect: dialect,
        type: "postgres",
    },
    emailAndPassword: {
        enabled: true,
        // Users are created by server code (seed script, managers), not by themselves,
        // so creating a user must not log anyone in.
        autoSignIn: false,
    },
    hooks: {
        // Public sign-up is closed. ctx.request exists only for HTTP calls;
        // server-side calls to auth.api.signUpEmail() have no request and are allowed.
        before: createAuthMiddleware(async (ctx) => {
            if (ctx.path.startsWith("/sign-up") && ctx.request) {
                throw new APIError("FORBIDDEN", { message: "Sign-up is disabled" });
            }
        }),
    },
    user: {
        modelName: "app_user",
        additionalFields: {
            // "manager" or "cleaner", enforced by a CHECK constraint in V2 migration.
            // input: false = clients can't set this on sign-up, so nobody can make themselves a manager.
            role: {
                type: "string",
                input: false,
                defaultValue: "cleaner",
            },
        },
    },
});
