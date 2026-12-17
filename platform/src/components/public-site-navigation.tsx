import { getPublicNavigation } from "./public-navigation";

type PublicNavigationProps = {
  activePath: string;
  includePrinciples?: boolean;
};

export function PublicNavigation({
  activePath,
  includePrinciples = false,
}: PublicNavigationProps) {
  const navigation = getPublicNavigation(activePath);

  return (
    <nav
      aria-label="Main navigation"
      className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm font-medium text-slate-600"
    >
      {navigation.map((item) => (
        <a
          key={item.href}
          href={item.href}
          aria-current={item.isCurrent ? "page" : undefined}
          className={
            item.isCurrent
              ? "font-semibold text-blue-700"
              : "transition-colors hover:text-blue-700 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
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
