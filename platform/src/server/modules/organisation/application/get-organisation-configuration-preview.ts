import {
  isValidAggregateVersion,
  isValidOrganisationPublicConfiguration,
  type OrganisationConfigurationAggregate,
  type OrganisationConfigurationRevision,
} from "../domain/organisation";

export async function getOrganisationConfigurationPreview(
  command: { readonly actorId: string; readonly organisationId: string; readonly revisionId?: string },
  dependencies: {
    readonly authorizer: { canPreviewOrganisation(actorId: string): Promise<boolean> };
    readonly repository: {
      getAggregate(organisationId: string): Promise<unknown>;
      getRevision(revisionId: string): Promise<unknown>;
      recordPreview(input: { readonly actorId: string; readonly organisationId: string; readonly revisionId: string; readonly previewedAt: Date }): Promise<void>;
    };
    readonly now?: () => Date;
  },
) {
  if (!isNonEmpty(command.actorId) || !isNonEmpty(command.organisationId) ||
      (command.revisionId !== undefined && !isNonEmpty(command.revisionId))) {
    return { ok: false as const, reason: "invalid_input" as const };
  }
  if (!(await dependencies.authorizer.canPreviewOrganisation(command.actorId))) {
    return { ok: false as const, reason: "not_authorized" as const };
  }
  const aggregate = await dependencies.repository.getAggregate(command.organisationId);
  if (!isAggregate(aggregate) || aggregate.organisationId !== command.organisationId) {
    return { ok: false as const, reason: "not_found" as const };
  }
  const revisionId = command.revisionId ?? aggregate.draftRevisionId;
  if (!revisionId) return { ok: false as const, reason: "not_found" as const };
  const revision = await dependencies.repository.getRevision(revisionId);
  if (!isRevision(revision, command.organisationId)) return { ok: false as const, reason: "not_found" as const };
  const previewedAt = (dependencies.now ?? (() => new Date()))();
  if (!isValidDate(previewedAt)) return { ok: false as const, reason: "invalid_input" as const };
  await dependencies.repository.recordPreview({ actorId: command.actorId, organisationId: command.organisationId, revisionId, previewedAt });
  return { ok: true as const, revision };
}
function isAggregate(value: unknown): value is OrganisationConfigurationAggregate {
  return isRecord(value) && isNonEmpty(value.organisationId) && isValidAggregateVersion(value.version) &&
    isNullableId(value.draftRevisionId) && isNullableId(value.publishedRevisionId) && isValidDate(value.createdAt) && isValidDate(value.updatedAt);
}
function isRevision(value: unknown, organisationId: string): value is OrganisationConfigurationRevision {
  if (!isRecord(value) || value.organisationId !== organisationId || !isNonEmpty(value.id) ||
      !isValidAggregateVersion(value.version) || !isValidDate(value.createdAt) ||
      !isNonEmpty(value.createdByAdminId) || !isRecord(value.snapshot)) return false;
  return isValidOrganisationPublicConfiguration({ ...value.snapshot, updatedAt: value.createdAt });
}
function isNullableId(value: unknown): value is string | null { return value === null || isNonEmpty(value); }
function isNonEmpty(value: unknown): value is string { return typeof value === "string" && value.trim().length > 0; }
function isValidDate(value: unknown): value is Date { return value instanceof Date && !Number.isNaN(value.getTime()); }
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null && !Array.isArray(value); }
