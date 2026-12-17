import { describe, expect, it, vi } from "vitest";
import {
  getPublicOrganisationExperience,
  type OrganisationReadRepository,
} from "./get-public-organisation-experience";

const profile = {
  id: "organisation-1",
  name: "TGG HUB",
  slug: "tgg-hub",
  tagline: "Independent by design. Connected by purpose.",
  summary: "An independent digital ecosystem.",
  description: "A longer organisation description.",
  aboutContent: "Public About content.",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
  privateNotes: "Must never reach a public response.",
};

const configuration = {
  organisationId: "organisation-1",
  homepageSections: [
    {
      key: "resources",
      title: "Resources",
      visible: true,
      position: 2,
      contentRecordIds: ["private-record-id"],
    },
    {
      key: "internal",
      title: "Internal operations",
      visible: false,
      position: 0,
      contentRecordIds: ["restricted-record-id"],
    },
    {
      key: "intro",
      title: "Introduction",
      visible: true,
      position: 1,
      contentRecordIds: [],
    },
  ],
  navigationItems: [
    { id: "nav-resources", label: "Resources", href: "/resources", visible: true, position: 1 },
    { id: "nav-hidden", label: "Admin", href: "/admin", visible: false, position: 0 },
  ],
  footerLinks: [
    { id: "footer-about", group: "Company", label: "About", href: "/about", visible: true, position: 0 },
    { id: "footer-hidden", group: "Internal", label: "Admin", href: "/admin", visible: false, position: 0 },
  ],
  officialChannels: [
    { id: "channel-email", label: "Email", href: "mailto:hello@example.com" },
  ],
  brandAssets: [
    { id: "asset-logo", role: "logo", mediaAssetId: "private-media-id" },
  ],
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
  internalSettings: { secret: "not public" },
};

function createRepository(
  profileValue: unknown = profile,
  configurationValue: unknown = configuration,
): OrganisationReadRepository {
  return {
    getPublishedProfile: vi.fn().mockResolvedValue(profileValue),
    getPublishedConfiguration: vi.fn().mockResolvedValue(configurationValue),
  };
}

describe("getPublicOrganisationExperience", () => {
  it("returns only explicitly allowlisted organisation fields", async () => {
    const result = await getPublicOrganisationExperience(createRepository());

    expect(result?.organisation).toEqual({
      name: "TGG HUB",
      slug: "tgg-hub",
      tagline: "Independent by design. Connected by purpose.",
      summary: "An independent digital ecosystem.",
      description: "A longer organisation description.",
      aboutContent: "Public About content.",
    });
    expect(result?.organisation).not.toHaveProperty("id");
    expect(result?.organisation).not.toHaveProperty("privateNotes");
  });

  it("filters hidden configuration and orders visible sections and navigation", async () => {
    const result = await getPublicOrganisationExperience(createRepository());

    expect(result?.homepageSections).toEqual([
      { key: "intro", title: "Introduction", position: 1 },
      { key: "resources", title: "Resources", position: 2 },
    ]);
    expect(result?.navigation).toEqual([
      { label: "Resources", href: "/resources" },
    ]);
    expect(result?.footerLinks).toEqual([
      { group: "Company", label: "About", href: "/about" },
    ]);
  });

  it("does not expose internal record, media or configuration identifiers", async () => {
    const result = await getPublicOrganisationExperience(createRepository());
    const serialized = JSON.stringify(result);

    expect(serialized).not.toContain("private-record-id");
    expect(serialized).not.toContain("restricted-record-id");
    expect(serialized).not.toContain("private-media-id");
    expect(serialized).not.toContain("internalSettings");
    expect(serialized).not.toContain("organisation-1");
  });

  it("returns null when the profile is invalid", async () => {
    const repository = createRepository({ ...profile, slug: "INVALID SLUG" });
    await expect(getPublicOrganisationExperience(repository)).resolves.toBeNull();
    expect(repository.getPublishedConfiguration).not.toHaveBeenCalled();
  });

  it("fails closed when configuration is invalid or belongs to another organisation", async () => {
    await expect(
      getPublicOrganisationExperience(
        createRepository(profile, { ...configuration, organisationId: "other-org" }),
      ),
    ).resolves.toBeNull();

    await expect(
      getPublicOrganisationExperience(
        createRepository(profile, { ...configuration, navigationItems: "invalid" }),
      ),
    ).resolves.toBeNull();
  });
});
