import {
  isValidOrganisationProfile,
  isValidOrganisationPublicConfiguration,
  type OrganisationProfile,
  type OrganisationPublicConfiguration,
} from "../domain/organisation";

export interface OrganisationReadRepository {
  /** Must resolve only the revision referenced by the profile published pointer. */
  getPublishedProfile(): Promise<unknown>;
  /** Must resolve only the revision referenced by the configuration published pointer. */
  getPublishedConfiguration(organisationId: string): Promise<unknown>;
}

export interface PublicOrganisationExperience {
  readonly organisation: Pick<
    OrganisationProfile,
    | "name"
    | "slug"
    | "tagline"
    | "summary"
    | "description"
    | "aboutContent"
  >;
  readonly homepageSections: readonly {
    readonly key: string;
    readonly title: string;
    readonly position: number;
  }[];
  readonly navigation: readonly {
    readonly label: string;
    readonly href: string;
  }[];
  readonly footerLinks: readonly {
    readonly group: string;
    readonly label: string;
    readonly href: string;
  }[];
  readonly officialChannels: readonly {
    readonly label: string;
    readonly href: string;
  }[];
}

export type PublicOrganisationProfile = PublicOrganisationExperience["organisation"];
export type PublicOrganisationConfiguration = Omit<PublicOrganisationExperience, "organisation">;

/** The two published pointers are independent; neither requires the other. */
export interface PublicOrganisationSite {
  readonly organisation: PublicOrganisationProfile | null;
  readonly configuration: PublicOrganisationConfiguration | null;
}

export interface OrganisationSiteReadRepository extends OrganisationReadRepository {
  /** Resolves the stable organisation identity, never a draft pointer. */
  getOrganisationId(): Promise<string | null>;
}

export async function getPublicOrganisationSite(
  repository: OrganisationSiteReadRepository,
): Promise<PublicOrganisationSite> {
  const organisationId = await repository.getOrganisationId();
  if (!organisationId) return { organisation: null, configuration: null };

  const profile = await repository.getPublishedProfile();
  const configuration = await repository.getPublishedConfiguration(organisationId);

  return {
    organisation: isValidOrganisationProfile(profile) && profile.id === organisationId
      ? projectPublicProfile(profile)
      : null,
    configuration: isValidOrganisationPublicConfiguration(configuration) &&
        configuration.organisationId === organisationId
      ? projectPublicConfiguration(configuration)
      : null,
  };
}

export async function getPublicOrganisationExperience(
  repository: OrganisationReadRepository,
): Promise<PublicOrganisationExperience | null> {
  const profileValue = await repository.getPublishedProfile();

  if (!isValidOrganisationProfile(profileValue)) {
    return null;
  }

  const configurationValue = await repository.getPublishedConfiguration(
    profileValue.id,
  );

  if (
    !isValidOrganisationPublicConfiguration(configurationValue) ||
    configurationValue.organisationId !== profileValue.id
  ) {
    return null;
  }

  return projectPublicOrganisationExperience(profileValue, configurationValue);
}

function projectPublicOrganisationExperience(
  profile: OrganisationProfile,
  configuration: OrganisationPublicConfiguration,
): PublicOrganisationExperience {
  return {
    organisation: projectPublicProfile(profile),
    ...projectPublicConfiguration(configuration),
  };
}

function projectPublicProfile(profile: OrganisationProfile): PublicOrganisationProfile {
  return {
    name: profile.name,
    slug: profile.slug,
    tagline: profile.tagline,
    summary: profile.summary,
    description: profile.description,
    aboutContent: profile.aboutContent,
  };
}

function projectPublicConfiguration(
  configuration: OrganisationPublicConfiguration,
): PublicOrganisationConfiguration {
  return {
    homepageSections: configuration.homepageSections
      .filter((section) => section.visible)
      .toSorted((left, right) => left.position - right.position)
      .map(({ key, title, position }) => ({ key, title, position })),
    navigation: configuration.navigationItems
      .filter((item) => item.visible)
      .toSorted((left, right) => left.position - right.position)
      .map(({ label, href }) => ({ label, href })),
    footerLinks: configuration.footerLinks
      .filter((link) => link.visible)
      .toSorted(
        (left, right) =>
          left.group.localeCompare(right.group) ||
          left.position - right.position,
      )
      .map(({ group, label, href }) => ({ group, label, href })),
    officialChannels: configuration.officialChannels.map(
      ({ label, href }) => ({ label, href }),
    ),
  };
}
