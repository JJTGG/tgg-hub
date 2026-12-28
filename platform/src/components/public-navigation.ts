export type PublicNavigationItem = {
  href: string;
  label: string;
  isCurrent: boolean;
};

const publicSections = [
  { href: "/", label: "Home" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/services", label: "Services" },
  { href: "/partnerships", label: "Partnerships" },
  { href: "/resources", label: "Resources" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export function getPublicNavigation(
  activePath: string,
  publishedItems?: readonly { readonly href: string; readonly label: string }[],
): PublicNavigationItem[] {
  // An explicitly empty published navigation is not a missing configuration.
  const items = publishedItems ?? publicSections;
  let markedCurrent = false;
  return items.map((item) => {
    const isCurrent = !markedCurrent && item.href === activePath;
    if (isCurrent) markedCurrent = true;
    return { href: item.href, label: item.label, isCurrent };
  });
}
