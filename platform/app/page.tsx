import { PublicSiteFooter, PublicSiteHeader, SkipToContent } from "../src/components/public-site-chrome";
import { loadPublicOrganisationSite } from "../src/server/modules/organisation/infrastructure/public-organisation-runtime";
import { getPublicHomepageSections } from "../src/components/public-homepage-sections";
import { loadPublicPortfolio } from "../src/server/modules/portfolio/infrastructure/public-portfolio-runtime";
import { parsePortfolioQuery } from "../src/server/modules/portfolio/application/portfolio-discovery";
import { lifecycleLabel } from "../src/server/modules/portfolio/domain/portfolio-snapshot";
import { PublicProductVisual } from "../src/components/public-product-visual";
import { getPortfolioMedia } from "../src/components/portfolio-media";
import { publicContent } from "../src/server/modules/site-content/infrastructure/public-content";

export const dynamic = "force-dynamic";
const focus=[
 {title:"Independent products",description:"Software with its own purpose, identity and development path, from digital commerce to communication and specialist tools."},
 {title:"Engineering & infrastructure",description:"Application development, deployment systems and integration work, with an emphasis on maintainability and practical use."},
 {title:"Research & collaboration",description:"Experiments and technical exploration that inform our work, alongside opportunities to build with others."}
];
export default async function PlatformHome() {
 const [{site},portfolio,services,partnerships,resources]=await Promise.all([loadPublicOrganisationSite(),loadPublicPortfolio(parsePortfolioQuery({})),publicContent("service"),publicContent("partnership"),publicContent("resource")]);
 const profile=site.organisation;
 const sections=getPublicHomepageSections(site);
 const selected=[...portfolio.items.filter(x=>x.featured),...portfolio.items.filter(x=>!x.featured)].slice(0,3);
 const lead=selected.find(item=>getPortfolioMedia(item.slug));
 const secondary=selected.filter(item=>item!==lead);
 function renderWork(item:(typeof selected)[number],isLead=false){
  const media=getPortfolioMedia(item.slug);
  return <article key={item.slug} className={"public-work-card"+(isLead?" public-work-lead":"")} data-work-slug={item.slug} data-has-media={Boolean(media)}>
   {media&&<a className="public-work-image-link" href={"/portfolio/"+item.slug} aria-label={"View "+item.name}><PublicProductVisual slug={item.slug} priority={isLead}/></a>}
   <div className="public-work-copy"><div className="public-work-meta"><span>{lifecycleLabel(item.type)}</span><span>{lifecycleLabel(item.lifecycle)}</span></div><h3><a href={"/portfolio/"+item.slug}>{item.name}</a></h3><p>{item.summary}</p><a className="public-text-link" href={"/portfolio/"+item.slug}>View work <span aria-hidden="true">→</span></a></div>
  </article>;
 }
 // A resource directory that merely redirects to Portfolio is not a publication.
 const publications=resources.entries.filter(x=>!x.href?.startsWith("/portfolio")).slice(0,3);
 return <><SkipToContent/><div className="public-shell">
 <PublicSiteHeader activePath="/" site={site}/>
 <main id="main-content">
  <section className="public-hero public-intro-hero">
   <div className="public-hero-copy">
    <p className="public-kicker">TGG HUB · Independent technology</p>
    <h1>{profile?.tagline || "Independent by design. Connected by purpose."}</h1>
    <p className="public-hero-summary">{profile?.summary || "We build independent software products, explore new technology and collaborate on useful digital experiences."}</p>
    <div className="public-hero-actions"><a href="/portfolio" className="public-action public-action-primary">Explore our work <span aria-hidden="true">→</span></a><a href="/contact" className="public-action public-action-outline">Get in touch <span aria-hidden="true">↗</span></a></div>
   </div>
   <div className="public-focus-panel"><h2>What we do</h2>{focus.map(x=><article key={x.title}><h3>{x.title}</h3><p>{x.description}</p></article>)}</div>
  </section>
  {sections.map(section=>{
   if(section.key==="platform-areas")return <div key={section.key} id="platform-areas">
    {selected.length>0&&<section className="public-section public-selected"><div className="public-section-heading"><h2>Selected work</h2><a href="/portfolio" className="public-text-link">View portfolio <span aria-hidden="true">→</span></a></div>
     <div className={lead?"public-selected-layout":"public-work-grid"}>
      {lead&&renderWork(lead,true)}
      {lead?<div className="public-selected-secondary">{secondary.map(item=>renderWork(item))}</div>:secondary.map(item=>renderWork(item))}
     </div></section>}
    {services.entries.length>0&&<section className="public-section public-home-services"><div className="public-section-heading"><h2>Engineering services</h2><a href="/services" className="public-text-link">All services <span aria-hidden="true">→</span></a></div><p className="public-prose">We start with the problem and desired outcome before agreeing scope, delivery and commercial terms.</p><div className="public-home-list">{services.entries.map(x=><article key={x.slug}><h3><a href={"/services/"+x.slug}>{x.title}</a></h3><p>{x.description}</p></article>)}</div></section>}
    {partnerships.entries.length>0&&<section className="public-section public-home-partnerships"><div className="public-section-heading"><h2>Work together</h2><a href="/partnerships" className="public-text-link">Collaboration opportunities <span aria-hidden="true">→</span></a></div><p className="public-prose">We welcome proposals with a defined objective and complementary capabilities. An opportunity is not an existing partnership.</p><div className="public-home-list">{partnerships.entries.map(x=><article key={x.slug}><h3><a href={"/partnerships/"+x.slug}>{x.title}</a></h3><p>{x.description}</p></article>)}</div></section>}
    {publications.length>0&&<section className="public-section public-home-publications"><div className="public-section-heading"><h2>Research and publications</h2><a href="/resources" className="public-text-link">Resource library <span aria-hidden="true">→</span></a></div><div className="public-home-list">{publications.map(x=><article key={x.slug}><h3><a href={"/resources/"+x.slug}>{x.title}</a></h3><p>{x.description}</p></article>)}</div></section>}
   </div>;
   if(section.key==="principles")return <section key={section.key} id="principles" className="public-editorial"><div><p className="public-eyebrow">Our approach</p><h2>{section.title}</h2></div><div><p>Products should solve problems independently. Interoperability should be purposeful, not a requirement to adopt an entire ecosystem. Privacy and clear ownership guide the connections we build.</p><a className="public-text-link" href="/about">Our principles <span aria-hidden="true">→</span></a></div></section>;
   if(section.key==="about"&&profile)return <section key={section.key} id="about" className="public-section"><div className="public-section-heading"><h2>{section.title}</h2><a href="/about" className="public-text-link">Organisation profile <span aria-hidden="true">→</span></a></div><p className="public-prose">Discover how TGG HUB brings independent products, commercial engineering, research and governance together under one organisational identity.</p></section>;
   return null;
  })}
  <section className="public-cta"><div><h2>Have something to build?</h2><p>Tell us about your idea, project or collaboration.</p></div><a href="/contact" className="public-action public-action-primary">Start a conversation <span aria-hidden="true">→</span></a></section>
 </main><PublicSiteFooter site={site}/>
 </div></>;
}
