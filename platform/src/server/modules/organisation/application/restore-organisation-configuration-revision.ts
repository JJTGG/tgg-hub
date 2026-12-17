import {
  isValidAggregateVersion,
  isValidOrganisationPublicConfiguration,
  type OrganisationConfigurationAggregate,
  type OrganisationConfigurationRevision,
} from "../domain/organisation";

export async function restoreOrganisationConfigurationRevision(
  command: { readonly actorId: string; readonly organisationId: string; readonly revisionId: string; readonly expectedVersion: number },
  dependencies: {
    readonly authorizer: { canManageOrganisation(actorId: string): Promise<boolean> };
    readonly repository: {
      getAggregate(organisationId: string): Promise<unknown>;
      getRevision(revisionId: string): Promise<unknown>;
      saveDraft(input: {
        readonly organisationId: string; readonly expectedVersion: number;
        readonly snapshot: OrganisationConfigurationRevision["snapshot"];
        readonly actorId: string; readonly createdAt: Date; readonly source: "restore";
      }): Promise<
        | { readonly status: "saved"; readonly revision: OrganisationConfigurationRevision; readonly aggregate: OrganisationConfigurationAggregate }
        | { readonly status: "not_found" | "conflict" }
      >;
    };
    readonly now?: () => Date;
  },
) {
  if (!isNonEmpty(command.actorId) || !isNonEmpty(command.organisationId) ||
      !isNonEmpty(command.revisionId) || !isValidAggregateVersion(command.expectedVersion)) {
    return { ok: false as const, reason: "invalid_input" as const };
  }
  if (!(await dependencies.authorizer.canManageOrganisation(command.actorId))) {
    return { ok: false as const, reason: "not_authorized" as const };
  }
  const aggregate = await dependencies.repository.getAggregate(command.organisationId);
  if (!isRecord(aggregate) || aggregate.organisationId !== command.organisationId ||
      !isValidAggregateVersion(aggregate.version)) return { ok: false as const, reason: "not_found" as const };
  if (aggregate.version !== command.expectedVersion) return { ok: false as const, reason: "conflict" as const };

  const source = await dependencies.repository.getRevision(command.revisionId);
  if (!isConfigurationRevision(source, command.organisationId)) return { ok: false as const, reason: "not_found" as const };
  const createdAt = (dependencies.now ?? (() => new Date()))();
  if (!isValidDate(createdAt)) return { ok: false as const, reason: "invalid_input" as const };

  const outcome = await dependencies.repository.saveDraft({
    organisationId: command.organisationId,
    expectedVersion: command.expectedVersion,
    snapshot: { ...source.snapshot },
    actorId: command.actorId,
    createdAt,
    source: "restore",
  });
  return outcome.status === "saved"
    ? { ok: true as const, revision: outcome.revision, aggregate: outcome.aggregate }
    : { ok: false as const, reason: outcome.status };
}
function isConfigurationRevision(value: unknown, organisationId: string): value is OrganisationConfigurationRevision {
  if (!isRecord(value) || value.organisationId !== organisationId || !isNonEmpty(value.id) ||
      !isValidAggregateVersion(value.version) || !isValidDate(value.createdAt) ||
      !isNonEmpty(value.createdByAdminId) || !isRecord(value.snapshot)) return false;
  return isValidOrganisationPublicConfiguration({ ...value.snapshot, updatedAt: value.createdAt });
}
function isNonEmpty(value: unknown): value is string { return typeof value === "string" && value.trim().length > 0; }
function isValidDate(value: unknown): value is Date { return value instanceof Date && !Number.isNaN(value.getTime()); }
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null && !Array.isArray(value); }
