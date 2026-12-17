import { describe, expect, it } from "vitest";
import {
  isPubliclyDeliverable,
  type PublicationState,
} from "./publication";

describe("isPubliclyDeliverable", () => {
  it("allows a published record with a published revision", () => {
    const state: PublicationState = {
      status: "published",
      publishedRevisionId: "revision-001",
    };

    expect(isPubliclyDeliverable(state)).toBe(true);
  });

  it.each([
    ["draft", "revision-001"],
    ["unpublished", "revision-001"],
    ["archived", "revision-001"],
    ["published", null],
    ["published", ""],
    ["published", "   "],
  ] as const)("rejects %s with revision pointer %s", (status, revisionId) => {
    const state: PublicationState = {
      status,
      publishedRevisionId: revisionId,
    };

    expect(isPubliclyDeliverable(state)).toBe(false);
  });
});
