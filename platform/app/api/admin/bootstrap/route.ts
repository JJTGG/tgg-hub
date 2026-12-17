import { env } from "cloudflare:workers";
import { eq, sql } from "drizzle-orm";
import { connectAuthDatabase, connectBootstrapDatabase } from "@/src/server/db/connection";
import { createAdminBootstrapAuth } from "@/src/server/auth/admin-auth";
import { authUser } from "@/src/server/db/schema";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16_384;

function json(payload: unknown, status = 200): Response {
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
      "Vary": "Origin",
    },
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function timingSafeTokenMatch(supplied: string, expected: string): boolean {
  const encoder = new TextEncoder();
  const left = encoder.encode(supplied);
  const right = encoder.encode(expected);
  if (left.length !== right.length) return false;

  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left[index] ^ right[index];
  }
  return difference === 0;
}

async function readBoundedJson(request: Request): Promise<unknown | null> {
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return null;
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return null;
  }

  const reader = request.body?.getReader();
  if (!reader) return null;

  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
  } catch {
    return null;
  }
}

export async function POST(request: Request): Promise<Response> {
  const bootstrapToken = env.ADMIN_BOOTSTRAP_TOKEN;
  const authConnectionString = env.HYPERDRIVE_AUTH?.connectionString;
  const bootstrapConnectionString = env.HYPERDRIVE_BOOTSTRAP?.connectionString;
  const secret = env.BETTER_AUTH_SECRET;
  const baseURL = env.BETTER_AUTH_URL;

  if (!bootstrapToken || bootstrapToken.length < 32 ||
      !authConnectionString || !bootstrapConnectionString ||
      !secret || !baseURL) {
    return json({ error: "bootstrap_not_configured" }, 503);
  }

  let expectedOrigin: string;
  try {
    expectedOrigin = new URL(baseURL).origin;
  } catch {
    return json({ error: "bootstrap_not_configured" }, 503);
  }

  if (request.headers.get("origin") !== expectedOrigin) {
    return json({ error: "origin_not_allowed" }, 403);
  }

  const authorization = request.headers.get("authorization") ?? "";
  const suppliedToken = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";
  if (!timingSafeTokenMatch(suppliedToken, bootstrapToken)) {
    return json({ error: "bootstrap_not_authorized" }, 403);
  }

  const body = await readBoundedJson(request);
  if (!isRecord(body) ||
      typeof body.email !== "string" ||
      typeof body.password !== "string" ||
      typeof body.displayName !== "string") {
    return json({ error: "invalid_input" }, 400);
  }

  const email = body.email.trim().toLowerCase();
  const password = body.password;
  const displayName = body.displayName.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      password.length < 12 || password.length > 128 ||
      displayName.length === 0 || displayName.length > 120) {
    return json({ error: "invalid_input" }, 400);
  }

  let authConnection: Awaited<ReturnType<typeof connectAuthDatabase>> | undefined;
  let bootstrapConnection: Awaited<ReturnType<typeof connectBootstrapDatabase>> | undefined;
  let createdUserId: string | null = null;

  try {
    authConnection = await connectAuthDatabase({ connectionString: authConnectionString });
    bootstrapConnection = await connectBootstrapDatabase({ connectionString: bootstrapConnectionString });

    const auth = createAdminBootstrapAuth({
      database: authConnection.db,
      secret,
      baseURL,
    });

    const created = await auth.api.signUpEmail({
      body: { email, password, name: displayName },
    });
    createdUserId = created.user.id;

    const result = await bootstrapConnection.db.execute(sql`
      SELECT app.bootstrap_first_owner(${createdUserId}, ${displayName}) AS "adminProfileId"
    `);
    const rows = (result as { readonly rows?: readonly { adminProfileId?: string }[] }).rows ?? [];
    const adminProfileId = rows[0]?.adminProfileId;
    if (typeof adminProfileId !== "string") {
      throw new Error("Bootstrap did not return an administrator identity.");
    }

    return json({ created: true, next: "/admin/login" }, 201);
  } catch {
    if (createdUserId && authConnection) {
      try {
        await authConnection.db.delete(authUser).where(eq(authUser.id, createdUserId));
      } catch {
        // The identity remains non-administrative if cleanup cannot complete.
      }
    }
    return json({ error: "bootstrap_failed_or_already_used" }, 409);
  } finally {
    await Promise.all([
      authConnection?.close() ?? Promise.resolve(),
      bootstrapConnection?.close() ?? Promise.resolve(),
    ]);
  }
}
