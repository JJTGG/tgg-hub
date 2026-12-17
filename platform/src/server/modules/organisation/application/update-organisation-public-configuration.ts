import {
  isValidOrganisationPublicConfiguration,
  type OrganisationPublicConfiguration,
} from "../domain/organisation";

export interface UpdateOrganisationPublicConfigurationCommand {
  readonly actorId: string;
  readonly organisationId: string;
  readonly expectedUpdatedAt: Date;
  readonly configuration: Omit<
    OrganisationPublicConfiguration,
    "organisationId" | "updatedAt"
  >;
}

export interface OrganisationConfigurationWriteAuthorizer {
  canManageOrganisation(actorId: string): Promise<boolean>;
}

export interface OrganisationConfigurationWriteRepository {
  getPublicConfiguration(
    organisationId: string,
  ): Promise<unknown>;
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

  const nextConfiguration: OrganisationPublicConfiguration = {
    ...command.configuration,
    organisationId: command.organisationId,
    updatedAt: (dependencies.now ?? (() => new Date()))(),
  };

  if (!isValidOrganisationPublicConfiguration(nextConfiguration)) {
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

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidDate(value: unknown): value is Date {
  return value instanceof Date && !Number.isNaN(value.getTime());
}
