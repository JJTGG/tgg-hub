import { PublicSiteFooter, PublicSiteHeader, SkipToContent } from "../src/components/public-site-chrome";
import { loadPublicOrganisationSite } from "../src/server/modules/organisation/infrastructure/public-organisation-runtime";
import { getPublicHomepageSections } from "../src/components/public-homepage-sections";
import { loadPublicPortfolio,loadPublicShowcase } from "../src/server/modules/portfolio/infrastructure/public-portfolio-runtime";
import { parsePortfolioQuery } from "../src/server/modules/portfolio/application/portfolio-discovery";
import { lifecycleLabel } from "../src/server/modules/portfolio/domain/portfolio-snapshot";
import { PublicProductVisual } from "../src/components/public-product-visual";
import { getPortfolioMedia, publicProductShowcase } from "../src/components/portfolio-media";

export const dynamic = "force-dynamic";

const areas = [
  { href:"/portfolio", title:"Products & projects", description:"Independent software, experiments and engineering work." },
  { href:"/services", title:"Services", description:"Websites, applications and digital engineering." },
  { href:"/partnerships", title:"Partnerships", description:"Collaborate on technology, integrations and new ideas." },
  { href:"/resources", title:"Resources", description:"Documentation, guides and technical material." },
];

function ProductShowcase({published}:{published:readonly {slug:string;name:string}[]}){
  const eligible=publicProductShowcase.flatMap(item=>{const match=published.find(p=>p.slug===item.slug);return match?[{...item,name:match.name}]:[];});
  if(!eligible.length)return null;
  return <div className="public-showcase" aria-label="Examples of existing public websites">
    {eligible.map((item,index)=><a className={"public-showcase-item showcase-"+item.slug} href={item.href} key={item.slug}>
      <PublicProductVisual slug={item.slug} priority={index===0}/>
      <div className="public-showcase-caption"><div><strong>{item.name}</strong><span>{item.description}</span></div><span className="public-arrow" aria-hidden="true">↗</span></div>
    </a>)}
  </div>;
}

export default async function PlatformHome() {
  const [{site},portfolio,showcase] = await Promise.all([
    loadPublicOrganisationSite(),loadPublicPortfolio(parsePortfolioQuery({})),loadPublicShowcase(publicProductShowcase.map(item=>item.slug)),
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
          <p className="public-kicker">Independent technology ecosystem</p>
          <h1>{profile?.tagline || <>Independent by design.<br/><span>Connected by purpose.</span></>}</h1>
          <p className="public-hero-summary">{profile?.summary || "We build independent software products, explore new technology and collaborate on digital experiences that solve real problems."}</p>
          <div className="public-hero-actions"><a href="/portfolio" className="public-action public-action-primary">Explore our work <span aria-hidden="true">→</span></a><a href="/contact" className="public-action public-action-outline">Get in touch <span aria-hidden="true">↗</span></a></div>
        </div>
        <ProductShowcase published={showcase}/>
      </section>
      {sections.map(section=>{
        if(section.key==="platform-areas") return <div key={section.key}>
          {selected.length>0&&<section className="public-section public-selected">
            <div className="public-section-heading"><h2>Selected work</h2><a href="/portfolio" className="public-text-link">View portfolio <span aria-hidden="true">→</span></a></div>
            <div className="public-work-grid">{selected.map(item=><article key={item.slug} className="public-work-card">
              {getPortfolioMedia(item.slug)&&<a className="public-work-image-link" href={"/portfolio/"+item.slug} aria-label={"View "+item.name}><PublicProductVisual slug={item.slug}/></a>}
              <div className="public-work-copy"><div className="public-work-meta"><span>{lifecycleLabel(item.type)}</span><span>{lifecycleLabel(item.lifecycle)}</span></div>
              <h3><a href={"/portfolio/"+item.slug}>{item.name}</a></h3><p>{item.summary}</p><a className="public-text-link" href={"/portfolio/"+item.slug}>Explore <span aria-hidden="true">→</span></a></div>
            </article>)}</div>
          </section>}
          <section id="platform-areas" className="public-section public-discover">
            <div className="public-section-heading"><h2>{section.title}</h2></div>
            <div className="public-area-grid">{areas.map(area=><a className="public-area" href={area.href} key={area.href}><div><h3>{area.title}</h3><p>{area.description}</p></div><span className="public-arrow" aria-hidden="true">↗</span></a>)}</div>
          </section></div>;
        if(section.key==="principles") return <section key={section.key} id="principles" className="public-editorial">
          <div><p className="public-eyebrow">Our approach</p><h2>{section.title}</h2></div>
          <div><p>Useful technology should stand on its own. We build independent products and seek meaningful connections between them, without making anyone dependent on an entire ecosystem.</p><a className="public-text-link" href="/about">About TGG HUB <span aria-hidden="true">→</span></a></div>
        </section>;
        if(section.key==="about"&&profile) return <section key={section.key} id="about" className="public-section"><div className="public-section-heading"><h2>{section.title}</h2></div><p className="public-prose">{profile.description}</p><a href="/about" className="public-text-link">Read our story <span aria-hidden="true">→</span></a></section>;
        return null;
      })}
      <section className="public-cta"><div><h2>Have something to build?</h2><p>Tell us about your idea, project or collaboration.</p></div><a href="/contact" className="public-action public-action-primary">Start a conversation <span aria-hidden="true">→</span></a></section>
    </main><PublicSiteFooter site={site}/>
  </div></>;
}
