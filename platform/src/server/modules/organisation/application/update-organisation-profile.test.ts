import { describe, expect, it, vi } from "vitest";
import {
  updateOrganisationProfile,
  type OrganisationProfileWriteRepository,
} from "./update-organisation-profile";

const currentProfile = {
  id: "organisation-1",
  name: "TGG HUB",
  slug: "tgg-hub",
  tagline: "Independent by design. Connected by purpose.",
  summary: "An independent digital ecosystem.",
  description: "Current description.",
  aboutContent: "Current About content.",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
};

const changes = {
  name: "TGG HUB",
  slug: "tgg-hub",
  tagline: "Independent by design. Connected by purpose.",
  summary: "Updated summary.",
  description: "Updated description.",
  aboutContent: "Updated About content.",
};

function setup(outcome: "updated" | "not_found" | "conflict" = "updated") {
  const repository: OrganisationProfileWriteRepository = {
    getProfile: vi.fn().mockResolvedValue(currentProfile),
    updateProfile: vi.fn().mockResolvedValue(outcome),
  };
  const authorizer = { canManageOrganisation: vi.fn().mockResolvedValue(true) };
  const now = () => new Date("2026-01-03T00:00:00.000Z");
  return { repository, authorizer, now };
}

describe("updateOrganisationProfile", () => {
  it("updates editable fields while preserving identity and creation time", async () => {
    const dependencies = setup();
    const result = await updateOrganisationProfile(
      { actorId: "admin-1", expectedUpdatedAt: currentProfile.updatedAt, changes },
      dependencies,
    );

    expect(result).toEqual({
      ok: true,
      profile: { ...currentProfile, ...changes, updatedAt: dependencies.now() },
    });
    expect(dependencies.repository.updateProfile).toHaveBeenCalledWith({
      profile: { ...currentProfile, ...changes, updatedAt: dependencies.now() },
      expectedUpdatedAt: currentProfile.updatedAt,
      actorId: "admin-1",
    });
  });

  it("does not allow request properties to overwrite immutable identity fields", async () => {
    const dependencies = setup();
    const forgedChanges = {
      ...changes,
      id: "attacker-controlled-id",
      createdAt: new Date("2030-01-01T00:00:00.000Z"),
      internalFlag: true,
    } as unknown as typeof changes;

    const result = await updateOrganisationProfile(
      { actorId: "admin-1", expectedUpdatedAt: currentProfile.updatedAt, changes: forgedChanges },
      dependencies,
    );

    expect(result).toEqual({
      ok: true,
      profile: { ...currentProfile, ...changes, updatedAt: dependencies.now() },
    });
  });

  it("rejects unauthorised actors before reading or writing", async () => {
    const dependencies = setup();
    dependencies.authorizer.canManageOrganisation.mockResolvedValue(false);
    await expect(
      updateOrganisationProfile(
        { actorId: "editor-1", expectedUpdatedAt: currentProfile.updatedAt, changes },
        dependencies,
      ),
    ).resolves.toEqual({ ok: false, reason: "not_authorized" });
    expect(dependencies.repository.getProfile).not.toHaveBeenCalled();
    expect(dependencies.repository.updateProfile).not.toHaveBeenCalled();
  });

  it("rejects invalid profile changes without persisting", async () => {
    const dependencies = setup();
    await expect(
      updateOrganisationProfile(
        {
          actorId: "admin-1",
          expectedUpdatedAt: currentProfile.updatedAt,
          changes: { ...changes, slug: "Invalid Slug" },
        },
        dependencies,
      ),
    ).resolves.toEqual({ ok: false, reason: "invalid_input" });
    expect(dependencies.repository.updateProfile).not.toHaveBeenCalled();
  });

  it("rejects stale edits before attempting a write", async () => {
    const dependencies = setup();
    await expect(
      updateOrganisationProfile(
        {
          actorId: "admin-1",
          expectedUpdatedAt: new Date("2025-12-31T00:00:00.000Z"),
          changes,
        },
        dependencies,
      ),
    ).resolves.toEqual({ ok: false, reason: "conflict" });
    expect(dependencies.repository.updateProfile).not.toHaveBeenCalled();
  });

  it("propagates a repository-level concurrency conflict", async () => {
    const dependencies = setup("conflict");
    await expect(
      updateOrganisationProfile(
        { actorId: "admin-1", expectedUpdatedAt: currentProfile.updatedAt, changes },
        dependencies,
      ),
    ).resolves.toEqual({ ok: false, reason: "conflict" });
  });

  it("reports a missing organisation profile", async () => {
    const dependencies = setup();
    dependencies.repository.getProfile = vi.fn().mockResolvedValue(null);
    await expect(
      updateOrganisationProfile(
        { actorId: "admin-1", expectedUpdatedAt: currentProfile.updatedAt, changes },
        dependencies,
      ),
    ).resolves.toEqual({ ok: false, reason: "not_found" });
  });
});
