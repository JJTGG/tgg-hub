import type { Metadata } from "next";
import { PublicSiteFooter, PublicSiteHeader, SkipToContent } from "@/src/components/public-site-chrome";
import { loadPublicOrganisationSite } from "@/src/server/modules/organisation/infrastructure/public-organisation-runtime";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title:"About",description:"Discover the purpose and approach of TGG HUB." };

export default async function AboutPage() {
  const {site}=await loadPublicOrganisationSite();
  const profile=site.organisation;
  return <><SkipToContent/><div className="public-shell">
    <PublicSiteHeader activePath="/about" site={site}/>
    <main id="main-content">
      <header className="public-page-intro"><p className="public-kicker">About TGG HUB</p><h1>{profile?.tagline || "Independent by design."}</h1><p>{profile?.summary || "TGG HUB is an independent technology organisation focused on software development, digital experiences and engineering initiatives."}</p></header>
      <section className="public-contact-grid"><div><h2>Our purpose</h2><p className="public-prose">{profile?.description || "We build software that addresses practical needs, explore new technology and create opportunities for meaningful collaboration."}</p>{profile?.aboutContent&&<p className="public-prose">{profile.aboutContent}</p>}</div>
      <div className="public-contact-panel"><p className="public-eyebrow">Our approach</p><h2>Connected by purpose.</h2><p>Our products remain independent, with their own identities and development paths. TGG HUB creates a shared place to discover the work without forcing users into a single system.</p><a className="public-text-link" href="/portfolio">Explore our work <span aria-hidden="true">↗</span></a></div></section>
      <section className="public-cta"><div><h2>Let's build something useful.</h2><p>Reach out about commercial work, collaboration or the organisation.</p></div><a className="public-action public-action-primary" href="/contact">Contact us <span aria-hidden="true">↗</span></a></section>
    </main><PublicSiteFooter site={site}/></div></>;
}
