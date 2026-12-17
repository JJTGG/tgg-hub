import { describe, expect, it, vi } from "vitest";
import { getOrganisationConfigurationPreview } from "./get-organisation-configuration-preview";

const aggregate = { organisationId: "org-1", version: 2, draftRevisionId: "draft-2", publishedRevisionId: "published-1", createdAt: new Date("2026-01-01T00:00:00Z"), updatedAt: new Date("2026-01-02T00:00:00Z") };
const revision = {
  id: "draft-2", organisationId: "org-1", version: 2,
  snapshot: { organisationId: "org-1", homepageSections: [], navigationItems: [], footerLinks: [], officialChannels: [], brandAssets: [] },
  createdAt: new Date("2026-01-03T00:00:00Z"), createdByAdminId: "editor-1",
};
function setup() {
  return {
    authorizer: { canPreviewOrganisation: vi.fn().mockResolvedValue(true) },
    repository: { getAggregate: vi.fn().mockResolvedValue(aggregate), getRevision: vi.fn().mockResolvedValue(revision), recordPreview: vi.fn().mockResolvedValue(undefined) },
  };
}
describe("getOrganisationConfigurationPreview", () => {
  it("returns the current configuration draft after authorization", async () => {
    const dependencies = setup();
    await expect(getOrganisationConfigurationPreview({ actorId: "editor-1", organisationId: "org-1" }, dependencies))
      .resolves.toEqual({ ok: true, revision });
    expect(dependencies.repository.getRevision).toHaveBeenCalledWith("draft-2");
    expect(dependencies.repository.recordPreview).toHaveBeenCalledWith(expect.objectContaining({ actorId: "editor-1", organisationId: "org-1", revisionId: "draft-2" }));
  });
  it("denies unauthorized preview before reading draft data", async () => {
    const dependencies = setup();
    dependencies.authorizer.canPreviewOrganisation.mockResolvedValue(false);
    await expect(getOrganisationConfigurationPreview({ actorId: "visitor", organisationId: "org-1" }, dependencies))
      .resolves.toEqual({ ok: false, reason: "not_authorized" });
    expect(dependencies.repository.getAggregate).not.toHaveBeenCalled();
    expect(dependencies.repository.recordPreview).not.toHaveBeenCalled();
  });
  it("rejects foreign organisation revisions", async () => {
    const dependencies = setup();
    dependencies.repository.getRevision.mockResolvedValue({ ...revision, organisationId: "other" });
    await expect(getOrganisationConfigurationPreview({ actorId: "editor-1", organisationId: "org-1", revisionId: "foreign" }, dependencies))
      .resolves.toEqual({ ok: false, reason: "not_found" });
  });
});
