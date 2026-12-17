import {
  isValidOrganisationProfile,
  type OrganisationProfile,
} from "../domain/organisation";

export type EditableOrganisationProfile = Pick<
  OrganisationProfile,
  "name" | "slug" | "tagline" | "summary" | "description" | "aboutContent"
>;

export interface UpdateOrganisationProfileCommand {
  readonly actorId: string;
  readonly expectedUpdatedAt: Date;
  readonly changes: EditableOrganisationProfile;
}

export interface OrganisationProfileWriteAuthorizer {
  canManageOrganisation(actorId: string): Promise<boolean>;
}

export interface OrganisationProfileWriteRepository {
  getProfile(): Promise<unknown>;
  /**
   * Implementations must atomically update the current profile, append an
   * immutable profile revision, record a bounded audit event and enqueue
   * any required post-commit work. No external service call belongs here.
   */
  updateProfile(input: {
    readonly profile: OrganisationProfile;
    readonly expectedUpdatedAt: Date;
    readonly actorId: string;
  }): Promise<"updated" | "not_found" | "conflict">;
}

export type UpdateOrganisationProfileResult =
  | { readonly ok: true; readonly profile: OrganisationProfile }
  | {
      readonly ok: false;
      readonly reason: "not_authorized" | "invalid_input" | "not_found" | "conflict";
    };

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
    !isValidDate(command.expectedUpdatedAt)
  ) {
    return { ok: false, reason: "invalid_input" };
  }

  if (!(await dependencies.authorizer.canManageOrganisation(command.actorId))) {
    return { ok: false, reason: "not_authorized" };
  }

  const currentValue = await dependencies.repository.getProfile();

  if (!isValidOrganisationProfile(currentValue)) {
    return { ok: false, reason: "not_found" };
  }

  if (currentValue.updatedAt.getTime() !== command.expectedUpdatedAt.getTime()) {
    return { ok: false, reason: "conflict" };
  }

  const updatedAt = (dependencies.now ?? (() => new Date()))();

  const nextProfile: OrganisationProfile = {
    ...currentValue,
    ...command.changes,
    updatedAt,
  };

  if (!isValidOrganisationProfile(nextProfile)) {
    return { ok: false, reason: "invalid_input" };
  }

  const outcome = await dependencies.repository.updateProfile({
    profile: nextProfile,
    expectedUpdatedAt: command.expectedUpdatedAt,
    actorId: command.actorId,
  });

  if (outcome !== "updated") {
    return { ok: false, reason: outcome };
  }

  return { ok: true, profile: nextProfile };
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidDate(value: unknown): value is Date {
  return value instanceof Date && !Number.isNaN(value.getTime());
}
