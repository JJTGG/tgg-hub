import {
  adminJson,
  applicationErrorResponse,
  readAdminJson,
  withOrganisationAdmin,
} from "@/src/server/auth/admin-api";
import { publishOrganisationProfile } from "@/src/server/modules/organisation/application/publish-organisation-profile";

export const dynamic = "force-dynamic";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request): Promise<Response> {
  return withOrganisationAdmin(request, async ({ principal, authorizer, persistence }) => {
    const body = await readAdminJson(request);
    if (!body.ok) return applicationErrorResponse(body.reason);
    if (!isRecord(body.value) || typeof body.value.expectedVersion !== "number" ||
        typeof body.value.revisionId !== "string") {
      return adminJson({ error: "invalid_input" }, 400);
    }

    const result = await publishOrganisationProfile(
      {
        actorId: principal.actorId,
        expectedVersion: body.value.expectedVersion,
        revisionId: body.value.revisionId,
      },
      { authorizer, repository: persistence.profileRepository },
    );

    return result.ok ? adminJson(result) : applicationErrorResponse(result.reason);
  });
}
