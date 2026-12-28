import type { PublicOrganisationSite } from "../server/modules/organisation/application/get-public-organisation-experience";
import { PublicNavigation } from "./public-site-navigation";

type PublicSiteHeaderProps = {
  activePath: string;
  includePrinciples?: boolean;
  site?: PublicOrganisationSite;
};

export function SkipToContent() {
  return (
    <a
      href="#main-content"
      className="sr-only z-50 rounded-md bg-blue-700 px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:outline-2 focus:outline-offset-4 focus:outline-blue-700"
    >
      Skip to main content
    </a>
  );
}

export function PublicSiteHeader({
  activePath,
  includePrinciples = false,
  site,
}: PublicSiteHeaderProps) {
  const name = site?.organisation?.name ?? "TGG HUB";
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 py-6 md:min-h-24">
      <a href="/" aria-label={`${name} home`} className="block w-40 shrink-0 sm:w-52">
        <img
          src="/brand/tgg-hub-lockup-light.svg"
          alt={name}
          className="h-auto w-full"
          width="1200"
          height="360"
        />
      </a>
      <div className="order-3 w-full md:order-none md:w-auto">
        <PublicNavigation activePath={activePath} includePrinciples={includePrinciples} publishedItems={site?.configuration?.navigation} />
      </div>
      <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-blue-600" />
        In development
      </span>
    </header>
  );
}

export function PublicSiteFooter({ site }: { readonly site?: PublicOrganisationSite }) {
  const name = site?.organisation?.name ?? "TGG HUB";
  const links = site?.configuration?.footerLinks ?? [];
  const channels = site?.configuration?.officialChannels ?? [];
  const groups = [...new Set(links.map((link) => link.group))];
  return (
    <footer className="border-t border-slate-200 py-8">
      {groups.length || channels.length ? (
        <div className="mb-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map((group) => (
            <nav key={group} aria-label={group}>
              <h2 className="text-sm font-semibold text-slate-950">{group}</h2>
              <ul className="mt-3 space-y-2">
                {links.filter((link) => link.group === group).map((link, index) => (
                  <li key={`${index}:${link.href}`}><a href={link.href} className="break-words text-sm text-slate-600 hover:text-blue-700">{link.label}</a></li>
                ))}
              </ul>
            </nav>
          ))}
          {channels.length > 0 ? (
            <nav aria-label="Official channels">
              <h2 className="text-sm font-semibold text-slate-950">Official channels</h2>
              <ul className="mt-3 space-y-2">
                {channels.map((channel, index) => (
                  <li key={`${index}:${channel.href}`}><a href={channel.href} className="break-words text-sm text-slate-600 hover:text-blue-700">{channel.label}</a></li>
                ))}
              </ul>
            </nav>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
      <a href="/" aria-label={`${name} home`} className="block w-36">
        <img
          src="/brand/tgg-hub-lockup-light.svg"
          alt={name}
          className="h-auto w-full"
          width="1200"
          height="360"
        />
      </a>
      <p className="max-w-md text-xs leading-6 text-slate-500 sm:text-right">
        {site?.organisation?.tagline ?? "Independent products. Shared purpose. No forced lock-in."}
        <span className="block">Platform preview · Development environment</span>
      </p>
      </div>
    </footer>
  );
}
