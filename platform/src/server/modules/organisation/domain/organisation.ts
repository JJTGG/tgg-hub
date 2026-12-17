export interface OrganisationProfile {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly tagline: string;
  readonly summary: string;
  readonly description: string;
  readonly aboutContent: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface OfficialChannel {
  readonly id: string;
  readonly label: string;
  readonly href: string;
}

export interface BrandAssetReference {
  readonly id: string;
  readonly role: string;
  readonly mediaAssetId: string;
}

export interface HomepageSectionConfiguration {
  readonly key: string;
  readonly title: string;
  readonly visible: boolean;
  readonly position: number;
  readonly contentRecordIds: readonly string[];
}

export interface NavigationItemConfiguration {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly visible: boolean;
  readonly position: number;
}

export interface FooterLinkConfiguration {
  readonly id: string;
  readonly group: string;
  readonly label: string;
  readonly href: string;
  readonly visible: boolean;
  readonly position: number;
}

/**
 * Public-site configuration is kept separate from the organisation's
 * descriptive profile. It contains references and presentation controls,
 * not copied portfolio/service/resource records or arbitrary HTML.
 */
export interface OrganisationPublicConfiguration {
  readonly organisationId: string;
  readonly homepageSections: readonly HomepageSectionConfiguration[];
  readonly navigationItems: readonly NavigationItemConfiguration[];
  readonly footerLinks: readonly FooterLinkConfiguration[];
  readonly officialChannels: readonly OfficialChannel[];
  readonly brandAssets: readonly BrandAssetReference[];
  readonly updatedAt: Date;
}

export function isValidOrganisationProfile(
  value: unknown,
): value is OrganisationProfile {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmpty(value.id) &&
    isNonEmpty(value.name) &&
    isValidSlug(value.slug) &&
    isNonEmpty(value.tagline) &&
    isNonEmpty(value.summary) &&
    isNonEmpty(value.description) &&
    isNonEmpty(value.aboutContent) &&
    isValidDate(value.createdAt) &&
    isValidDate(value.updatedAt)
  );
}

export function isValidOrganisationPublicConfiguration(
  value: unknown,
): value is OrganisationPublicConfiguration {
  if (
    !isRecord(value) ||
    !isNonEmpty(value.organisationId) ||
    !isValidDate(value.updatedAt) ||
    !Array.isArray(value.homepageSections) ||
    !Array.isArray(value.navigationItems) ||
    !Array.isArray(value.footerLinks) ||
    !Array.isArray(value.officialChannels) ||
    !Array.isArray(value.brandAssets)
  ) {
    return false;
  }

  return (
    isValidHomepageSections(value.homepageSections) &&
    isValidNavigationItems(value.navigationItems) &&
    isValidFooterLinks(value.footerLinks) &&
    value.officialChannels.every(isValidOfficialChannel) &&
    value.brandAssets.every(isValidBrandAssetReference)
  );
}

function isValidHomepageSections(
  value: readonly unknown[],
): value is readonly HomepageSectionConfiguration[] {
  return (
    value.every(
      (item) =>
        isRecord(item) &&
        isNonEmpty(item.key) &&
        isNonEmpty(item.title) &&
        typeof item.visible === "boolean" &&
        isNonNegativeInteger(item.position) &&
        Array.isArray(item.contentRecordIds) &&
        item.contentRecordIds.every(isNonEmpty),
    ) && hasUniqueValues(value, "key") && hasUniqueValues(value, "position")
  );
}

function isValidNavigationItems(
  value: readonly unknown[],
): value is readonly NavigationItemConfiguration[] {
  return (
    value.every(
      (item) =>
        isRecord(item) &&
        isNonEmpty(item.id) &&
        isNonEmpty(item.label) &&
        isValidPublicHref(item.href) &&
        typeof item.visible === "boolean" &&
        isNonNegativeInteger(item.position),
    ) && hasUniqueValues(value, "id") && hasUniqueValues(value, "position")
  );
}

function isValidFooterLinks(
  value: readonly unknown[],
): value is readonly FooterLinkConfiguration[] {
  return (
    value.every(
      (item) =>
        isRecord(item) &&
        isNonEmpty(item.id) &&
        isNonEmpty(item.group) &&
        isNonEmpty(item.label) &&
        isValidPublicHref(item.href) &&
        typeof item.visible === "boolean" &&
        isNonNegativeInteger(item.position),
    ) && hasUniqueValues(value, "id")
  );
}

function isValidOfficialChannel(value: unknown): value is OfficialChannel {
  return (
    isRecord(value) &&
    isNonEmpty(value.id) &&
    isNonEmpty(value.label) &&
    isValidChannelHref(value.href)
  );
}

function isValidBrandAssetReference(
  value: unknown,
): value is BrandAssetReference {
  return (
    isRecord(value) &&
    isNonEmpty(value.id) &&
    isNonEmpty(value.role) &&
    isNonEmpty(value.mediaAssetId)
  );
}

function isValidPublicHref(value: unknown): value is string {
  if (typeof value !== "string" || value.trim().length === 0) {
    return false;
  }

  if (value.startsWith("/") && !value.startsWith("//")) {
    return !/[\\\\\u0000-\u001f]/.test(value);
  }

  return isHttpsUrl(value);
}

function isValidChannelHref(value: unknown): value is string {
  if (typeof value !== "string" || value.trim().length === 0) {
    return false;
  }

  if (value.startsWith("mailto:") || value.startsWith("tel:")) {
    return !/[\\\\\u0000-\u001f]/.test(value);
  }

  return isHttpsUrl(value);
}

function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.username.length === 0 &&
      url.password.length === 0
    );
  } catch {
    return false;
  }
}

function hasUniqueValues(
  values: readonly unknown[],
  property: string,
): boolean {
  const entries = values.map((value) =>
    isRecord(value) ? value[property] : undefined,
  );
  return entries.every(
    (entry, index) => entries.indexOf(entry) === index,
  );
}

function isValidSlug(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
  );
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return Number.isInteger(value) && typeof value === "number" && value >= 0;
}

function isValidDate(value: unknown): value is Date {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}


/** Immutable snapshot produced by one Organisation Profile save. */
export interface OrganisationProfileRevision {
  readonly id: string;
  readonly organisationId: string;
  readonly version: number;
  readonly snapshot: Omit<OrganisationProfile, "id" | "createdAt" | "updatedAt">;
  readonly createdAt: Date;
  readonly createdByAdminId: string;
}

/** Aggregate pointers are independent from the immutable revision contents. */
export interface OrganisationProfileAggregate {
  readonly organisationId: string;
  readonly version: number;
  readonly draftRevisionId: string | null;
  readonly publishedRevisionId: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** Immutable composite snapshot for all public-site presentation settings. */
export interface OrganisationConfigurationRevision {
  readonly id: string;
  readonly organisationId: string;
  readonly version: number;
  readonly snapshot: Omit<OrganisationPublicConfiguration, "updatedAt">;
  readonly createdAt: Date;
  readonly createdByAdminId: string;
}

export interface OrganisationConfigurationAggregate {
  readonly organisationId: string;
  readonly version: number;
  readonly draftRevisionId: string | null;
  readonly publishedRevisionId: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export function isValidAggregateVersion(value: unknown): value is number {
  return Number.isSafeInteger(value) && typeof value === "number" && value > 0;
}
