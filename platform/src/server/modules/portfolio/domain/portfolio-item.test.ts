import { describe, expect, it } from "vitest";
import {
  getPortfolioLifecycleOptions,
  parsePortfolioLifecycle,
  portfolioAttributions,
  productLifecycles,
  projectLifecycles,
} from "./portfolio-item";

describe("portfolio lifecycle vocabularies", () => {
  it("keeps Product lifecycle options distinct and stable", () => {
    expect(getPortfolioLifecycleOptions("product")).toEqual(productLifecycles);
    expect(productLifecycles).toEqual([
      "in_development",
      "early_access",
      "available",
      "maintenance",
      "paused",
      "discontinued",
    ]);
  });

  it("keeps Project lifecycle options distinct and stable", () => {
    expect(getPortfolioLifecycleOptions("project")).toEqual(projectLifecycles);
    expect(projectLifecycles).toEqual([
      "planned",
      "active",
      "paused",
      "completed",
      "archived",
    ]);
  });

  it("accepts valid Product lifecycle values", () => {
    for (const lifecycle of productLifecycles) {
      expect(parsePortfolioLifecycle("product", lifecycle)).toBe(lifecycle);
    }
  });

  it("accepts valid Project lifecycle values", () => {
    for (const lifecycle of projectLifecycles) {
      expect(parsePortfolioLifecycle("project", lifecycle)).toBe(lifecycle);
    }
  });

  it("rejects Project-only lifecycle values for Products", () => {
    expect(parsePortfolioLifecycle("product", "planned")).toBeNull();
    expect(parsePortfolioLifecycle("product", "completed")).toBeNull();
    expect(parsePortfolioLifecycle("product", "archived")).toBeNull();
  });

  it("rejects Product-only lifecycle values for Projects", () => {
    expect(parsePortfolioLifecycle("project", "in_development")).toBeNull();
    expect(parsePortfolioLifecycle("project", "early_access")).toBeNull();
    expect(parsePortfolioLifecycle("project", "maintenance")).toBeNull();
    expect(parsePortfolioLifecycle("project", "discontinued")).toBeNull();
  });

  it("rejects unknown and non-string values", () => {
    expect(parsePortfolioLifecycle("product", "launched")).toBeNull();
    expect(parsePortfolioLifecycle("project", 42)).toBeNull();
    expect(parsePortfolioLifecycle("project", null)).toBeNull();
  });

  it("exposes the approved attribution vocabulary", () => {
    expect(portfolioAttributions).toEqual([
      "owned_by_tgg_hub",
      "developed_by_tgg_hub",
      "collaborative_work",
      "contribution",
      "independent_initiative",
    ]);
  });
});
