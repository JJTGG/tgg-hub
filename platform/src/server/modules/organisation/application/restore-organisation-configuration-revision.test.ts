import { describe, expect, it, vi } from "vitest";
import { restoreOrganisationConfigurationRevision } from "./restore-organisation-configuration-revision";

const aggregate = { organisationId: "org-1", version: 4, draftRevisionId: null, publishedRevisionId: "published-2" };
const source = {
  id: "historical-1", organisationId: "org-1", version: 1,
  snapshot: { organisationId: "org-1", homepageSections: [], navigationItems: [], footerLinks: [], officialChannels: [], brandAssets: [] },
  createdAt: new Date("2026-01-01T00:00:00Z"), createdByAdminId: "admin-1",
};
const restored = { ...source, id: "draft-5", version: 5, createdAt: new Date("2026-01-05T00:00:00Z"), createdByAdminId: "admin-2" };
const nextAggregate = { ...aggregate, version: 5, draftRevisionId: "draft-5" };
function setup() {
  return {
    authorizer: { canManageOrganisation: vi.fn().mockResolvedValue(true) },
    repository: {
      getAggregate: vi.fn().mockResolvedValue(aggregate),
      getRevision: vi.fn().mockResolvedValue(source),
      saveDraft: vi.fn().mockResolvedValue({ status: "saved", revision: restored, aggregate: nextAggregate }),
    },
    now: () => restored.createdAt,
  };
}
describe("restoreOrganisationConfigurationRevision", () => {
  it("restores a historical configuration as a new draft", async () => {
    const dependencies = setup();
    await expect(restoreOrganisationConfigurationRevision({
      actorId: "admin-2", organisationId: "org-1", revisionId: "historical-1", expectedVersion: 4,
    }, dependencies)).resolves.toEqual({ ok: true, revision: restored, aggregate: nextAggregate });
    expect(dependencies.repository.saveDraft).toHaveBeenCalledWith({
      organisationId: "org-1", expectedVersion: 4, snapshot: source.snapshot,
      actorId: "admin-2", createdAt: restored.createdAt, source: "restore",
    });
    expect(source.id).toBe("historical-1");
    expect(nextAggregate.publishedRevisionId).toBe("published-2");
  });
  it("denies unauthorized restoration before reading revisions", async () => {
    const dependencies = setup();
    dependencies.authorizer.canManageOrganisation.mockResolvedValue(false);
    await expect(restoreOrganisationConfigurationRevision({
      actorId: "viewer", organisationId: "org-1", revisionId: "historical-1", expectedVersion: 4,
    }, dependencies)).resolves.toEqual({ ok: false, reason: "not_authorized" });
    expect(dependencies.repository.getRevision).not.toHaveBeenCalled();
  });
});
