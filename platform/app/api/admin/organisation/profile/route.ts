import {
  adminJson,
  applicationErrorResponse,
  readAdminJson,
  withOrganisationAdmin,
} from "@/src/server/auth/admin-api";
import { updateOrganisationProfile } from "@/src/server/modules/organisation/application/update-organisation-profile";
import type { EditableOrganisationProfile } from "@/src/server/modules/organisation/application/update-organisation-profile";

export const dynamic = "force-dynamic";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET(request: Request): Promise<Response> {
  return withOrganisationAdmin(request, async ({ principal, authorizer, persistence }) => {
    if (!(await authorizer.canPreviewOrganisation(principal.actorId))) {
      return adminJson({ error: "not_authorized" }, 403);
    }

    const aggregate = await persistence.profileRepository.getAggregate();
    if (!isRecord(aggregate)) return adminJson({ error: "not_found" }, 404);

    const [draft, published] = await Promise.all([
      typeof aggregate.draftRevisionId === "string"
        ? persistence.profileRepository.getRevision(aggregate.draftRevisionId)
        : null,
      typeof aggregate.publishedRevisionId === "string"
        ? persistence.profileRepository.getRevision(aggregate.publishedRevisionId)
        : null,
    ]);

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
