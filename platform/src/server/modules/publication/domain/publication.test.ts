import { describe, expect, it } from "vitest";
import {
  isPubliclyDeliverable,
  isValidPublicationState,
  type PublicationState,
} from "./publication";

describe("isValidPublicationState", () => {
  it("accepts known states and preserves a previous published pointer", () => {
    expect(
      isValidPublicationState({
        status: "draft",
        publishedRevisionId: "revision-001",
      }),
    ).toBe(true);
  });

  it("rejects unknown states and malformed revision pointers", () => {
    expect(
      isValidPublicationState({
        status: "pending",
        publishedRevisionId: null,
      }),
    ).toBe(false);
    expect(
      isValidPublicationState({
        status: "draft",
        publishedRevisionId: "   ",
      }),
    ).toBe(false);
    expect(
      isValidPublicationState({
        status: "published",
        publishedRevisionId: null,
      }),
    ).toBe(false);
  });
});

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
    const state = {
      status,
      publishedRevisionId: revisionId,
    } as PublicationState;

    expect(isPubliclyDeliverable(state)).toBe(false);
  });
});
