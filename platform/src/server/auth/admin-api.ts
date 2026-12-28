import { env } from "cloudflare:workers";
import { connectAppDatabase, connectAuthDatabase, type AppDatabase } from "../db/connection";
import { createAdminAuth } from "./admin-auth";
import { requireAdminPrincipal } from "./require-admin";
import { createOrganisationAuthorizer } from "./organisation-authorization";
import { createOrganisationPersistence } from "../modules/organisation/infrastructure/organisation-persistence";

type AuthenticatedPrincipal = Extract<
  Awaited<ReturnType<typeof requireAdminPrincipal>>,
  { readonly ok: true }
>;

export interface OrganisationAdminContext {
  readonly principal: AuthenticatedPrincipal;
  readonly database: AppDatabase;
  readonly authorizer: ReturnType<typeof createOrganisationAuthorizer>;
  readonly persistence: ReturnType<typeof createOrganisationPersistence>;
}

export function adminJson(
  payload: unknown,
  status = 200,
): Response {
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store, private",
      "Vary": "Cookie",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function readAdminJson(
  request: Request,
): Promise<{ readonly ok: true; readonly value: unknown } | { readonly ok: false; readonly reason: string }> {
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return { ok: false, reason: "content_type_required" };
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declaredLength) && declaredLength > 65_536) {
    return { ok: false, reason: "body_too_large" };
  }

  const reader = request.body?.getReader();
  if (!reader) {
    return { ok: false, reason: "invalid_json" };
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      totalBytes += value.byteLength;
      if (totalBytes > 65_536) {
        await reader.cancel();
        return { ok: false, reason: "body_too_large" };
      }

      chunks.push(value);
    }
  } catch {
    return { ok: false, reason: "invalid_json" };
  }

  const bodyBytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bodyBytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const body = new TextDecoder("utf-8", { fatal: true }).decode(bodyBytes);
    return { ok: true, value: JSON.parse(body) as unknown };
  } catch {
    return { ok: false, reason: "invalid_json" };
  }
}

export function applicationErrorResponse(reason: string): Response {
  const status = reason === "not_authorized" ? 403
    : reason === "not_found" ? 404
      : reason === "conflict" ? 409
        : 400;
  return adminJson({ error: reason }, status);
}

/**
 * Establishes a request-scoped, MFA-verified administrator context.
 * All mutating routes require an exact same-origin Origin header; authz
 * remains server-side and is repeated by the domain use cases.
 */
export async function withOrganisationAdmin(
  request: Request,
  operation: (context: OrganisationAdminContext) => Promise<Response>,
): Promise<Response> {
  const configuration = {
    app: env.HYPERDRIVE_APP?.connectionString,
    auth: env.HYPERDRIVE_AUTH?.connectionString,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
  };

  if (!configuration.app || !configuration.auth ||
      !configuration.secret || !configuration.baseURL) {
    return adminJson({ error: "administrator_service_unavailable" }, 503);
  }

  if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method.toUpperCase())) {
    let expectedOrigin: string;
    try {
      expectedOrigin = new URL(configuration.baseURL).origin;
    } catch {
      return adminJson({ error: "administrator_service_unavailable" }, 503);
    }
    if (request.headers.get("origin") !== expectedOrigin) {
      return adminJson({ error: "origin_not_allowed" }, 403);
    }
  }

  let authConnection: Awaited<ReturnType<typeof connectAuthDatabase>> | undefined;
  let appConnection: Awaited<ReturnType<typeof connectAppDatabase>> | undefined;

  try {
    authConnection = await connectAuthDatabase({ connectionString: configuration.auth });
    appConnection = await connectAppDatabase({ connectionString: configuration.app });

    const auth = createAdminAuth({
      database: authConnection.db,
      secret: configuration.secret,
      baseURL: configuration.baseURL,
    });
    const principal = await requireAdminPrincipal(request, auth, appConnection.db);

    if (!principal.ok) {
      const status = principal.reason === "unauthenticated" ? 401 : 403;
      return adminJson({ error: principal.reason }, status);
    }

    return await operation({
      principal,
      database: appConnection.db,
      authorizer: createOrganisationAuthorizer(appConnection.db),
      persistence: createOrganisationPersistence(appConnection.db),
    });
  } catch {
    return adminJson({ error: "administrator_request_failed" }, 500);
  } finally {
    await Promise.all([
      authConnection?.close() ?? Promise.resolve(),
      appConnection?.close() ?? Promise.resolve(),
    ]);
  }
}
