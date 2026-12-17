import {
  isValidAggregateVersion,
  isValidOrganisationProfile,
  type OrganisationProfileAggregate,
  type OrganisationProfileRevision,
} from "../domain/organisation";

export async function restoreOrganisationProfileRevision(
  command: { readonly actorId: string; readonly revisionId: string; readonly expectedVersion: number },
  dependencies: {
    readonly authorizer: { canManageOrganisation(actorId: string): Promise<boolean> };
    readonly repository: {
      getAggregate(): Promise<unknown>;
      getRevision(revisionId: string): Promise<unknown>;
      saveDraft(input: {
        readonly organisationId: string; readonly expectedVersion: number;
        readonly snapshot: OrganisationProfileRevision["snapshot"];
        readonly actorId: string; readonly createdAt: Date; readonly source: "restore";
      }): Promise<
        | { readonly status: "saved"; readonly revision: OrganisationProfileRevision; readonly aggregate: OrganisationProfileAggregate }
        | { readonly status: "not_found" | "conflict" }
      >;
    };
    readonly now?: () => Date;
  },
) {
  if (!isNonEmpty(command.actorId) || !isNonEmpty(command.revisionId) || !isValidAggregateVersion(command.expectedVersion)) {
    return { ok: false as const, reason: "invalid_input" as const };
  }
  if (!(await dependencies.authorizer.canManageOrganisation(command.actorId))) {
    return { ok: false as const, reason: "not_authorized" as const };
  }
  const aggregate = await dependencies.repository.getAggregate();
  if (!isRecord(aggregate) || !isNonEmpty(aggregate.organisationId) ||
      !isValidAggregateVersion(aggregate.version)) return { ok: false as const, reason: "not_found" as const };
  if (aggregate.version !== command.expectedVersion) return { ok: false as const, reason: "conflict" as const };

  const source = await dependencies.repository.getRevision(command.revisionId);
  if (!isProfileRevision(source, aggregate.organisationId)) return { ok: false as const, reason: "not_found" as const };
  const createdAt = (dependencies.now ?? (() => new Date()))();
  if (!isValidDate(createdAt)) return { ok: false as const, reason: "invalid_input" as const };

  const outcome = await dependencies.repository.saveDraft({
    organisationId: aggregate.organisationId,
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
function isProfileRevision(value: unknown, organisationId: string): value is OrganisationProfileRevision {
  if (!isRecord(value) || value.organisationId !== organisationId || !isNonEmpty(value.id) ||
      !isValidAggregateVersion(value.version) || !isValidDate(value.createdAt) ||
      !isNonEmpty(value.createdByAdminId) || !isRecord(value.snapshot)) return false;
  return isValidOrganisationProfile({ ...value.snapshot, id: organisationId, createdAt: value.createdAt, updatedAt: value.createdAt });
}
function isNonEmpty(value: unknown): value is string { return typeof value === "string" && value.trim().length > 0; }
function isValidDate(value: unknown): value is Date { return value instanceof Date && !Number.isNaN(value.getTime()); }
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null && !Array.isArray(value); }
