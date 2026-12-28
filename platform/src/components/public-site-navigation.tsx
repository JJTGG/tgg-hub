import { getPublicNavigation } from "./public-navigation";

type PublicNavigationProps = {
  activePath: string;
  includePrinciples?: boolean;
  publishedItems?: readonly { readonly href: string; readonly label: string }[];
};

export function PublicNavigation({
  activePath,
  includePrinciples = false,
  publishedItems,
}: PublicNavigationProps) {
  const navigation = getPublicNavigation(activePath, publishedItems);

  if (navigation.length === 0 && !includePrinciples) return null;

  return (
    <nav
      aria-label="Main navigation"
      className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm font-medium text-slate-600"
    >
      {navigation.map((item, index) => (
        <a
          key={`${index}:${item.href}`}
          href={item.href}
          aria-current={item.isCurrent ? "page" : undefined}
          className={
            item.isCurrent
              ? "font-semibold text-blue-700"
              : "transition-colors hover:text-blue-700"
          }
        >
          {item.label}
        </a>
      ))}
      {includePrinciples ? (
        <a
          href="#principles"
          className="transition-colors hover:text-blue-700 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
        >
          Principles
        </a>
      ) : null}
    </nav>
  );
}
