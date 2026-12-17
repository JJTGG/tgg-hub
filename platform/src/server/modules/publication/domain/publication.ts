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
 * Validates the persisted publication state without coupling it to a
 * domain-specific lifecycle.
 *
 * A non-published record may retain its last published revision pointer for
 * history and safe editing. A published record must always identify the
 * immutable revision currently approved for public delivery.
 */
export function isValidPublicationState(
  value: unknown,
): value is PublicationState {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  const hasKnownStatus =
    typeof candidate.status === "string" &&
    publicationStatuses.some((status) => status === candidate.status);
  const hasValidRevisionPointer =
    candidate.publishedRevisionId === null ||
    (typeof candidate.publishedRevisionId === "string" &&
      candidate.publishedRevisionId.trim().length > 0);

  if (!hasKnownStatus || !hasValidRevisionPointer) {
    return false;
  }

  return (
    candidate.status !== "published" ||
    typeof candidate.publishedRevisionId === "string"
  );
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
    isValidPublicationState(state) &&
    state.status === "published" &&
    typeof state.publishedRevisionId === "string" &&
    state.publishedRevisionId.trim().length > 0
  );
}
