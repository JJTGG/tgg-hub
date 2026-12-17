import { describe, expect, it, vi } from "vitest";
import { getOrganisationProfilePreview } from "./get-organisation-profile-preview";

const aggregate = { organisationId: "org-1", version: 2, draftRevisionId: "draft-2", publishedRevisionId: "published-1", createdAt: new Date("2026-01-01T00:00:00Z"), updatedAt: new Date("2026-01-02T00:00:00Z") };
const revision = {
  id: "draft-2", organisationId: "org-1", version: 2,
  snapshot: { name: "TGG HUB Draft", slug: "tgg-hub", tagline: "Tagline", summary: "Summary", description: "Description", aboutContent: "Draft only" },
  createdAt: new Date("2026-01-03T00:00:00Z"), createdByAdminId: "editor-1",
};
function setup() {
  return {
    authorizer: { canPreviewOrganisation: vi.fn().mockResolvedValue(true) },
    repository: { getAggregate: vi.fn().mockResolvedValue(aggregate), getRevision: vi.fn().mockResolvedValue(revision), recordPreview: vi.fn().mockResolvedValue(undefined) },
  };
}
describe("getOrganisationProfilePreview", () => {
  it("returns the current draft only after preview authorization", async () => {
    const dependencies = setup();
    await expect(getOrganisationProfilePreview({ actorId: "editor-1" }, dependencies))
      .resolves.toEqual({ ok: true, revision });
    expect(dependencies.repository.getRevision).toHaveBeenCalledWith("draft-2");
    expect(dependencies.repository.recordPreview).toHaveBeenCalledWith(expect.objectContaining({ actorId: "editor-1", organisationId: "org-1", revisionId: "draft-2" }));
  });
  it("denies unauthorized preview before reading draft data", async () => {
    const dependencies = setup();
    dependencies.authorizer.canPreviewOrganisation.mockResolvedValue(false);
    await expect(getOrganisationProfilePreview({ actorId: "visitor" }, dependencies))
      .resolves.toEqual({ ok: false, reason: "not_authorized" });
    expect(dependencies.repository.getAggregate).not.toHaveBeenCalled();
    expect(dependencies.repository.getRevision).not.toHaveBeenCalled();
    expect(dependencies.repository.recordPreview).not.toHaveBeenCalled();
  });
  it("rejects revisions from another organisation", async () => {
    const dependencies = setup();
    dependencies.repository.getRevision.mockResolvedValue({ ...revision, organisationId: "other" });
    await expect(getOrganisationProfilePreview({ actorId: "editor-1", revisionId: "foreign-revision" }, dependencies))
      .resolves.toEqual({ ok: false, reason: "not_found" });
  });
});
