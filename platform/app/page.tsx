import { PublicSiteFooter, PublicSiteHeader, SkipToContent } from "../src/components/public-site-chrome";
import { loadPublicOrganisationSite } from "../src/server/modules/organisation/infrastructure/public-organisation-runtime";
import { getPublicHomepageSections } from "../src/components/public-homepage-sections";
import { loadPublicPortfolio } from "../src/server/modules/portfolio/infrastructure/public-portfolio-runtime";
import { parsePortfolioQuery } from "../src/server/modules/portfolio/application/portfolio-discovery";
import { lifecycleLabel } from "../src/server/modules/portfolio/domain/portfolio-snapshot";

export const dynamic = "force-dynamic";

const areas = [
  { href:"/portfolio", title:"Products & projects", description:"Explore our software products, experiments and engineering work." },
  { href:"/services", title:"Services", description:"Discuss websites, applications and digital engineering with us." },
  { href:"/partnerships", title:"Collaboration", description:"Explore opportunities to build together." },
  { href:"/resources", title:"Resources", description:"Find documentation, guides and published technical material." },
];

export default async function PlatformHome() {
  const [{site},portfolio] = await Promise.all([
    loadPublicOrganisationSite(),loadPublicPortfolio(parsePortfolioQuery({})),
  ]);
  const profile = site.organisation;
  const sections = getPublicHomepageSections(site);
  const featured = portfolio.items.filter(item=>item.featured).slice(0,3);
  const selected = featured.length ? featured : portfolio.items.slice(0,3);
  return <><SkipToContent/><div className="public-shell">
    <PublicSiteHeader activePath="/" site={site}/>
    <main id="main-content">
      <section className="public-hero">
        <div className="public-hero-copy">
          <p className="public-eyebrow">Technology · Engineering · Independent products</p>
          <h1>{profile?.tagline || <>Independent by design.<br/><span>Connected by purpose.</span></>}</h1>
          <p className="public-hero-summary">{profile?.summary || "TGG HUB is an independent technology organisation building software, exploring new ideas and collaborating on digital solutions."}</p>
          <div className="public-hero-actions"><a href="/portfolio" className="public-action public-action-primary">Explore our work <span aria-hidden="true">↗</span></a><a href="/contact" className="public-action public-action-outline">Get in touch <span aria-hidden="true">↗</span></a></div>
        </div>
        <div className="public-hero-art" aria-hidden="true">
          <div className="public-art-frame"><img src="/brand/tgg-hub-mark.svg" alt="" width="256" height="256"/></div>
          <div className="public-art-caption">TGG HUB<span>Independent technology organisation</span></div>
        </div>
      </section>
      {sections.map(section=>{
        if(section.key==="platform-areas") return <div key={section.key}>
          <section className="public-section public-selected">
        <div className="public-section-heading"><div><p className="public-kicker">Our work</p><h2>{selected.length?"Selected work":"Explore our work"}</h2></div><a href="/portfolio" className="public-text-link">View portfolio <span aria-hidden="true">↗</span></a></div>
        {selected.length ? <div className="public-work-grid">{selected.map(item=><article key={item.slug} className="public-work-card">
          <div className="public-work-meta"><span>{lifecycleLabel(item.type)}</span><span>{lifecycleLabel(item.lifecycle)}</span></div>
          <h3><a href={"/portfolio/"+item.slug}>{item.name}</a></h3><p>{item.summary}</p><a className="public-text-link" href={"/portfolio/"+item.slug}>Explore <span aria-hidden="true">↗</span></a>
        </article>)}</div> : <p className="public-muted">Our portfolio is where published products and projects will be available. Explore the catalogue for updates.</p>}
          </section>
        <section id="platform-areas" className="public-section">
          <div className="public-section-heading"><h2>{section.title}</h2></div>
          <div className="public-area-grid">{areas.map(area=><a className="public-area" href={area.href} key={area.href}><div><h3>{area.title}</h3><p>{area.description}</p></div><span aria-hidden="true">↗</span></a>)}</div>
        </section></div>;
        if(section.key==="principles") return <section key={section.key} id="principles" className="public-editorial">
          <div><p className="public-eyebrow">Our approach</p><h2>{section.title}</h2></div>
          <div><p>We believe useful technology should stand on its own. We build independent products and seek meaningful connections between them, without making anyone dependent on an entire ecosystem.</p><a className="public-text-link" href="/about">About TGG HUB <span aria-hidden="true">↗</span></a></div>
        </section>;
        if(section.key==="about"&&profile) return <section key={section.key} id="about" className="public-section"><div className="public-section-heading"><h2>{section.title}</h2></div><p className="public-prose">{profile.description}</p><a href="/about" className="public-text-link">Read our story <span aria-hidden="true">↗</span></a></section>;
        return null;
      })}
      <section className="public-cta"><div><h2>Have something to build?</h2><p>Tell us about your idea, project or collaboration.</p></div><a href="/contact" className="public-action public-action-primary">Start a conversation <span aria-hidden="true">↗</span></a></section>
    </main><PublicSiteFooter site={site}/>
  </div></>;
}
