import type { Metadata } from "next";
import { PublicSiteFooter, PublicSiteHeader, SkipToContent } from "@/src/components/public-site-chrome";
import { loadPublicOrganisationSite } from "@/src/server/modules/organisation/infrastructure/public-organisation-runtime";

import { PublicContactForm } from "@/src/components/public-contact-form";
import { publicContactEmail as email } from "@/src/components/contact-email";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {title:"Contact",description:"Contact TGG HUB about projects, services, partnerships or general enquiries."};
const enquiries = [
  {title:"General enquiries",description:"Questions about TGG HUB or our work.",topic:"General enquiry"},
  {title:"Commercial & project enquiries",description:"Discuss a website, application or other digital project.",topic:"Commercial enquiry"},
  {title:"Partnerships",description:"Propose a collaboration, integration or joint initiative.",topic:"Partnership enquiry"},
  {title:"Technical enquiries",description:"Questions about technical work, resources or contributions.",topic:"Technical enquiry"},
  {title:"Privacy & data",description:"Raise a question or request concerning privacy.",topic:"Privacy enquiry"},
];
export default async function ContactPage(){
  const {site}=await loadPublicOrganisationSite();
  const channels=(site.configuration?.officialChannels??[]).filter(channel=>channel.href!=="mailto:"+email);
  return <><SkipToContent/><div className="public-shell"><PublicSiteHeader activePath="/contact" site={site}/>
    <main id="main-content">
      <header className="public-page-intro"><p className="public-kicker">Contact</p><h1>Let's talk.</h1><p>Whether you have a project in mind, a collaboration proposal or a question about TGG HUB, choose the right way to reach us.</p></header>
      <div className="public-contact-grid">
        <section className="public-contact-panel"><h2>Official email</h2><p>Write directly to TGG HUB. Please do not include passwords, payment credentials or other sensitive information.</p><a href={"mailto:"+email}>{email}</a><p className="text-sm">Email links open your preferred mail application.</p>{channels.length>0&&<><h2>Other official channels</h2><ul className="space-y-3">{channels.map((channel,i)=><li key={i+":"+channel.href}><a href={channel.href}>{channel.label}</a></li>)}</ul></>}</section>
        <PublicContactForm/>
      </div>
      <section className="public-section" aria-labelledby="enquiry-types"><div className="public-section-heading"><h2 id="enquiry-types">What can we help with?</h2></div>{enquiries.map(item=><article key={item.topic} className="public-contact-row"><div><h3>{item.title}</h3><p>{item.description}</p></div><a className="public-text-link" aria-label={"Email TGG HUB about "+item.title.toLowerCase()} href={"mailto:"+email+"?subject="+encodeURIComponent("TGG HUB — "+item.topic)}>Email us <span aria-hidden="true">↗</span></a></article>)}<p className="public-muted mt-6">For product-specific help, check the product's access and support links in the <a className="public-text-link" href="/portfolio">portfolio</a>.</p></section>
    </main><PublicSiteFooter site={site}/></div></>;
}
