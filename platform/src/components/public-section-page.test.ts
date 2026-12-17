import { describe, expect, it } from "vitest";
import { getPublicNavigation } from "./public-navigation";

describe("getPublicNavigation", () => {
  it("marks exactly the current section as the current page", () => {
    const navigation = getPublicNavigation("/partnerships");

    expect(navigation.find((item) => item.href === "/partnerships")?.isCurrent).toBe(true);
    expect(navigation.filter((item) => item.isCurrent)).toHaveLength(1);
    expect(navigation.find((item) => item.href === "/portfolio")?.isCurrent).toBe(false);
  });

  it("includes every approved public section", () => {
    const navigation = getPublicNavigation("/");
    expect(navigation.map((item) => item.href)).toEqual([
      "/",
      "/portfolio",
      "/services",
      "/partnerships",
      "/resources",
    ]);
  });
});
