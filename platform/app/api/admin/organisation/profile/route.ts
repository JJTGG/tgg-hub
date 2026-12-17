import {
  adminJson,
  applicationErrorResponse,
  readAdminJson,
  withOrganisationAdmin,
} from "@/src/server/auth/admin-api";
import { updateOrganisationProfile } from "@/src/server/modules/organisation/application/update-organisation-profile";
import { getOrganisationProfilePreview } from "@/src/server/modules/organisation/application/get-organisation-profile-preview";
import type { EditableOrganisationProfile } from "@/src/server/modules/organisation/application/update-organisation-profile";

export const dynamic = "force-dynamic";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET(request: Request): Promise<Response> {
  return withOrganisationAdmin(request, async ({ principal, authorizer, persistence }) => {
    const aggregate = await persistence.profileRepository.getAggregate();
    if (!isRecord(aggregate)) return adminJson({ error: "not_found" }, 404);

    let draft = null;
    if (typeof aggregate.draftRevisionId === "string") {
      const preview = await getOrganisationProfilePreview(
        { actorId: principal.actorId },
        { authorizer, repository: persistence.profileRepository },
      );
      if (!preview.ok) return applicationErrorResponse(preview.reason);
      draft = preview.revision;
    }

    const published = typeof aggregate.publishedRevisionId === "string"
      ? await persistence.profileRepository.getRevision(aggregate.publishedRevisionId)
      : null;

    return adminJson({ aggregate, draft, published });
  });
}

export async function PATCH(request: Request): Promise<Response> {
  return withOrganisationAdmin(request, async ({ principal, authorizer, persistence }) => {
    const body = await readAdminJson(request);
    if (!body.ok) return applicationErrorResponse(body.reason);
    if (!isRecord(body.value) || !isRecord(body.value.changes) ||
        typeof body.value.expectedVersion !== "number") {
      return adminJson({ error: "invalid_input" }, 400);
    }

    const result = await updateOrganisationProfile(
      {
        actorId: principal.actorId,
        expectedVersion: body.value.expectedVersion,
        changes: body.value.changes as EditableOrganisationProfile,
      },
      { authorizer, repository: persistence.profileRepository },
    );

    return result.ok ? adminJson(result) : applicationErrorResponse(result.reason);
  });
}
