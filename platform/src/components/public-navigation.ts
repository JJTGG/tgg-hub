export type PublicNavigationItem = {
  href: string;
  label: string;
  isCurrent: boolean;
};

const publicSections = [
  { href: "/", label: "Overview" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/services", label: "Services" },
  { href: "/partnerships", label: "Partnerships" },
  { href: "/resources", label: "Resources" },
] as const;

export function getPublicNavigation(
  activePath: string,
): PublicNavigationItem[] {
  return publicSections.map((item) => ({
    ...item,
    isCurrent: item.href === activePath,
  }));
}
