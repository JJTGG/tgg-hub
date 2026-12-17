import { describe, expect, it, vi } from "vitest";
import { publishOrganisationProfile } from "./publish-organisation-profile";

const aggregate = { organisationId: "org-1", version: 3, draftRevisionId: "rev-3", publishedRevisionId: "rev-2", createdAt: new Date("2026-01-01T00:00:00Z"), updatedAt: new Date("2026-01-02T00:00:00Z") };
const revision = {
  id: "rev-3", organisationId: "org-1", version: 3,
  snapshot: { name: "TGG HUB", slug: "tgg-hub", tagline: "Independent by design", summary: "Summary", description: "Description", aboutContent: "About" },
  createdAt: new Date("2026-01-03T00:00:00Z"), createdByAdminId: "admin-1",
};
function setup(outcome: "published" | "not_found" | "conflict" = "published") {
  return {
    authorizer: { canPublishOrganisation: vi.fn().mockResolvedValue(true) },
    repository: {
      getAggregate: vi.fn().mockResolvedValue(aggregate),
      getRevision: vi.fn().mockResolvedValue(revision),
      publishRevision: vi.fn().mockResolvedValue(outcome),
    },
  };
}
describe("publishOrganisationProfile", () => {
  it("explicitly publishes a validated revision through the repository", async () => {
    const dependencies = setup();
    await expect(publishOrganisationProfile({ actorId: "admin-1", revisionId: "rev-3", expectedVersion: 3 }, dependencies))
      .resolves.toEqual({ ok: true, revision });
    expect(revision.snapshot.slug).toBe("tgg-hub");
    expect(dependencies.repository.publishRevision).toHaveBeenCalledWith({
      organisationId: "org-1", revisionId: "rev-3", expectedVersion: 3, actorId: "admin-1",
    });
  });
  it("requires publish permission before reading", async () => {
    const dependencies = setup();
    dependencies.authorizer.canPublishOrganisation.mockResolvedValue(false);
    await expect(publishOrganisationProfile({ actorId: "editor-1", revisionId: "rev-3", expectedVersion: 3 }, dependencies))
      .resolves.toEqual({ ok: false, reason: "not_authorized" });
    expect(dependencies.repository.getAggregate).not.toHaveBeenCalled();
  });
  it("rejects stale versions and revisions belonging to another organisation", async () => {
    const stale = setup();
    await expect(publishOrganisationProfile({ actorId: "admin-1", revisionId: "rev-3", expectedVersion: 2 }, stale))
      .resolves.toEqual({ ok: false, reason: "conflict" });
    const foreign = setup();
    foreign.repository.getRevision.mockResolvedValue({ ...revision, organisationId: "other" });
    await expect(publishOrganisationProfile({ actorId: "admin-1", revisionId: "rev-3", expectedVersion: 3 }, foreign))
      .resolves.toEqual({ ok: false, reason: "not_found" });
  });
  it("preserves the prior public pointer when repository publication fails", async () => {
    const dependencies = setup("conflict");
    await expect(publishOrganisationProfile({ actorId: "admin-1", revisionId: "rev-3", expectedVersion: 3 }, dependencies))
      .resolves.toEqual({ ok: false, reason: "conflict" });
  });
});
