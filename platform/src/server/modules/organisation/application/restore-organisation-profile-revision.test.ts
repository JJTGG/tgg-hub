import { describe, expect, it, vi } from "vitest";
import { restoreOrganisationProfileRevision } from "./restore-organisation-profile-revision";

const aggregate = { organisationId: "org-1", version: 4, draftRevisionId: "draft-4", publishedRevisionId: "published-2" };
const source = {
  id: "historical-1", organisationId: "org-1", version: 1,
  snapshot: { name: "Earlier TGG HUB", slug: "tgg-hub", tagline: "Old tagline", summary: "Old summary", description: "Old description", aboutContent: "Old About" },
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
describe("restoreOrganisationProfileRevision", () => {
  it("copies a historical snapshot into a new draft and leaves the source untouched", async () => {
    const dependencies = setup();
    await expect(restoreOrganisationProfileRevision({
      actorId: "admin-2", revisionId: "historical-1", expectedVersion: 4,
    }, dependencies)).resolves.toEqual({ ok: true, revision: restored, aggregate: nextAggregate });
    expect(dependencies.repository.saveDraft).toHaveBeenCalledWith({
      organisationId: "org-1", expectedVersion: 4, snapshot: source.snapshot,
      actorId: "admin-2", createdAt: restored.createdAt, source: "restore",
    });
    expect(source.id).toBe("historical-1");
    expect(nextAggregate.publishedRevisionId).toBe("published-2");
  });
  it("requires draft-management permission before reading history", async () => {
    const dependencies = setup();
    dependencies.authorizer.canManageOrganisation.mockResolvedValue(false);
    await expect(restoreOrganisationProfileRevision({
      actorId: "viewer", revisionId: "historical-1", expectedVersion: 4,
    }, dependencies)).resolves.toEqual({ ok: false, reason: "not_authorized" });
    expect(dependencies.repository.getAggregate).not.toHaveBeenCalled();
  });
});
