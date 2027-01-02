import type { Metadata } from "next";
import { PublicSiteFooter, PublicSiteHeader, SkipToContent } from "@/src/components/public-site-chrome";
import { loadPublicOrganisationSite } from "@/src/server/modules/organisation/infrastructure/public-organisation-runtime";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"About",description:"Learn about TGG HUB's purpose, operating model and areas of work."};
const focus=[
 {title:"Products and engineering",description:"Build and maintain independent software products, applications and infrastructure. Each initiative has its own purpose and development lifecycle."},
 {title:"Commercial work",description:"Work with clients on defined digital requirements, from websites and applications to integrations and technical consultation."},
 {title:"Research and innovation",description:"Explore engineering approaches and emerging technologies through focused experiments and technical projects."},
 {title:"Governance and administration",description:"Maintain clear organisational identity, transparent attribution and responsible handling of information."}
];
const principles=[
 {title:"Independence",description:"Products should provide value on their own. Adoption of one should not require adoption of an entire ecosystem."},
 {title:"Interoperability",description:"Connect systems where there is a meaningful practical benefit, while preserving their distinct responsibilities."},
 {title:"Privacy and accountability",description:"Treat user information with care, distinguish public information from private records, and make responsibility for published work clear."}
];
export default async function AboutPage(){
 const {site}=await loadPublicOrganisationSite();const profile=site.organisation;
 const summary=profile?.summary??"TGG HUB builds independent software products and develops digital engineering initiatives.";
 const description=profile?.description?.trim()??"";
 const about=profile?.aboutContent?.trim()??"";
 const narrative=[description,about].filter((v,i,a)=>v&&v!==summary.trim()&&a.indexOf(v)===i);
 return <><SkipToContent/><div className="public-shell"><PublicSiteHeader activePath="/about" site={site}/><main id="main-content" className="public-about-main">
 <header className="public-page-intro"><p className="public-kicker">About TGG HUB</p><h1>Independent technology, built with purpose.</h1><p>{summary}</p></header>
 {narrative.length>0&&<section className="public-section"><div className="public-section-heading"><h2>Who we are</h2></div>{narrative.map((v,i)=><p className="public-prose" key={i}>{v}</p>)}</section>}
 <section className="public-section"><div className="public-section-heading"><h2>Mission and direction</h2></div><div className="public-home-list"><article><h3>Our mission</h3><p>Build useful technology that addresses practical needs, and make it easier for people and organisations to discover, use and collaborate on that work.</p></article><article><h3>Our vision</h3><p>Develop a sustainable, independent technology ecosystem in which products and organisations can interoperate without sacrificing their autonomy.</p></article></div></section>
 <section className="public-section"><div className="public-section-heading"><h2>How we operate</h2></div><p className="public-prose">TGG HUB provides a shared organisational home for distinct product initiatives, engineering projects, commercial activities and research. Public portfolio records distinguish products from projects and identify their lifecycle and attribution.</p><div className="public-home-list">{focus.map(x=><article key={x.title}><h3>{x.title}</h3><p>{x.description}</p></article>)}</div></section>
 <section className="public-section" id="principles"><div className="public-section-heading"><h2>Our principles</h2></div><div className="public-home-list">{principles.map(x=><article key={x.title}><h3>{x.title}</h3><p>{x.description}</p></article>)}</div></section>
 <section className="public-cta"><div><h2>Connect with TGG HUB.</h2><p>Reach out about commercial work, collaboration or the organisation.</p></div><a className="public-action public-action-primary" href="/contact">Contact us <span aria-hidden="true">→</span></a></section>
 </main><PublicSiteFooter site={site}/></div></>;
}
