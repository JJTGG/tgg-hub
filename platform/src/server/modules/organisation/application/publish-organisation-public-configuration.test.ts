import { describe, expect, it, vi } from "vitest";
import { publishOrganisationPublicConfiguration } from "./publish-organisation-public-configuration";

const aggregate = { organisationId: "org-1", version: 2, draftRevisionId: "config-2", publishedRevisionId: "config-1", createdAt: new Date("2026-01-01T00:00:00Z"), updatedAt: new Date("2026-01-02T00:00:00Z") };
const revision = {
  id: "config-2", organisationId: "org-1", version: 2,
  snapshot: {
    organisationId: "org-1",
    homepageSections: [{ key: "intro", title: "Intro", visible: true, position: 0, contentRecordIds: [] }],
    navigationItems: [{ id: "home", label: "Home", href: "/", visible: true, position: 0 }],
    footerLinks: [], officialChannels: [], brandAssets: [],
  },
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
describe("publishOrganisationPublicConfiguration", () => {
  it("publishes one complete configuration revision atomically through the repository", async () => {
    const dependencies = setup();
    await expect(publishOrganisationPublicConfiguration({
      actorId: "admin-1", organisationId: "org-1", revisionId: "config-2", expectedVersion: 2,
    }, dependencies)).resolves.toEqual({ ok: true, revision });
    expect(dependencies.repository.publishRevision).toHaveBeenCalledWith({
      organisationId: "org-1", revisionId: "config-2", expectedVersion: 2, actorId: "admin-1",
    });
  });
  it("denies editors without publish permission", async () => {
    const dependencies = setup();
    dependencies.authorizer.canPublishOrganisation.mockResolvedValue(false);
    await expect(publishOrganisationPublicConfiguration({
      actorId: "editor-1", organisationId: "org-1", revisionId: "config-2", expectedVersion: 2,
    }, dependencies)).resolves.toEqual({ ok: false, reason: "not_authorized" });
    expect(dependencies.repository.getAggregate).not.toHaveBeenCalled();
  });
  it("rejects stale versions and foreign revisions", async () => {
    const stale = setup();
    await expect(publishOrganisationPublicConfiguration({
      actorId: "admin-1", organisationId: "org-1", revisionId: "config-2", expectedVersion: 1,
    }, stale)).resolves.toEqual({ ok: false, reason: "conflict" });
    const foreign = setup();
    foreign.repository.getRevision.mockResolvedValue({ ...revision, organisationId: "other" });
    await expect(publishOrganisationPublicConfiguration({
      actorId: "admin-1", organisationId: "org-1", revisionId: "config-2", expectedVersion: 2,
    }, foreign)).resolves.toEqual({ ok: false, reason: "not_found" });
  });
  it("does not report publication when the repository returns a conflict", async () => {
    const dependencies = setup("conflict");
    await expect(publishOrganisationPublicConfiguration({
      actorId: "admin-1", organisationId: "org-1", revisionId: "config-2", expectedVersion: 2,
    }, dependencies)).resolves.toEqual({ ok: false, reason: "conflict" });
  });
});
