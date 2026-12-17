import { env } from "cloudflare:workers";
import { connectAuthDatabase } from "@/src/server/db/connection";
import { createAdminAuth } from "@/src/server/auth/admin-auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function handleAuthRequest(request: Request): Promise<Response> {
  if (
    !env.HYPERDRIVE_AUTH?.connectionString ||
    !env.BETTER_AUTH_SECRET ||
    !env.BETTER_AUTH_URL
  ) {
    return Response.json(
      { error: "Administrator authentication is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const pathname = new URL(request.url).pathname;
  if (pathname.endsWith("/sign-up/email")) {
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const connection = await connectAuthDatabase(env.HYPERDRIVE_AUTH);
  try {
    const auth = createAdminAuth({
      database: connection.db,
      secret: env.BETTER_AUTH_SECRET,
      baseURL: env.BETTER_AUTH_URL,
    });
    const response = await auth.handler(request);
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "no-store");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } finally {
    await connection.close();
  }
}

export const GET = handleAuthRequest;
export const POST = handleAuthRequest;
export const OPTIONS = handleAuthRequest;
