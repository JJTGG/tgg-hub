import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { twoFactor } from "better-auth/plugins";
import type { AuthDatabase } from "../db/connection";
import { authSchema } from "../db/schema";

export interface AdminAuthConfiguration {
  readonly database: AuthDatabase;
  readonly secret: string;
  readonly baseURL: string;
}

function createAdminAuthInstance(
  configuration: AdminAuthConfiguration,
  allowBootstrapSignup: boolean,
) {
  if (configuration.secret.length < 32) {
    throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters.");
  }

  const baseURL = new URL(configuration.baseURL);
  if (baseURL.protocol !== "https:" && baseURL.hostname !== "localhost") {
    throw new Error("The administrator authentication origin must use HTTPS.");
  }

  return betterAuth({
    appName: "TGG HUB Administration",
    baseURL: baseURL.toString(),
    secret: configuration.secret,
    trustedOrigins: [baseURL.origin],
    database: drizzleAdapter(configuration.database, {
      provider: "pg",
      schema: authSchema,
      schemaName: "auth",
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: !allowBootstrapSignup,
      autoSignIn: false,
      revokeSessionsOnPasswordReset: true,
    },
    session: {
      expiresIn: 60 * 60 * 8,
      updateAge: 60 * 30,
      cookieCache: { enabled: false },
    },
    advanced: {
      useSecureCookies: true,
      database: {
        // The auth schema stores IDs as text, so generate UUID strings in the runtime.
        generateId: () => crypto.randomUUID(),
      },
    },
    plugins: [
      twoFactor({
        issuer: "TGG HUB",
        trustDeviceMaxAge: 0,
        skipVerificationOnEnable: false,
        totpOptions: {
          digits: 6,
          period: 30,
        },
        backupCodeOptions: {
          amount: 10,
          length: 10,
          storeBackupCodes: "encrypted",
        },
      }),
    ],
  });
}

/** The signup-enabled instance is only used by the token-gated one-time bootstrap route. */
export function createAdminAuth(configuration: AdminAuthConfiguration) {
  return createAdminAuthInstance(configuration, false);
}

export function createAdminBootstrapAuth(configuration: AdminAuthConfiguration) {
  return createAdminAuthInstance(configuration, true);
}
