import { and, eq, inArray, isNull } from "drizzle-orm";
import type { AppDatabase } from "../db/connection";
import { adminProfiles, adminRoleAssignments } from "../db/schema";

export type OrganisationPermission = "manage" | "publish" | "preview";
export type AdminRole = "owner" | "administrator" | "editor";

export interface AdminRoleGrant {
  readonly moduleKey: string;
  readonly role: string;
}

export function hasOrganisationPermission(
  grants: readonly AdminRoleGrant[],
  permission: OrganisationPermission,
): boolean {
  const relevant = grants.filter((grant) =>
    grant.moduleKey === "platform" || grant.moduleKey === "organisation",
  );

  if (permission === "preview") {
    return relevant.some((grant) =>
      grant.role === "owner" || grant.role === "administrator" || grant.role === "editor",
    );
  }

  if (permission === "manage") {
    return relevant.some((grant) =>
      grant.role === "owner" || grant.role === "administrator" || grant.role === "editor",
    );
  }

  return relevant.some((grant) =>
    grant.role === "owner" || grant.role === "administrator",
  );
}

export function createOrganisationAuthorizer(database: AppDatabase) {
  async function getActiveGrants(actorId: string): Promise<AdminRoleGrant[]> {
    const rows = await database
      .select({
        moduleKey: adminRoleAssignments.moduleKey,
        role: adminRoleAssignments.role,
      })
      .from(adminRoleAssignments)
      .innerJoin(
        adminProfiles,
        eq(adminProfiles.id, adminRoleAssignments.adminProfileId),
      )
      .where(and(
        eq(adminProfiles.id, actorId),
        eq(adminProfiles.status, "active"),
        isNull(adminRoleAssignments.revokedAt),
        inArray(adminRoleAssignments.moduleKey, ["platform", "organisation"]),
      ));

    return rows;
  }

  return {
    canManageOrganisation: async (actorId: string) =>
      hasOrganisationPermission(await getActiveGrants(actorId), "manage"),
    canPublishOrganisation: async (actorId: string) =>
      hasOrganisationPermission(await getActiveGrants(actorId), "publish"),
    canPreviewOrganisation: async (actorId: string) =>
      hasOrganisationPermission(await getActiveGrants(actorId), "preview"),
  };
}

export interface AuthenticatedAdminUser {
  readonly id: string;
  readonly twoFactorEnabled?: boolean | null;
}

export type AdminPrincipalResult =
  | {
      readonly ok: true;
      readonly actorId: string;
      readonly displayName: string;
      readonly grants: readonly AdminRoleGrant[];
    }
  | {
      readonly ok: false;
      readonly reason: "unauthenticated" | "mfa_required" | "admin_access_denied";
    };

/**
 * Resolve Better Auth's authenticated user to the platform's separate
 * administrator identity. A session without enabled TOTP is never an
 * authorised admin principal.
 */
export async function resolveAdminPrincipal(
  user: AuthenticatedAdminUser | null,
  database: AppDatabase,
): Promise<AdminPrincipalResult> {
  if (!user) return { ok: false, reason: "unauthenticated" };
  if (user.twoFactorEnabled !== true) return { ok: false, reason: "mfa_required" };

  const [profile] = await database
    .select({
      id: adminProfiles.id,
      displayName: adminProfiles.displayName,
    })
    .from(adminProfiles)
    .where(and(
      eq(adminProfiles.authUserId, user.id),
      eq(adminProfiles.status, "active"),
    ))
    .limit(1);

  if (!profile) return { ok: false, reason: "admin_access_denied" };

  const grants = await database
    .select({
      moduleKey: adminRoleAssignments.moduleKey,
      role: adminRoleAssignments.role,
    })
    .from(adminRoleAssignments)
    .where(and(
      eq(adminRoleAssignments.adminProfileId, profile.id),
      isNull(adminRoleAssignments.revokedAt),
    ));

  if (grants.length === 0) return { ok: false, reason: "admin_access_denied" };

  return {
    ok: true,
    actorId: profile.id,
    displayName: profile.displayName,
    grants,
  };
}
