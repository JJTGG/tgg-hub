import { describe, expect, it } from "vitest";
import {
  isValidOrganisationProfile,
  isValidOrganisationPublicConfiguration,
  type OrganisationProfile,
  type OrganisationPublicConfiguration,
} from "./organisation";

const validProfile: OrganisationProfile = {
  id: "organisation-1",
  name: "TGG HUB",
  slug: "tgg-hub",
  tagline: "Independent by design. Connected by purpose.",
  summary: "An independent digital ecosystem.",
  description: "A longer organisation description.",
  aboutContent: "About content managed by the organisation.",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
};

const validConfiguration: OrganisationPublicConfiguration = {
  organisationId: "organisation-1",
  homepageSections: [
    {
      key: "intro",
      title: "Introduction",
      visible: true,
      position: 0,
      contentRecordIds: [],
    },
    {
      key: "portfolio",
      title: "Portfolio",
      visible: true,
      position: 1,
      contentRecordIds: ["portfolio-1"],
    },
  ],
  navigationItems: [
    {
      id: "nav-home",
      label: "Home",
      href: "/",
      visible: true,
      position: 0,
    },
    {
      id: "nav-portfolio",
      label: "Portfolio",
      href: "/portfolio",
      visible: true,
      position: 1,
    },
  ],
  footerLinks: [
    {
      id: "footer-privacy",
      group: "Legal",
      label: "Privacy",
      href: "/privacy",
      visible: true,
      position: 0,
    },
  ],
  officialChannels: [
    {
      id: "channel-email",
      label: "Email",
      href: "mailto:hello@example.com",
    },
    {
      id: "channel-website",
      label: "Website",
      href: "https://example.com",
    },
  ],
  brandAssets: [
    {
      id: "brand-logo",
      role: "logo",
      mediaAssetId: "media-1",
    },
  ],
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
};

describe("Organisation profile", () => {
  it("accepts a complete profile", () => {
    expect(isValidOrganisationProfile(validProfile)).toBe(true);
  });

  it("rejects invalid slugs and missing public identity fields", () => {
    expect(
      isValidOrganisationProfile({ ...validProfile, slug: "TGG HUB" }),
    ).toBe(false);
    expect(
      isValidOrganisationProfile({ ...validProfile, name: " " }),
    ).toBe(false);
  });

  it("rejects invalid timestamps", () => {
    expect(
      isValidOrganisationProfile({
        ...validProfile,
        updatedAt: new Date("invalid"),
      }),
    ).toBe(false);
  });
});

describe("Organisation public configuration", () => {
  it("accepts homepage, navigation, footer, channel and brand references", () => {
    expect(
      isValidOrganisationPublicConfiguration(validConfiguration),
    ).toBe(true);
  });

  it("rejects duplicate homepage section keys and positions", () => {
    expect(
      isValidOrganisationPublicConfiguration({
        ...validConfiguration,
        homepageSections: [
          ...validConfiguration.homepageSections,
          {
            key: "intro",
            title: "Duplicate",
            visible: true,
            position: 2,
            contentRecordIds: [],
          },
        ],
      }),
    ).toBe(false);
    expect(
      isValidOrganisationPublicConfiguration({
        ...validConfiguration,
        homepageSections: [
          ...validConfiguration.homepageSections,
          {
            key: "another",
            title: "Duplicate position",
            visible: true,
            position: 1,
            contentRecordIds: [],
          },
        ],
      }),
    ).toBe(false);
  });

  it("rejects unsafe navigation destinations", () => {
    expect(
      isValidOrganisationPublicConfiguration({
        ...validConfiguration,
        navigationItems: [
          {
            id: "unsafe",
            label: "Unsafe",
            href: "javascript:alert(1)",
            visible: true,
            position: 0,
          },
        ],
      }),
    ).toBe(false);
    expect(
      isValidOrganisationPublicConfiguration({
        ...validConfiguration,
        navigationItems: [
          {
            id: "protocol-relative",
            label: "External",
            href: "//example.com",
            visible: true,
            position: 0,
          },
        ],
      }),
    ).toBe(false);
  });

  it("allows only HTTPS external destinations for public links", () => {
    expect(
      isValidOrganisationPublicConfiguration({
        ...validConfiguration,
        footerLinks: [
          {
            id: "external",
            group: "External",
            label: "External site",
            href: "http://example.com",
            visible: true,
            position: 0,
          },
        ],
      }),
    ).toBe(false);
  });

  it("rejects invalid media references and contact channels", () => {
    expect(
      isValidOrganisationPublicConfiguration({
        ...validConfiguration,
        brandAssets: [
          { id: "brand-logo", role: "logo", mediaAssetId: " " },
        ],
      }),
    ).toBe(false);
    expect(
      isValidOrganisationPublicConfiguration({
        ...validConfiguration,
        officialChannels: [
          { id: "bad-channel", label: "Bad", href: "javascript:void(0)" },
        ],
      }),
    ).toBe(false);
  });

  it("rejects duplicate navigation identifiers and positions", () => {
    expect(
      isValidOrganisationPublicConfiguration({
        ...validConfiguration,
        navigationItems: [
          ...validConfiguration.navigationItems,
          {
            id: "nav-home",
            label: "Duplicate ID",
            href: "/duplicate",
            visible: true,
            position: 2,
          },
        ],
      }),
    ).toBe(false);
    expect(
      isValidOrganisationPublicConfiguration({
        ...validConfiguration,
        navigationItems: [
          ...validConfiguration.navigationItems,
          {
            id: "nav-another",
            label: "Duplicate position",
            href: "/another",
            visible: true,
            position: 1,
          },
        ],
      }),
    ).toBe(false);
  });
});
