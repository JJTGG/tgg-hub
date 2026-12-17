export const publicationStatuses = [
  "draft",
  "published",
  "unpublished",
  "archived",
] as const;

export type PublicationStatus = (typeof publicationStatuses)[number];

export interface PublicationState {
  readonly status: PublicationStatus;
  readonly publishedRevisionId: string | null;
}

/**
 * Determines whether a record is eligible for public delivery.
 *
 * The publication pointer is checked alongside the state so a malformed
 * "published" record without a published revision fails closed. Lifecycle
 * state is deliberately not part of this decision.
 */
export function isPubliclyDeliverable(state: PublicationState): boolean {
  return (
    state.status === "published" &&
    typeof state.publishedRevisionId === "string" &&
    state.publishedRevisionId.trim().length > 0
  );
}
