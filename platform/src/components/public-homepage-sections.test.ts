import { describe, expect, it } from "vitest";
import type { PublicOrganisationSite } from "../server/modules/organisation/application/get-public-organisation-experience";
import { getPublicHomepageSections } from "./public-homepage-sections";

const organisation = {
  name: "TGG HUB", slug: "tgg-hub", tagline: "Tagline",
  summary: "Summary", description: "Description", aboutContent: "About",
};
const configuration = {
  homepageSections: [
    { key: "about", title: "Our story", position: 0 },
    { key: "future-content", title: "Unimplemented content", position: 1 },
    { key: "platform-areas", title: "Explore", position: 2 },
  ],
  navigation: [], footerLinks: [], officialChannels: [],
} satisfies NonNullable<PublicOrganisationSite["configuration"]>;

describe("getPublicHomepageSections", () => {
  it("uses the development scaffold when no configuration has been published", () => {
    expect(getPublicHomepageSections({ organisation: null, configuration: null }).map((section) => section.key))
      .toEqual(["platform-areas", "principles"]);
    expect(getPublicHomepageSections({ organisation, configuration: null }).map((section) => section.key))
      .toEqual(["platform-areas", "principles", "about"]);
  });

  it("uses the published order and titles and omits unsupported content", () => {
    expect(getPublicHomepageSections({ organisation, configuration })).toEqual([
      { key: "about", title: "Our story" },
      { key: "platform-areas", title: "Explore" },
    ]);
  });

  it("does not show About without published profile content", () => {
    expect(getPublicHomepageSections({ organisation: null, configuration })).toEqual([
      { key: "platform-areas", title: "Explore" },
    ]);
  });

  it("honours a published empty section list even when the profile is published", () => {
    expect(getPublicHomepageSections({ organisation, configuration: { ...configuration, homepageSections: [] } })).toEqual([]);
  });
});
