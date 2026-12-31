/** Reviewed public assets, copied from the original product repositories.
 * These are visual references, not publication or availability assertions.
 * Provenance is recorded in public/portfolio-media/README.md.
 */
export type PortfolioMedia = {
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
};

const media: Readonly<Record<string, PortfolioMedia>> = {
  "agore": { src: "/portfolio-media/agore.png", alt: "Official Agoré brand artwork", width: 1200, height: 630 },
  "trading-tools": { src: "/portfolio-media/trading-tools.jpg", alt: "Trading Tools public website", width: 1348, height: 926 },
  "fake-os": { src: "/portfolio-media/fake-os.jpg", alt: "Fake OS browser desktop with Calculator", width: 1363, height: 936 },
  "craftmish": { src: "/portfolio-media/craftmish.jpg", alt: "Craftmish public website", width: 1348, height: 926 },
  "auren-store": { src: "/portfolio-media/auren-store.jpg", alt: "AUREN fictional storefront demo", width: 1348, height: 926 },
  "meayu": { src: "/portfolio-media/meayu.jpg", alt: "Meayu public website", width: 1348, height: 926 },
  "cv-studio": { src: "/portfolio-media/cv-studio.jpg", alt: "CV Studio public website", width: 1348, height: 926 },
  "ludivon": { src: "/portfolio-media/ludivon.jpg", alt: "LUDIVON public website", width: 1348, height: 926 },
  "testing-ground": { src: "/portfolio-media/testing-ground.jpg", alt: "Testing Ground public website", width: 1348, height: 926 },
};

export function getPortfolioMedia(slug: string): PortfolioMedia | undefined {
  return Object.hasOwn(media, slug) ? media[slug] : undefined;
}

/** Existing public websites only; never a fallback for unpublished catalogue records. */
export const publicProductShowcase = [
  { slug: "agore", name: "Agoré", href: "https://agore.vercel.app", description: "Social communication" },
  { slug: "trading-tools", name: "Trading Tools", href: "https://trading-tools-xi.vercel.app", description: "Market research & planning" },
  { slug: "fake-os", name: "Fake OS", href: "https://jjtgg.github.io/fake-os/", description: "Browser desktop experiment" },
] as const;

export type PortfolioMediaEntry = PortfolioMedia & {readonly slug: string};
export type PublishedMediaReference = {readonly slug: string; readonly name: string};

export function listPortfolioMedia(): PortfolioMediaEntry[] {
  return Object.entries(media).map(([slug, asset]) => ({...asset, slug}));
}

/** Current catalogue references, not an access-control or storage lifecycle state. */
export function buildMediaInventory(published: readonly PublishedMediaReference[]) {
  const names = new Map(published.map(({slug, name}) => [slug, name]));
  return listPortfolioMedia().map(asset => ({
    ...asset,
    publishedName: names.get(asset.slug) ?? null,
  }));
}
