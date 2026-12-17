import { describe, expect, it } from "vitest";
import {
  isValidPortfolioClassificationAssociation,
  isValidPortfolioContentRelationship,
  isValidPortfolioItemIdentity,
  type PortfolioItemIdentity,
} from "./portfolio-record";

const validProduct: PortfolioItemIdentity = {
  id: "portfolio-1",
  type: "product",
  name: "Example Product",
  slug: "example-product",
  summary: "A concise summary.",
  description: "A fuller description.",
  attribution: "owned_by_tgg_hub",
  lifecycle: "available",
  publication: {
    status: "published",
    publishedRevisionId: "revision-1",
  },
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
};

describe("Portfolio item identity", () => {
  it("accepts a valid Product identity", () => {
    expect(isValidPortfolioItemIdentity(validProduct)).toBe(true);
  });

  it("rejects a lifecycle that belongs to the other item type", () => {
    expect(
      isValidPortfolioItemIdentity({
        ...validProduct,
        lifecycle: "planned",
      }),
    ).toBe(false);
  });

  it("does not couple lifecycle to publication state", () => {
    expect(
      isValidPortfolioItemIdentity({
        ...validProduct,
        lifecycle: "discontinued",
        publication: {
          status: "published",
          publishedRevisionId: "revision-1",
        },
      }),
    ).toBe(true);
  });

  it("rejects invalid publication states", () => {
    expect(
      isValidPortfolioItemIdentity({
        ...validProduct,
        publication: {
          status: "published",
          publishedRevisionId: null,
        },
      }),
    ).toBe(false);
    expect(
      isValidPortfolioItemIdentity({
        ...validProduct,
        publication: {
          status: "pending",
          publishedRevisionId: null,
        } as unknown as PortfolioItemIdentity["publication"],
      }),
    ).toBe(false);
  });

  it("rejects missing identity fields and invalid timestamps", () => {
    expect(
      isValidPortfolioItemIdentity({ ...validProduct, slug: "  " }),
    ).toBe(false);
    expect(
      isValidPortfolioItemIdentity({
        ...validProduct,
        createdAt: new Date("invalid"),
      }),
    ).toBe(false);
  });
});

describe("Portfolio classification associations", () => {
  it("requires both authoritative record identifiers", () => {
    expect(
      isValidPortfolioClassificationAssociation({
        portfolioItemId: "portfolio-1",
        classificationId: "classification-1",
      }),
    ).toBe(true);
    expect(
      isValidPortfolioClassificationAssociation({
        portfolioItemId: " ",
        classificationId: "classification-1",
      }),
    ).toBe(false);
  });
});

describe("Portfolio content relationships", () => {
  it("requires distinct endpoints and a non-empty relationship type", () => {
    expect(
      isValidPortfolioContentRelationship({
        sourceRecordId: "project-1",
        targetRecordId: "product-1",
        relationshipType: "produced",
      }),
    ).toBe(true);
    expect(
      isValidPortfolioContentRelationship({
        sourceRecordId: "project-1",
        targetRecordId: "project-1",
        relationshipType: "builds_upon",
      }),
    ).toBe(false);
    expect(
      isValidPortfolioContentRelationship({
        sourceRecordId: "project-1",
        targetRecordId: "product-1",
        relationshipType: " ",
      }),
    ).toBe(false);
  });
});
