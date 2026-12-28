import type { PublicOrganisationSite } from "../server/modules/organisation/application/get-public-organisation-experience";

type BuiltInSection = "platform-areas" | "principles" | "about";
export type HomepageSection = { readonly key: BuiltInSection; readonly title: string };

const scaffoldSections: readonly HomepageSection[] = [
  { key: "platform-areas", title: "One place to discover what connects." },
  { key: "principles", title: "Connection without centralisation." },
];

/** Only supported renderers consume configuration; content references are never exposed. */
export function getPublicHomepageSections(site: PublicOrganisationSite): HomepageSection[] {
  if (!site.configuration) {
    return site.organisation
      ? [...scaffoldSections, { key: "about", title: "About" }]
      : [...scaffoldSections];
  }

  const result: HomepageSection[] = [];
  for (const section of site.configuration.homepageSections) {
    if (section.key === "platform-areas" || section.key === "principles" ||
        (section.key === "about" && site.organisation)) {
      result.push({ key: section.key, title: section.title });
    }
  }

  // Empty configuration is intentional, not a request to restore scaffold sections.
  return result;
}
