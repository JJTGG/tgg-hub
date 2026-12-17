import {
  isValidAggregateVersion,
  isValidOrganisationPublicConfiguration,
  type OrganisationConfigurationAggregate,
  type OrganisationConfigurationRevision,
} from "../domain/organisation";

export interface PublishOrganisationConfigurationCommand {
  readonly actorId: string;
  readonly organisationId: string;
  readonly revisionId: string;
  readonly expectedVersion: number;
}
export interface OrganisationConfigurationPublishAuthorizer {
  canPublishOrganisation(actorId: string): Promise<boolean>;
}
export interface OrganisationConfigurationPublishRepository {
  getAggregate(organisationId: string): Promise<unknown>;
  getRevision(revisionId: string): Promise<unknown>;
  publishRevision(input: {
    readonly organisationId: string;
    readonly revisionId: string;
    readonly expectedVersion: number;
    readonly actorId: string;
  }): Promise<"published" | "not_found" | "conflict">;
}
export type PublishOrganisationConfigurationResult =
  | { readonly ok: true; readonly revision: OrganisationConfigurationRevision }
  | { readonly ok: false; readonly reason: "not_authorized" | "invalid_input" | "not_found" | "conflict" };

export async function publishOrganisationPublicConfiguration(
  command: PublishOrganisationConfigurationCommand,
  dependencies: { readonly authorizer: OrganisationConfigurationPublishAuthorizer; readonly repository: OrganisationConfigurationPublishRepository },
): Promise<PublishOrganisationConfigurationResult> {
  if (!isNonEmpty(command.actorId) || !isNonEmpty(command.organisationId) ||
      !isNonEmpty(command.revisionId) || !isValidAggregateVersion(command.expectedVersion)) {
    return { ok: false, reason: "invalid_input" };
  }
  if (!(await dependencies.authorizer.canPublishOrganisation(command.actorId))) return { ok: false, reason: "not_authorized" };

  const aggregate = await dependencies.repository.getAggregate(command.organisationId);
  if (!isAggregate(aggregate) || aggregate.organisationId !== command.organisationId) return { ok: false, reason: "not_found" };
  if (aggregate.version !== command.expectedVersion) return { ok: false, reason: "conflict" };

  const revision = await dependencies.repository.getRevision(command.revisionId);
  if (!isConfigurationRevision(revision, command.organisationId)) return { ok: false, reason: "not_found" };

  const outcome = await dependencies.repository.publishRevision({
    organisationId: command.organisationId,
    revisionId: revision.id,
    expectedVersion: command.expectedVersion,
    actorId: command.actorId,
  });
  return outcome === "published"
    ? { ok: true, revision }
    : { ok: false, reason: outcome };
}

function isConfigurationRevision(value: unknown, organisationId: string): value is OrganisationConfigurationRevision {
  if (!isRecord(value) || value.organisationId !== organisationId ||
      !isNonEmpty(value.id) || !isValidAggregateVersion(value.version) ||
      !isValidDate(value.createdAt) || !isNonEmpty(value.createdByAdminId) ||
      !isRecord(value.snapshot)) return false;
  return isValidOrganisationPublicConfiguration({ ...value.snapshot, updatedAt: value.createdAt });
}
function isAggregate(value: unknown): value is OrganisationConfigurationAggregate {
  return isRecord(value) && isNonEmpty(value.organisationId) &&
    isValidAggregateVersion(value.version) && isNullableId(value.draftRevisionId) &&
    isNullableId(value.publishedRevisionId) &&
    isValidDate(value.createdAt) && isValidDate(value.updatedAt);
}
function isNullableId(value: unknown): value is string | null { return value === null || isNonEmpty(value); }
function isNonEmpty(value: unknown): value is string { return typeof value === "string" && value.trim().length > 0; }
function isValidDate(value: unknown): value is Date { return value instanceof Date && !Number.isNaN(value.getTime()); }
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null && !Array.isArray(value); }
