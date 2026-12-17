import type { AppDatabase } from "../db/connection";
import {
  resolveAdminPrincipal,
  type AdminPrincipalResult,
  type AuthenticatedAdminUser,
} from "./organisation-authorization";

export interface AdminSessionReader {
  readonly api: {
    getSession(input: {
      readonly headers: Headers;
    }): Promise<{
      readonly user: AuthenticatedAdminUser;
    } | null>;
  };
}

/**
 * Resolves the Better Auth session and then checks the independent platform
 * administrator record. MFA is checked before any privileged operation.
 */
export async function requireAdminPrincipal(
  request: Request,
  auth: AdminSessionReader,
  database: AppDatabase,
): Promise<AdminPrincipalResult> {
  const session = await auth.api.getSession({ headers: request.headers });
  return resolveAdminPrincipal(session?.user ?? null, database);
}
