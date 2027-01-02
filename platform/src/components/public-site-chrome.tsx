import type { PublicOrganisationSite } from "../server/modules/organisation/application/get-public-organisation-experience";
import { AppearanceControl } from "./appearance";
import { PublicNavigation } from "./public-site-navigation";
import { getPublicNavigation } from "./public-navigation";
import { buildFooterGroups } from "./public-footer-links";

type PublicSiteHeaderProps = { activePath: string; includePrinciples?: boolean; site?: PublicOrganisationSite };

export function SkipToContent() {
  return <a href="#main-content" className="sr-only z-50 bg-blue-700 px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to main content</a>;
}

export function PublicSiteHeader({activePath,includePrinciples=false,site}:PublicSiteHeaderProps) {
  const name = site?.organisation?.name ?? "TGG HUB";
  return <header className="public-header">
    <a href="/" aria-label={name + " home"} className="public-brand">
      <img className="brand-on-light" src="/brand/tgg-hub-lockup-light.svg" alt={name} width="1200" height="360"/><img className="brand-on-dark" src="/brand/tgg-hub-lockup-dark.svg" alt={name} width="1200" height="360"/>
    </a>
    <PublicNavigation activePath={activePath} includePrinciples={includePrinciples} publishedItems={site?.configuration?.navigation}/>
  </header>;
}

export function PublicSiteFooter({site}:{readonly site?:PublicOrganisationSite}) {
  const name = site?.organisation?.name ?? "TGG HUB";
  const links = site?.configuration?.footerLinks ?? [];
  const channels = site?.configuration?.officialChannels ?? [];

  const navigation = getPublicNavigation("",site?.configuration?.navigation);
  const groups=buildFooterGroups(navigation,links,channels);
  return <footer className="public-footer">
    <div className="public-footer-main">
      <div>
        <a href="/" aria-label={name + " home"} className="public-footer-brand"><img src="/brand/tgg-hub-lockup-dark.svg" alt={name} width="1200" height="360"/></a>
        <p>{site?.organisation?.tagline ?? "Independent by design. Connected by purpose."}</p>
      </div>
      {groups.map(group=><nav key={group.title} aria-label={group.title}><h2>{group.title}</h2><ul>{group.links.map(link=><li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul></nav>)}
    </div>
    <div className="public-footer-bottom"><AppearanceControl/><span>© {new Date().getUTCFullYear()} {name}</span></div>
  </footer>;
}
