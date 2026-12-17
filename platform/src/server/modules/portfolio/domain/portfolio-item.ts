export const portfolioItemTypes = ["product", "project"] as const;

export type PortfolioItemType = (typeof portfolioItemTypes)[number];

export const productLifecycles = [
  "in_development",
  "early_access",
  "available",
  "maintenance",
  "paused",
  "discontinued",
] as const;

export type ProductLifecycle = (typeof productLifecycles)[number];

export const projectLifecycles = [
  "planned",
  "active",
  "paused",
  "completed",
  "archived",
] as const;

export type ProjectLifecycle = (typeof projectLifecycles)[number];

export type PortfolioLifecycle = ProductLifecycle | ProjectLifecycle;

export const portfolioAttributions = [
  "owned_by_tgg_hub",
  "developed_by_tgg_hub",
  "collaborative_work",
  "contribution",
  "independent_initiative",
] as const;

export type PortfolioAttribution = (typeof portfolioAttributions)[number];

export function getPortfolioLifecycleOptions(
  type: "product",
): readonly ProductLifecycle[];
export function getPortfolioLifecycleOptions(
  type: "project",
): readonly ProjectLifecycle[];
export function getPortfolioLifecycleOptions(
  type: PortfolioItemType,
): readonly PortfolioLifecycle[] {
  return type === "product" ? productLifecycles : projectLifecycles;
}

export function parsePortfolioLifecycle(
  type: "product",
  value: unknown,
): ProductLifecycle | null;
export function parsePortfolioLifecycle(
  type: "project",
  value: unknown,
): ProjectLifecycle | null;
export function parsePortfolioLifecycle(
  type: PortfolioItemType,
  value: unknown,
): PortfolioLifecycle | null {
  if (typeof value !== "string") {
    return null;
  }

  const options =
    type === "product" ? productLifecycles : projectLifecycles;
  return options.find((option) => option === value) ?? null;
}
