import { env } from "cloudflare:workers";
import { and, eq, isNull } from "drizzle-orm";
import { connectAppDatabase, connectAuthDatabase } from "@/src/server/db/connection";
import { createAdminAuth } from "@/src/server/auth/admin-auth";
import { adminProfiles, adminRoleAssignments } from "@/src/server/db/schema";

export const dynamic = "force-dynamic";

function json(payload: unknown, status = 200): Response {
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store, private",
      "Vary": "Cookie",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(request: Request): Promise<Response> {
  if (!env.HYPERDRIVE_AUTH?.connectionString ||
      !env.HYPERDRIVE_APP?.connectionString ||
      !env.BETTER_AUTH_SECRET || !env.BETTER_AUTH_URL) {
    return json({ error: "administrator_service_unavailable" }, 503);
  }

  let authConnection: Awaited<ReturnType<typeof connectAuthDatabase>> | undefined;
  let appConnection: Awaited<ReturnType<typeof connectAppDatabase>> | undefined;

  try {
    authConnection = await connectAuthDatabase(env.HYPERDRIVE_AUTH);
    appConnection = await connectAppDatabase(env.HYPERDRIVE_APP);

    const auth = createAdminAuth({
      database: authConnection.db,
      secret: env.BETTER_AUTH_SECRET,
      baseURL: env.BETTER_AUTH_URL,
    });
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return json({ error: "unauthenticated" }, 401);

    if (session.user.twoFactorEnabled === true) {
      return json({ error: "mfa_already_enabled" }, 409);
    }

    const [profile] = await appConnection.db
      .select({ id: adminProfiles.id })
      .from(adminProfiles)
      .innerJoin(
        adminRoleAssignments,
        eq(adminRoleAssignments.adminProfileId, adminProfiles.id),
      )
      .where(and(
        eq(adminProfiles.authUserId, session.user.id),
        eq(adminProfiles.status, "active"),
        isNull(adminRoleAssignments.revokedAt),
      ))
      .limit(1);

    if (!profile) return json({ error: "admin_access_denied" }, 403);

    return json({ enrollmentRequired: true });
  } catch {
    return json({ error: "mfa_enrollment_check_failed" }, 500);
  } finally {
    await Promise.all([
      authConnection?.close() ?? Promise.resolve(),
      appConnection?.close() ?? Promise.resolve(),
    ]);
  }
}
