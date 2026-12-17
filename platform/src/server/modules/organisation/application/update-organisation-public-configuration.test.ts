import { describe, expect, it, vi } from "vitest";
import {
  updateOrganisationPublicConfiguration,
  type OrganisationConfigurationWriteRepository,
} from "./update-organisation-public-configuration";

const currentConfiguration = {
  organisationId: "organisation-1",
  homepageSections: [
    { key: "intro", title: "Introduction", visible: true, position: 0, contentRecordIds: [] },
  ],
  navigationItems: [
    { id: "home", label: "Home", href: "/", visible: true, position: 0 },
  ],
  footerLinks: [
    { id: "privacy", group: "Legal", label: "Privacy", href: "/privacy", visible: true, position: 0 },
  ],
  officialChannels: [
    { id: "email", label: "Email", href: "mailto:hello@example.com" },
  ],
  brandAssets: [
    { id: "logo", role: "logo", mediaAssetId: "media-1" },
  ],
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
};

const configuration = {
  homepageSections: [
    { key: "intro", title: "Introduction updated", visible: true, position: 0, contentRecordIds: [] },
  ],
  navigationItems: [
    { id: "home", label: "Home", href: "/", visible: true, position: 0 },
  ],
  footerLinks: [
    { id: "privacy", group: "Legal", label: "Privacy", href: "/privacy", visible: true, position: 0 },
  ],
  officialChannels: [
    { id: "email", label: "Email", href: "mailto:hello@example.com" },
  ],
  brandAssets: [
    { id: "logo", role: "logo", mediaAssetId: "media-1" },
  ],
};

function setup(outcome: "updated" | "not_found" | "conflict" = "updated") {
  const repository: OrganisationConfigurationWriteRepository = {
    getPublicConfiguration: vi.fn().mockResolvedValue(currentConfiguration),
    updatePublicConfiguration: vi.fn().mockResolvedValue(outcome),
  };
  const authorizer = { canManageOrganisation: vi.fn().mockResolvedValue(true) };
  const now = () => new Date("2026-01-03T00:00:00.000Z");
  return { repository, authorizer, now };
}

describe("updateOrganisationPublicConfiguration", () => {
  it("updates the configuration and stamps the new update time", async () => {
    const dependencies = setup();
    const result = await updateOrganisationPublicConfiguration(
      {
        actorId: "admin-1",
        organisationId: "organisation-1",
        expectedUpdatedAt: currentConfiguration.updatedAt,
        configuration,
      },
      dependencies,
    );

    expect(result).toEqual({
      ok: true,
      configuration: {
        ...configuration,
        organisationId: "organisation-1",
        updatedAt: dependencies.now(),
      },
    });
    expect(dependencies.repository.updatePublicConfiguration).toHaveBeenCalledWith({
      configuration: {
        ...configuration,
        organisationId: "organisation-1",
        updatedAt: dependencies.now(),
      },
      expectedUpdatedAt: currentConfiguration.updatedAt,
      actorId: "admin-1",
    });
  });

  it("drops unknown properties instead of persisting them", async () => {
    const dependencies = setup();
    const extended = {
      ...configuration,
      internalSettings: { secret: "must-not-persist" },
      navigationItems: [
        { ...configuration.navigationItems[0], privateFlag: true },
      ],
    } as unknown as typeof configuration;

    const result = await updateOrganisationPublicConfiguration(
      {
        actorId: "admin-1",
        organisationId: "organisation-1",
        expectedUpdatedAt: currentConfiguration.updatedAt,
        configuration: extended,
      },
      dependencies,
    );

    expect(result).toEqual({
      ok: true,
      configuration: {
        ...configuration,
        organisationId: "organisation-1",
        updatedAt: dependencies.now(),
      },
    });
  });

  it("rejects unauthorised actors before reading or writing", async () => {
    const dependencies = setup();
    dependencies.authorizer.canManageOrganisation.mockResolvedValue(false);
    await expect(
      updateOrganisationPublicConfiguration(
        {
          actorId: "editor-1",
          organisationId: "organisation-1",
          expectedUpdatedAt: currentConfiguration.updatedAt,
          configuration,
        },
        dependencies,
      ),
    ).resolves.toEqual({ ok: false, reason: "not_authorized" });
    expect(dependencies.repository.getPublicConfiguration).not.toHaveBeenCalled();
    expect(dependencies.repository.updatePublicConfiguration).not.toHaveBeenCalled();
  });

  it("rejects unsafe configuration destinations without persisting", async () => {
    const dependencies = setup();
    const unsafe = {
      ...configuration,
      navigationItems: [
        { id: "bad", label: "Bad", href: "javascript:alert(1)", visible: true, position: 0 },
      ],
    };
    await expect(
      updateOrganisationPublicConfiguration(
        {
          actorId: "admin-1",
          organisationId: "organisation-1",
          expectedUpdatedAt: currentConfiguration.updatedAt,
          configuration: unsafe,
        },
        dependencies,
      ),
    ).resolves.toEqual({ ok: false, reason: "invalid_input" });
    expect(dependencies.repository.updatePublicConfiguration).not.toHaveBeenCalled();
  });

  it("rejects stale edits before attempting a write", async () => {
    const dependencies = setup();
    await expect(
      updateOrganisationPublicConfiguration(
        {
          actorId: "admin-1",
          organisationId: "organisation-1",
          expectedUpdatedAt: new Date("2025-12-31T00:00:00.000Z"),
          configuration,
        },
        dependencies,
      ),
    ).resolves.toEqual({ ok: false, reason: "conflict" });
    expect(dependencies.repository.updatePublicConfiguration).not.toHaveBeenCalled();
  });

  it("fails closed when the configuration belongs to a different organisation", async () => {
    const dependencies = setup();
    dependencies.repository.getPublicConfiguration = vi.fn().mockResolvedValue({
      ...currentConfiguration,
      organisationId: "different-organisation",
    });
    await expect(
      updateOrganisationPublicConfiguration(
        {
          actorId: "admin-1",
          organisationId: "organisation-1",
          expectedUpdatedAt: currentConfiguration.updatedAt,
          configuration,
        },
        dependencies,
      ),
    ).resolves.toEqual({ ok: false, reason: "not_found" });
    expect(dependencies.repository.updatePublicConfiguration).not.toHaveBeenCalled();
  });

  it("propagates repository-level conflicts", async () => {
    const dependencies = setup("conflict");
    await expect(
      updateOrganisationPublicConfiguration(
        {
          actorId: "admin-1",
          organisationId: "organisation-1",
          expectedUpdatedAt: currentConfiguration.updatedAt,
          configuration,
        },
        dependencies,
      ),
    ).resolves.toEqual({ ok: false, reason: "conflict" });
  });
});
