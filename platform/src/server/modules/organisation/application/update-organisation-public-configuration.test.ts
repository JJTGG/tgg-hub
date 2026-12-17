import { describe, expect, it, vi } from "vitest";
import { updateOrganisationPublicConfiguration, type OrganisationConfigurationWriteRepository } from "./update-organisation-public-configuration";

const aggregate = {
  organisationId: "organisation-1", version: 2, draftRevisionId: null,
  publishedRevisionId: "config-published-1", createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-02T00:00:00Z"),
};
const configuration = {
  homepageSections: [{ key: "intro", title: "Introduction", visible: true, position: 0, contentRecordIds: [] }],
  navigationItems: [{ id: "home", label: "Home", href: "/", visible: true, position: 0 }],
  footerLinks: [{ id: "privacy", group: "Legal", label: "Privacy", href: "/privacy", visible: true, position: 0 }],
  officialChannels: [{ id: "email", label: "Email", href: "mailto:hello@example.com" }],
  brandAssets: [{ id: "logo", role: "logo", mediaAssetId: "media-1" }],
};
const revision = {
  id: "config-draft-3", organisationId: "organisation-1", version: 3,
  snapshot: { organisationId: "organisation-1", ...configuration },
  createdAt: new Date("2026-01-03T00:00:00Z"), createdByAdminId: "admin-1",
};
const nextAggregate = { ...aggregate, version: 3, draftRevisionId: revision.id, updatedAt: revision.createdAt };

function setup(status: "saved" | "not_found" | "conflict" = "saved") {
  const repository: OrganisationConfigurationWriteRepository = {
    getAggregate: vi.fn().mockResolvedValue(aggregate),
    saveDraft: vi.fn().mockResolvedValue(status === "saved"
      ? { status, revision, aggregate: nextAggregate }
      : { status }),
  };
  const authorizer = { canManageOrganisation: vi.fn().mockResolvedValue(true) };
  const now = () => revision.createdAt;
  return { repository, authorizer, now };
}

describe("updateOrganisationPublicConfiguration", () => {
  it("creates a new draft and preserves the published pointer", async () => {
    const dependencies = setup();
    const result = await updateOrganisationPublicConfiguration({
      actorId: "admin-1", organisationId: "organisation-1", expectedVersion: 2, configuration,
    }, dependencies);
    expect(result).toEqual({ ok: true, revision, aggregate: nextAggregate });
    expect(dependencies.repository.saveDraft).toHaveBeenCalledWith({
      organisationId: "organisation-1", expectedVersion: 2,
      snapshot: { organisationId: "organisation-1", ...configuration },
      actorId: "admin-1", createdAt: revision.createdAt,
    });
    expect(nextAggregate.publishedRevisionId).toBe(aggregate.publishedRevisionId);
  });

  it("drops unknown properties before persistence", async () => {
    const dependencies = setup();
    const extended = { ...configuration, privateSettings: { secret: "no" } };
    await updateOrganisationPublicConfiguration({
      actorId: "admin-1", organisationId: "organisation-1", expectedVersion: 2,
      configuration: extended as typeof configuration,
    }, dependencies);
    expect(dependencies.repository.saveDraft).toHaveBeenCalledWith(expect.objectContaining({
      snapshot: { organisationId: "organisation-1", ...configuration },
    }));
  });

  it("rejects unauthorised actors before reading or writing", async () => {
    const dependencies = setup();
    dependencies.authorizer.canManageOrganisation.mockResolvedValue(false);
    await expect(updateOrganisationPublicConfiguration({
      actorId: "editor-1", organisationId: "organisation-1", expectedVersion: 2, configuration,
    }, dependencies)).resolves.toEqual({ ok: false, reason: "not_authorized" });
    expect(dependencies.repository.getAggregate).not.toHaveBeenCalled();
    expect(dependencies.repository.saveDraft).not.toHaveBeenCalled();
  });

  it("rejects unsafe destinations and invalid versions", async () => {
    const dependencies = setup();
    const unsafe = { ...configuration, navigationItems: [{ id: "bad", label: "Bad", href: "javascript:alert(1)", visible: true, position: 0 }] };
    await expect(updateOrganisationPublicConfiguration({
      actorId: "admin-1", organisationId: "organisation-1", expectedVersion: 2,
      configuration: unsafe,
    }, dependencies)).resolves.toEqual({ ok: false, reason: "invalid_input" });
    await expect(updateOrganisationPublicConfiguration({
      actorId: "admin-1", organisationId: "organisation-1", expectedVersion: -1, configuration,
    }, dependencies)).resolves.toEqual({ ok: false, reason: "invalid_input" });
    expect(dependencies.repository.saveDraft).not.toHaveBeenCalled();
  });

  it("rejects stale versions and propagates repository conflicts", async () => {
    const dependencies = setup();
    await expect(updateOrganisationPublicConfiguration({
      actorId: "admin-1", organisationId: "organisation-1", expectedVersion: 1, configuration,
    }, dependencies)).resolves.toEqual({ ok: false, reason: "conflict" });
    const conflict = setup("conflict");
    await expect(updateOrganisationPublicConfiguration({
      actorId: "admin-1", organisationId: "organisation-1", expectedVersion: 2, configuration,
    }, conflict)).resolves.toEqual({ ok: false, reason: "conflict" });
  });

  it("fails closed when the configuration aggregate belongs to another organisation", async () => {
    const dependencies = setup();
    dependencies.repository.getAggregate = vi.fn().mockResolvedValue({ ...aggregate, organisationId: "other" });
    await expect(updateOrganisationPublicConfiguration({
      actorId: "admin-1", organisationId: "organisation-1", expectedVersion: 2, configuration,
    }, dependencies)).resolves.toEqual({ ok: false, reason: "not_found" });
    expect(dependencies.repository.saveDraft).not.toHaveBeenCalled();
  });
});
