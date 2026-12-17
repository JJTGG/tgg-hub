import {
  isValidOrganisationPublicConfiguration,
  type OrganisationPublicConfiguration,
} from "../domain/organisation";

type EditableOrganisationConfiguration = Omit<
  OrganisationPublicConfiguration,
  "organisationId" | "updatedAt"
>;

export interface UpdateOrganisationPublicConfigurationCommand {
  readonly actorId: string;
  readonly organisationId: string;
  readonly expectedUpdatedAt: Date;
  readonly configuration: EditableOrganisationConfiguration;
}

export interface OrganisationConfigurationWriteAuthorizer {
  canManageOrganisation(actorId: string): Promise<boolean>;
}

export interface OrganisationConfigurationWriteRepository {
  getPublicConfiguration(organisationId: string): Promise<unknown>;
  /**
   * Implementations must atomically replace the configuration, append the
   * corresponding audit event and enqueue any required post-commit work.
   */
  updatePublicConfiguration(input: {
    readonly configuration: OrganisationPublicConfiguration;
    readonly expectedUpdatedAt: Date;
    readonly actorId: string;
  }): Promise<"updated" | "not_found" | "conflict">;
}

export type UpdateOrganisationPublicConfigurationResult =
  | {
      readonly ok: true;
      readonly configuration: OrganisationPublicConfiguration;
    }
  | {
      readonly ok: false;
      readonly reason: "not_authorized" | "invalid_input" | "not_found" | "conflict";
    };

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
    !isValidDate(command.expectedUpdatedAt)
  ) {
    return { ok: false, reason: "invalid_input" };
  }

  if (!(await dependencies.authorizer.canManageOrganisation(command.actorId))) {
    return { ok: false, reason: "not_authorized" };
  }

  const currentValue = await dependencies.repository.getPublicConfiguration(
    command.organisationId,
  );

  if (
    !isValidOrganisationPublicConfiguration(currentValue) ||
    currentValue.organisationId !== command.organisationId
  ) {
    return { ok: false, reason: "not_found" };
  }

  if (currentValue.updatedAt.getTime() !== command.expectedUpdatedAt.getTime()) {
    return { ok: false, reason: "conflict" };
  }

  const updatedAt = (dependencies.now ?? (() => new Date()))();
  if (!isValidDate(updatedAt)) {
    return { ok: false, reason: "invalid_input" };
  }

  const nextConfiguration = projectEditableConfiguration(
    command.configuration,
    command.organisationId,
    updatedAt,
  );

  if (!nextConfiguration) {
    return { ok: false, reason: "invalid_input" };
  }

  const outcome = await dependencies.repository.updatePublicConfiguration({
    configuration: nextConfiguration,
    expectedUpdatedAt: command.expectedUpdatedAt,
    actorId: command.actorId,
  });

  if (outcome !== "updated") {
    return { ok: false, reason: outcome };
  }

  return { ok: true, configuration: nextConfiguration };
}

/**
 * Rebuilds the write model from approved fields only. This drops unknown
 * properties instead of allowing request payloads to persist extra data.
 */
function projectEditableConfiguration(
  value: unknown,
  organisationId: string,
  updatedAt: Date,
): OrganisationPublicConfiguration | null {
  if (
    !isRecord(value) ||
    !Array.isArray(value.homepageSections) ||
    !Array.isArray(value.navigationItems) ||
    !Array.isArray(value.footerLinks) ||
    !Array.isArray(value.officialChannels) ||
    !Array.isArray(value.brandAssets) ||
    !value.homepageSections.every(isRecord) ||
    !value.navigationItems.every(isRecord) ||
    !value.footerLinks.every(isRecord) ||
    !value.officialChannels.every(isRecord) ||
    !value.brandAssets.every(isRecord)
  ) {
    return null;
  }

  const candidate: unknown = {
    organisationId,
    updatedAt,
    homepageSections: value.homepageSections.map((section) => ({
      key: section.key,
      title: section.title,
      visible: section.visible,
      position: section.position,
      contentRecordIds: section.contentRecordIds,
    })),
    navigationItems: value.navigationItems.map((item) => ({
      id: item.id,
      label: item.label,
      href: item.href,
      visible: item.visible,
      position: item.position,
    })),
    footerLinks: value.footerLinks.map((link) => ({
      id: link.id,
      group: link.group,
      label: link.label,
      href: link.href,
      visible: link.visible,
      position: link.position,
    })),
    officialChannels: value.officialChannels.map((channel) => ({
      id: channel.id,
      label: channel.label,
      href: channel.href,
    })),
    brandAssets: value.brandAssets.map((asset) => ({
      id: asset.id,
      role: asset.role,
      mediaAssetId: asset.mediaAssetId,
    })),
  };

  return isValidOrganisationPublicConfiguration(candidate) ? candidate : null;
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
