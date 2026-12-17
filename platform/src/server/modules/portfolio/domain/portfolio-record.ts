import {
  isValidPublicationState,
  type PublicationState,
} from "../../publication/domain/publication";
import {
  parsePortfolioLifecycle,
  type PortfolioAttribution,
  type PortfolioItemType,
  type PortfolioLifecycle,
} from "./portfolio-item";

export interface PortfolioItemIdentity {
  readonly id: string;
  readonly type: PortfolioItemType;
  readonly name: string;
  readonly slug: string;
  readonly summary: string;
  readonly description: string;
  readonly attribution: PortfolioAttribution;
  readonly lifecycle: PortfolioLifecycle;
  readonly publication: PublicationState;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface ProductDetails {
  readonly problemAddressed: string;
  readonly capabilities: readonly string[];
  readonly availability: string;
  readonly accessLinks: readonly string[];
  readonly documentation: readonly string[];
  readonly support: readonly string[];
  readonly releaseInformation: string;
}

export interface ProjectDetails {
  readonly background: string;
  readonly objectives: readonly string[];
  readonly scope: string;
  readonly tggHubRole: string;
  readonly technologies: readonly string[];
  readonly implementation: string;
  readonly demonstratedFunctionality: string;
  readonly outcomes: string;
  readonly evidence: readonly string[];
}

export interface PortfolioClassificationAssociation {
  readonly portfolioItemId: string;
  readonly classificationId: string;
}

/**
 * A relationship is explicitly typed, but its controlled vocabulary remains
 * open until the approved physical-schema decision defines its registry.
 */
export interface PortfolioContentRelationship {
  readonly sourceRecordId: string;
  readonly targetRecordId: string;
  readonly relationshipType: string;
}

export function isValidPortfolioItemIdentity(
  value: PortfolioItemIdentity,
): boolean {
  if (
    !isNonEmpty(value.id) ||
    !isNonEmpty(value.name) ||
    !isNonEmpty(value.slug) ||
    !isNonEmpty(value.summary) ||
    !isNonEmpty(value.description) ||
    !isNonEmpty(value.attribution) ||
    !isValidPublicationState(value.publication)
  ) {
    return false;
  }

  const lifecycleIsValid =
    value.type === "product"
      ? parsePortfolioLifecycle("product", value.lifecycle) !== null
      : value.type === "project"
        ? parsePortfolioLifecycle("project", value.lifecycle) !== null
        : false;

  if (!lifecycleIsValid) {
    return false;
  }

  return (
    value.createdAt instanceof Date &&
    !Number.isNaN(value.createdAt.getTime()) &&
    value.updatedAt instanceof Date &&
    !Number.isNaN(value.updatedAt.getTime())
  );
}

export function isValidPortfolioClassificationAssociation(
  value: PortfolioClassificationAssociation,
): boolean {
  return (
    isNonEmpty(value.portfolioItemId) &&
    isNonEmpty(value.classificationId)
  );
}

export function isValidPortfolioContentRelationship(
  value: PortfolioContentRelationship,
): boolean {
  return (
    isNonEmpty(value.sourceRecordId) &&
    isNonEmpty(value.targetRecordId) &&
    isNonEmpty(value.relationshipType) &&
    value.sourceRecordId !== value.targetRecordId
  );
}

function isNonEmpty(value: string): boolean {
  return value.trim().length > 0;
}
