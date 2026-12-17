import {
  adminJson,
  applicationErrorResponse,
  readAdminJson,
  withOrganisationAdmin,
} from "@/src/server/auth/admin-api";
import { updateOrganisationPublicConfiguration } from "@/src/server/modules/organisation/application/update-organisation-public-configuration";
import { getOrganisationConfigurationPreview } from "@/src/server/modules/organisation/application/get-organisation-configuration-preview";
import type { OrganisationPublicConfiguration } from "@/src/server/modules/organisation/domain/organisation";

export const dynamic = "force-dynamic";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function getOrganisationId(persistence: Parameters<typeof withOrganisationAdmin>[1] extends (context: infer T) => unknown ? T extends { persistence: infer P } ? P : never : never): Promise<string | null> {
  const aggregate = await persistence.profileRepository.getAggregate();
  return isRecord(aggregate) && typeof aggregate.organisationId === "string"
    ? aggregate.organisationId
    : null;
}

export async function GET(request: Request): Promise<Response> {
  return withOrganisationAdmin(request, async ({ principal, authorizer, persistence }) => {
    const organisationId = await getOrganisationId(persistence);
    if (!organisationId) return adminJson({ error: "not_found" }, 404);
    const aggregate = await persistence.configurationRepository.getAggregate(organisationId);
    if (!isRecord(aggregate)) return adminJson({ error: "not_found" }, 404);

    let draft = null;
    if (typeof aggregate.draftRevisionId === "string") {
      const preview = await getOrganisationConfigurationPreview(
        { actorId: principal.actorId, organisationId },
        { authorizer, repository: persistence.configurationRepository },
      );
      if (!preview.ok) return applicationErrorResponse(preview.reason);
      draft = preview.revision;
    }

    const published = typeof aggregate.publishedRevisionId === "string"
      ? await persistence.configurationRepository.getRevision(aggregate.publishedRevisionId)
      : null;

    return adminJson({ aggregate, draft, published });
  });
}

export async function PATCH(request: Request): Promise<Response> {
  return withOrganisationAdmin(request, async ({ principal, authorizer, persistence }) => {
    const body = await readAdminJson(request);
    if (!body.ok) return applicationErrorResponse(body.reason);
    if (!isRecord(body.value) || !isRecord(body.value.configuration) ||
        typeof body.value.expectedVersion !== "number") {
      return adminJson({ error: "invalid_input" }, 400);
    }

    const organisationId = await getOrganisationId(persistence);
    if (!organisationId) return adminJson({ error: "not_found" }, 404);

    const result = await updateOrganisationPublicConfiguration(
      {
        actorId: principal.actorId,
        organisationId,
        expectedVersion: body.value.expectedVersion,
        configuration: body.value.configuration as Omit<OrganisationPublicConfiguration, "organisationId" | "updatedAt">,
      },
      { authorizer, repository: persistence.configurationRepository },
    );

    return result.ok ? adminJson(result) : applicationErrorResponse(result.reason);
  });
}
