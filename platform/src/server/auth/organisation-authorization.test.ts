import { describe, expect, it } from "vitest";
import { hasOrganisationPermission } from "./organisation-authorization";

describe("Organisation administrator permissions", () => {
  it("allows Owner to manage, publish and preview at platform scope", () => {
    const grants = [{ moduleKey: "platform", role: "owner" }];
    expect(hasOrganisationPermission(grants, "manage")).toBe(true);
    expect(hasOrganisationPermission(grants, "publish")).toBe(true);
    expect(hasOrganisationPermission(grants, "preview")).toBe(true);
  });

  it("allows Administrator to manage, publish and preview the Organisation module", () => {
    const grants = [{ moduleKey: "organisation", role: "administrator" }];
    expect(hasOrganisationPermission(grants, "manage")).toBe(true);
    expect(hasOrganisationPermission(grants, "publish")).toBe(true);
    expect(hasOrganisationPermission(grants, "preview")).toBe(true);
  });

  it("allows Editor to manage drafts and preview but never publish", () => {
    const grants = [{ moduleKey: "organisation", role: "editor" }];
    expect(hasOrganisationPermission(grants, "manage")).toBe(true);
    expect(hasOrganisationPermission(grants, "publish")).toBe(false);
    expect(hasOrganisationPermission(grants, "preview")).toBe(true);
  });

  it("does not infer Organisation permissions from unrelated module grants", () => {
    const grants = [{ moduleKey: "portfolio", role: "administrator" }];
    expect(hasOrganisationPermission(grants, "manage")).toBe(false);
    expect(hasOrganisationPermission(grants, "publish")).toBe(false);
    expect(hasOrganisationPermission(grants, "preview")).toBe(false);
  });

  it("does not grant privileges to unknown roles or revoked assignments", () => {
    expect(hasOrganisationPermission([{ moduleKey: "organisation", role: "unknown" }], "manage")).toBe(false);
    expect(hasOrganisationPermission([], "publish")).toBe(false);
  });
});
