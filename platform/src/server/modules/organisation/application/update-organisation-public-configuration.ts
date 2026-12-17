import {
  isValidAggregateVersion,
  isValidOrganisationPublicConfiguration,
  type OrganisationConfigurationAggregate,
  type OrganisationConfigurationRevision,
  type OrganisationPublicConfiguration,
} from "../domain/organisation";

type EditableOrganisationConfiguration = Omit<
  OrganisationPublicConfiguration,
  "organisationId" | "updatedAt"
>;

export interface UpdateOrganisationPublicConfigurationCommand {
  readonly actorId: string;
  readonly organisationId: string;
  readonly expectedVersion: number;
  readonly configuration: EditableOrganisationConfiguration;
}

export interface OrganisationConfigurationWriteAuthorizer {
  canManageOrganisation(actorId: string): Promise<boolean>;
}

export interface OrganisationConfigurationWriteRepository {
  getAggregate(organisationId: string): Promise<unknown>;
  /** Appends an immutable configuration revision and advances only the draft pointer. */
  saveDraft(input: {
    readonly organisationId: string;
    readonly expectedVersion: number;
    readonly snapshot: OrganisationConfigurationRevision["snapshot"];
    readonly actorId: string;
    readonly createdAt: Date;
  }): Promise<
    | { readonly status: "saved"; readonly revision: OrganisationConfigurationRevision; readonly aggregate: OrganisationConfigurationAggregate }
    | { readonly status: "not_found" | "conflict" }
  >;
}

export type UpdateOrganisationPublicConfigurationResult =
  | { readonly ok: true; readonly revision: OrganisationConfigurationRevision; readonly aggregate: OrganisationConfigurationAggregate }
  | { readonly ok: false; readonly reason: "not_authorized" | "invalid_input" | "not_found" | "conflict" };

export async function updateOrganisationPublicConfiguration(
  command: UpdateOrganisationPublicConfigurationCommand,
  dependencies: {
    readonly authorizer: OrganisationConfigurationWriteAuthorizer;
    readonly repository: OrganisationConfigurationWriteRepository;
    readonly now?: () => Date;
  },
): Promise<UpdateOrganisationPublicConfigurationResult> {
  if (
    !isNonEmpty(command.actorId) ||
    !isNonEmpty(command.organisationId) ||
    !isValidAggregateVersion(command.expectedVersion)
  ) {
    return { ok: false, reason: "invalid_input" };
  }

  if (!(await dependencies.authorizer.canManageOrganisation(command.actorId))) {
    return { ok: false, reason: "not_authorized" };
  }

  const aggregateValue = await dependencies.repository.getAggregate(command.organisationId);
  if (!isValidConfigurationAggregate(aggregateValue) ||
      aggregateValue.organisationId !== command.organisationId) {
    return { ok: false, reason: "not_found" };
  }
  if (aggregateValue.version !== command.expectedVersion) {
    return { ok: false, reason: "conflict" };
  }

  const createdAt = (dependencies.now ?? (() => new Date()))();
  if (!isValidDate(createdAt)) {
    return { ok: false, reason: "invalid_input" };
  }

  const snapshot = projectEditableConfiguration(command.configuration, command.organisationId, createdAt);
  if (!snapshot) return { ok: false, reason: "invalid_input" };

  const outcome = await dependencies.repository.saveDraft({
    organisationId: command.organisationId,
    expectedVersion: command.expectedVersion,
    snapshot,
    actorId: command.actorId,
    createdAt,
  });
  if (outcome.status !== "saved") {
    return { ok: false, reason: outcome.status };
  }
  return { ok: true, revision: outcome.revision, aggregate: outcome.aggregate };
}

function isValidConfigurationAggregate(value: unknown): value is OrganisationConfigurationAggregate {
  return isRecord(value) &&
    isNonEmpty(value.organisationId) &&
    isValidAggregateVersion(value.version) &&
    isNullableId(value.draftRevisionId) &&
    isNullableId(value.publishedRevisionId) &&
    isValidDate(value.createdAt) &&
    isValidDate(value.updatedAt);
}

function projectEditableConfiguration(
  value: unknown,
  organisationId: string,
  updatedAt: Date,
): Omit<OrganisationPublicConfiguration, "updatedAt"> | null {
  if (!isRecord(value) ||
      !Array.isArray(value.homepageSections) ||
      !Array.isArray(value.navigationItems) ||
      !Array.isArray(value.footerLinks) ||
      !Array.isArray(value.officialChannels) ||
      !Array.isArray(value.brandAssets) ||
      !value.homepageSections.every(isRecord) ||
      !value.navigationItems.every(isRecord) ||
      !value.footerLinks.every(isRecord) ||
      !value.officialChannels.every(isRecord) ||
      !value.brandAssets.every(isRecord)) {
    return null;
  }

  const candidate: unknown = {
    organisationId,
    updatedAt,
    homepageSections: value.homepageSections.map((section) => ({
      key: section.key, title: section.title, visible: section.visible,
      position: section.position, contentRecordIds: section.contentRecordIds,
    })),
    navigationItems: value.navigationItems.map((item) => ({
      id: item.id, label: item.label, href: item.href,
      visible: item.visible, position: item.position,
    })),
    footerLinks: value.footerLinks.map((link) => ({
      id: link.id, group: link.group, label: link.label, href: link.href,
      visible: link.visible, position: link.position,
    })),
    officialChannels: value.officialChannels.map((channel) => ({
      id: channel.id, label: channel.label, href: channel.href,
    })),
    brandAssets: value.brandAssets.map((asset) => ({
      id: asset.id, role: asset.role, mediaAssetId: asset.mediaAssetId,
    })),
  };
  if (!isValidOrganisationPublicConfiguration(candidate)) return null;
  const { updatedAt: _updatedAt, ...snapshot } = candidate;
  return snapshot;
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
