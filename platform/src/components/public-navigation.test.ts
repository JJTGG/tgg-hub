import { describe, expect, it } from "vitest";
import { getPublicNavigation } from "./public-navigation";

describe("getPublicNavigation", () => {
  it.each([
    ["/", "Overview"],
    ["/portfolio", "Portfolio"],
    ["/services", "Services"],
    ["/partnerships", "Partnerships"],
    ["/resources", "Resources"],
  ])("marks %s as the current page", (path) => {
    const navigation = getPublicNavigation(path);
    const current = navigation.filter((item) => item.isCurrent);

    expect(current).toHaveLength(1);
    expect(current[0]?.href).toBe(path);
  });

  it("does not mark an unknown route as current", () => {
    const navigation = getPublicNavigation("/not-a-public-section");

    expect(navigation.every((item) => !item.isCurrent)).toBe(true);
  });

  it("keeps the approved public navigation order", () => {
    expect(getPublicNavigation("/").map((item) => item.href)).toEqual([
      "/",
      "/portfolio",
      "/services",
      "/partnerships",
      "/resources",
    ]);
  });
});
