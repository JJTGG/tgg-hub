import { describe, expect, it } from "vitest";
import { getPublicNavigation } from "./public-navigation";

describe("getPublicNavigation", () => {
  it.each([
    ["/", "Home"],
    ["/portfolio", "Portfolio"],
    ["/services", "Services"],
    ["/partnerships", "Partnerships"],
    ["/resources", "Resources"],
    ["/about", "About"],
    ["/contact", "Contact"],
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
      "/about",
      "/contact",
    ]);
  });
});

describe("published navigation", () => {
  it("uses the published order and labels, not the scaffold", () => {
    expect(getPublicNavigation("/resources", [
      { href: "/resources", label: "Knowledge" },
      { href: "/", label: "Start" },
    ])).toEqual([
      { href: "/resources", label: "Knowledge", isCurrent: true },
      { href: "/", label: "Start", isCurrent: false },
    ]);
  });
  it("honours explicitly empty navigation", () => {
    expect(getPublicNavigation("/", [])).toEqual([]);
  });
  it("marks at most one duplicate destination current", () => {
    const links = [{ href: "/", label: "First" }, { href: "/", label: "Second" }];
    expect(getPublicNavigation("/", links).map((link) => link.isCurrent)).toEqual([true, false]);
  });
});
