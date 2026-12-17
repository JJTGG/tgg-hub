import { describe, expect, it, vi } from "vitest";
import { updateOrganisationProfile, type OrganisationProfileWriteRepository } from "./update-organisation-profile";

const aggregate = {
  organisationId: "organisation-1", version: 4, draftRevisionId: "draft-3",
  publishedRevisionId: "published-2", createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-02T00:00:00Z"),
};
const changes = {
  name: "TGG HUB", slug: "tgg-hub", tagline: "Independent by design. Connected by purpose.",
  summary: "Updated summary.", description: "Updated description.", aboutContent: "Updated About content.",
};
const revision = {
  id: "revision-5", organisationId: "organisation-1", version: 5, snapshot: changes,
  createdAt: new Date("2026-01-03T00:00:00Z"), createdByAdminId: "admin-1",
};
const nextAggregate = { ...aggregate, version: 5, draftRevisionId: revision.id, updatedAt: revision.createdAt };

function setup(status: "saved" | "not_found" | "conflict" = "saved") {
  const repository: OrganisationProfileWriteRepository = {
    getAggregate: vi.fn().mockResolvedValue(aggregate),
    saveDraft: vi.fn().mockResolvedValue(status === "saved"
      ? { status, revision, aggregate: nextAggregate }
      : { status }),
  };
  const authorizer = { canManageOrganisation: vi.fn().mockResolvedValue(true) };
  const now = () => revision.createdAt;
  return { repository, authorizer, now };
}

describe("updateOrganisationProfile", () => {
  it("creates an immutable draft revision without advancing the published pointer", async () => {
    const dependencies = setup();
    const result = await updateOrganisationProfile({ actorId: "admin-1", expectedVersion: 4, changes }, dependencies);
    expect(result).toEqual({ ok: true, revision, aggregate: nextAggregate });
    expect(dependencies.repository.saveDraft).toHaveBeenCalledWith({
      organisationId: "organisation-1", expectedVersion: 4, snapshot: changes,
      actorId: "admin-1", createdAt: revision.createdAt,
    });
    expect(nextAggregate.publishedRevisionId).toBe(aggregate.publishedRevisionId);
  });

  it("strips forged identity and unexpected request properties", async () => {
    const dependencies = setup();
    const forged = { ...changes, organisationId: "attacker", privateFlag: true } as typeof changes;
    await updateOrganisationProfile({ actorId: "admin-1", expectedVersion: 4, changes: forged }, dependencies);
    expect(dependencies.repository.saveDraft).toHaveBeenCalledWith(expect.objectContaining({ snapshot: changes }));
  });

  it("rejects unauthorised actors before reading or writing", async () => {
    const dependencies = setup();
    dependencies.authorizer.canManageOrganisation.mockResolvedValue(false);
    await expect(updateOrganisationProfile({ actorId: "editor-1", expectedVersion: 4, changes }, dependencies))
      .resolves.toEqual({ ok: false, reason: "not_authorized" });
    expect(dependencies.repository.getAggregate).not.toHaveBeenCalled();
    expect(dependencies.repository.saveDraft).not.toHaveBeenCalled();
  });

  it("rejects invalid fields and invalid aggregate versions", async () => {
    const dependencies = setup();
    await expect(updateOrganisationProfile({ actorId: "admin-1", expectedVersion: 4, changes: { ...changes, slug: "Bad Slug" } }, dependencies))
      .resolves.toEqual({ ok: false, reason: "invalid_input" });
    await expect(updateOrganisationProfile({ actorId: "admin-1", expectedVersion: 0, changes }, dependencies))
      .resolves.toEqual({ ok: false, reason: "invalid_input" });
    expect(dependencies.repository.saveDraft).not.toHaveBeenCalled();
  });

  it("rejects stale aggregate versions before writing", async () => {
    const dependencies = setup();
    await expect(updateOrganisationProfile({ actorId: "admin-1", expectedVersion: 3, changes }, dependencies))
      .resolves.toEqual({ ok: false, reason: "conflict" });
    expect(dependencies.repository.saveDraft).not.toHaveBeenCalled();
  });

  it("propagates repository-level conflicts", async () => {
    const dependencies = setup("conflict");
    await expect(updateOrganisationProfile({ actorId: "admin-1", expectedVersion: 4, changes }, dependencies))
      .resolves.toEqual({ ok: false, reason: "conflict" });
  });
});
