import {
  isValidAggregateVersion,
  isValidOrganisationProfile,
  type OrganisationProfile,
  type OrganisationProfileAggregate,
  type OrganisationProfileRevision,
} from "../domain/organisation";

export type EditableOrganisationProfile = Pick<
  OrganisationProfile,
  "name" | "slug" | "tagline" | "summary" | "description" | "aboutContent"
>;

export interface UpdateOrganisationProfileCommand {
  readonly actorId: string;
  readonly expectedVersion: number;
  readonly changes: EditableOrganisationProfile;
}

export interface OrganisationProfileWriteAuthorizer {
  canManageOrganisation(actorId: string): Promise<boolean>;
}

export interface OrganisationProfileWriteRepository {
  getAggregate(): Promise<unknown>;
  /**
   * Atomically appends an immutable profile revision, advances only the
   * draft pointer, increments the aggregate version and writes a bounded
   * audit event. It must never advance the published pointer or invalidate
   * public caches during a draft save.
   */
  saveDraft(input: {
    readonly organisationId: string;
    readonly expectedVersion: number;
    readonly snapshot: EditableOrganisationProfile;
    readonly actorId: string;
    readonly createdAt: Date;
  }): Promise<
    | { readonly status: "saved"; readonly revision: OrganisationProfileRevision; readonly aggregate: OrganisationProfileAggregate }
    | { readonly status: "not_found" | "conflict" }
  >;
}

export type UpdateOrganisationProfileResult =
  | { readonly ok: true; readonly revision: OrganisationProfileRevision; readonly aggregate: OrganisationProfileAggregate }
  | { readonly ok: false; readonly reason: "not_authorized" | "invalid_input" | "not_found" | "conflict" };

export async function updateOrganisationProfile(
  command: UpdateOrganisationProfileCommand,
  dependencies: {
    readonly authorizer: OrganisationProfileWriteAuthorizer;
    readonly repository: OrganisationProfileWriteRepository;
    readonly now?: () => Date;
  },
): Promise<UpdateOrganisationProfileResult> {
  if (
    !isNonEmpty(command.actorId) ||
    !isValidAggregateVersion(command.expectedVersion) ||
    !isValidEditableProfileChanges(command.changes)
  ) {
    return { ok: false, reason: "invalid_input" };
  }

  if (!(await dependencies.authorizer.canManageOrganisation(command.actorId))) {
    return { ok: false, reason: "not_authorized" };
  }

  const aggregateValue = await dependencies.repository.getAggregate();
  if (!isValidProfileAggregate(aggregateValue)) {
    return { ok: false, reason: "not_found" };
  }
  if (aggregateValue.version !== command.expectedVersion) {
    return { ok: false, reason: "conflict" };
  }

  const createdAt = (dependencies.now ?? (() => new Date()))();
  if (!isValidDate(createdAt)) {
    return { ok: false, reason: "invalid_input" };
  }

  const outcome = await dependencies.repository.saveDraft({
    organisationId: aggregateValue.organisationId,
    expectedVersion: command.expectedVersion,
    snapshot: projectEditableProfile(command.changes),
    actorId: command.actorId,
    createdAt,
  });

  if (outcome.status !== "saved") {
    return { ok: false, reason: outcome.status };
  }
  return { ok: true, revision: outcome.revision, aggregate: outcome.aggregate };
}

function isValidProfileAggregate(value: unknown): value is OrganisationProfileAggregate {
  return isRecord(value) &&
    isNonEmpty(value.organisationId) &&
    isValidAggregateVersion(value.version) &&
    isNullableId(value.draftRevisionId) &&
    isNullableId(value.publishedRevisionId) &&
    isValidDate(value.createdAt) &&
    isValidDate(value.updatedAt);
}

function projectEditableProfile(value: EditableOrganisationProfile): EditableOrganisationProfile {
  return {
    name: value.name,
    slug: value.slug,
    tagline: value.tagline,
    summary: value.summary,
    description: value.description,
    aboutContent: value.aboutContent,
  };
}

function isValidEditableProfileChanges(value: unknown): value is EditableOrganisationProfile {
  if (!isRecord(value)) return false;
  return isNonEmpty(value.name) &&
    isValidSlug(value.slug) &&
    isNonEmpty(value.tagline) &&
    isNonEmpty(value.summary) &&
    isNonEmpty(value.description) &&
    isNonEmpty(value.aboutContent);
}

function isValidSlug(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}
function isNullableId(value: unknown): value is string | null {
  return value === null || isNonEmpty(value);
}
function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
function isValidDate(value: unknown): value is Date {
  return value instanceof Date && !Number.isNaN(value.getTime());
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
