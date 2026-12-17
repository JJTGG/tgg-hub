import {
  adminJson,
  applicationErrorResponse,
  readAdminJson,
  withOrganisationAdmin,
} from "@/src/server/auth/admin-api";
import { publishOrganisationPublicConfiguration } from "@/src/server/modules/organisation/application/publish-organisation-public-configuration";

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

    const profileAggregate = await persistence.profileRepository.getAggregate();
    if (!isRecord(profileAggregate) || typeof profileAggregate.organisationId !== "string") {
      return adminJson({ error: "not_found" }, 404);
    }

    const result = await publishOrganisationPublicConfiguration(
      {
        actorId: principal.actorId,
        organisationId: profileAggregate.organisationId,
        revisionId: body.value.revisionId,
        expectedVersion: body.value.expectedVersion,
      },
      { authorizer, repository: persistence.configurationRepository },
    );

    return result.ok ? adminJson(result) : applicationErrorResponse(result.reason);
  });
}
