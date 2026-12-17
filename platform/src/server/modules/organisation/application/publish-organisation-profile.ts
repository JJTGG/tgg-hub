import {
  isValidAggregateVersion,
  isValidOrganisationProfile,
  type OrganisationProfileAggregate,
  type OrganisationProfileRevision,
} from "../domain/organisation";

export interface PublishOrganisationProfileCommand {
  readonly actorId: string;
  readonly revisionId: string;
  readonly expectedVersion: number;
}
export interface OrganisationProfilePublishAuthorizer {
  canPublishOrganisation(actorId: string): Promise<boolean>;
}
export interface OrganisationProfilePublishRepository {
  getAggregate(): Promise<unknown>;
  getRevision(revisionId: string): Promise<unknown>;
  publishRevision(input: {
    readonly organisationId: string;
    readonly revisionId: string;
    readonly expectedVersion: number;
    readonly actorId: string;
  }): Promise<"published" | "not_found" | "conflict">;
}
export type PublishOrganisationProfileResult =
  | { readonly ok: true; readonly revision: OrganisationProfileRevision }
  | { readonly ok: false; readonly reason: "not_authorized" | "invalid_input" | "not_found" | "conflict" };

export async function publishOrganisationProfile(
  command: PublishOrganisationProfileCommand,
  dependencies: { readonly authorizer: OrganisationProfilePublishAuthorizer; readonly repository: OrganisationProfilePublishRepository },
): Promise<PublishOrganisationProfileResult> {
  if (!isNonEmpty(command.actorId) || !isNonEmpty(command.revisionId) || !isValidAggregateVersion(command.expectedVersion)) {
    return { ok: false, reason: "invalid_input" };
  }
  if (!(await dependencies.authorizer.canPublishOrganisation(command.actorId))) return { ok: false, reason: "not_authorized" };

  const aggregate = await dependencies.repository.getAggregate();
  if (!isAggregate(aggregate)) return { ok: false, reason: "not_found" };
  if (aggregate.version !== command.expectedVersion) return { ok: false, reason: "conflict" };

  const revision = await dependencies.repository.getRevision(command.revisionId);
  if (!isProfileRevision(revision, aggregate.organisationId)) return { ok: false, reason: "not_found" };

  const outcome = await dependencies.repository.publishRevision({
    organisationId: aggregate.organisationId,
    revisionId: revision.id,
    expectedVersion: command.expectedVersion,
    actorId: command.actorId,
  });
  return outcome === "published"
    ? { ok: true, revision }
    : { ok: false, reason: outcome };
}

function isProfileRevision(value: unknown, organisationId: string): value is OrganisationProfileRevision {
  if (!isRecord(value) || value.organisationId !== organisationId ||
      !isNonEmpty(value.id) || !isValidAggregateVersion(value.version) ||
      !isValidDate(value.createdAt) || !isNonEmpty(value.createdByAdminId) ||
      !isRecord(value.snapshot)) return false;
  return isValidOrganisationProfile({
    ...value.snapshot, id: organisationId, createdAt: value.createdAt, updatedAt: value.createdAt,
  });
}
function isAggregate(value: unknown): value is OrganisationProfileAggregate {
  return isRecord(value) && isNonEmpty(value.organisationId) &&
    isValidAggregateVersion(value.version) && isNullableId(value.draftRevisionId) &&
    isNullableId(value.publishedRevisionId) &&
    isValidDate(value.createdAt) && isValidDate(value.updatedAt);
}
function isNullableId(value: unknown): value is string | null { return value === null || isNonEmpty(value); }
function isNonEmpty(value: unknown): value is string { return typeof value === "string" && value.trim().length > 0; }
function isValidDate(value: unknown): value is Date { return value instanceof Date && !Number.isNaN(value.getTime()); }
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null && !Array.isArray(value); }
