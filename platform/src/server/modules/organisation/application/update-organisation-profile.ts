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
    !isValidDate(command.expectedUpdatedAt) ||
    !isValidEditableProfileChanges(command.changes)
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
  if (!isValidDate(updatedAt)) {
    return { ok: false, reason: "invalid_input" };
  }

  // Explicit field assignment prevents mass assignment of immutable identity
  // fields or unexpected properties supplied by an untrusted request.
  const nextProfile: OrganisationProfile = {
    id: currentValue.id,
    name: command.changes.name,
    slug: command.changes.slug,
    tagline: command.changes.tagline,
    summary: command.changes.summary,
    description: command.changes.description,
    aboutContent: command.changes.aboutContent,
    createdAt: currentValue.createdAt,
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

function isValidEditableProfileChanges(
  value: unknown,
): value is EditableOrganisationProfile {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmpty(value.name) &&
    isNonEmpty(value.slug) &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug) &&
    isNonEmpty(value.tagline) &&
    isNonEmpty(value.summary) &&
    isNonEmpty(value.description) &&
    isNonEmpty(value.aboutContent)
  );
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
