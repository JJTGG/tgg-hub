import { env } from "cloudflare:workers";
import { createAdminAuth } from "@/src/server/auth/admin-auth";
import { requireAdminPrincipal } from "@/src/server/auth/require-admin";
import {
  connectAppDatabase,
  connectAuthDatabase,
} from "@/src/server/db/connection";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request): Promise<Response> {
  if (
    !env.HYPERDRIVE_APP?.connectionString ||
    !env.HYPERDRIVE_AUTH?.connectionString ||
    !env.BETTER_AUTH_SECRET ||
    !env.BETTER_AUTH_URL
  ) {
    return Response.json(
      { error: "Administrator authentication is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const authConnection = await connectAuthDatabase(env.HYPERDRIVE_AUTH);
  let appConnection: Awaited<ReturnType<typeof connectAppDatabase>> | undefined;
  try {
    appConnection = await connectAppDatabase(env.HYPERDRIVE_APP);
    const auth = createAdminAuth({
      database: authConnection.db,
      secret: env.BETTER_AUTH_SECRET,
      baseURL: env.BETTER_AUTH_URL,
    });
    const principal = await requireAdminPrincipal(request, auth, appConnection.db);

    if (!principal.ok) {
      const status = principal.reason === "unauthenticated" ? 401 : 403;
      return Response.json(
        { error: principal.reason },
        { status, headers: { "Cache-Control": "no-store" } },
      );
    }

    return Response.json(
      {
        actorId: principal.actorId,
        displayName: principal.displayName,
        grants: principal.grants,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } finally {
    await Promise.all([
      authConnection.close(),
      appConnection?.close() ?? Promise.resolve(),
    ]);
  }
}
