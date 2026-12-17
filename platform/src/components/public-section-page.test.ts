import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicSectionPage } from "./public-section-page";

const props = {
  eyebrow: "Partnerships",
  title: "Make collaboration clear and verifiable.",
  description: "Discover opportunities and verified relationships.",
  scope: ["Open opportunities", "Approved partner identities"],
  boundary: "Submissions do not automatically become verified relationships.",
};

describe("PublicSectionPage", () => {
  it("provides a skip link and identifies the current navigation route", () => {
    const html = renderToStaticMarkup(
      createElement(PublicSectionPage, props),
    );

    expect(html).toContain('href="#main-content"');
    expect(html).toContain('id="main-content"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('href="/partnerships"');
  });

  it("renders the approved section scope and its publication boundary", () => {
    const html = renderToStaticMarkup(
      createElement(PublicSectionPage, props),
    );

    expect(html).toContain("Open opportunities");
    expect(html).toContain("Approved partner identities");
    expect(html).toContain(
      "Submissions do not automatically become verified relationships.",
    );
  });

  it("exposes every public section in the main navigation", () => {
    const html = renderToStaticMarkup(
      createElement(PublicSectionPage, props),
    );

    for (const href of [
      "/",
      "/portfolio",
      "/services",
      "/partnerships",
      "/resources",
    ]) {
      expect(html).toContain(`href="${href}"`);
    }
  });
});
