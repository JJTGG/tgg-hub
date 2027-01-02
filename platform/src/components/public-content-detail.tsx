import {notFound} from "next/navigation";
import {PublicSiteHeader,PublicSiteFooter,SkipToContent} from "./public-site-chrome";
import {PublicContactForm} from "./public-contact-form";
import {loadPublicOrganisationSite} from "../server/modules/organisation/infrastructure/public-organisation-runtime";
import {publicContentDetail} from "../server/modules/site-content/infrastructure/public-content";
import {isSlug} from "../server/modules/portfolio/domain/portfolio-snapshot";
import {detailFields,type Kind} from "../server/modules/site-content/domain/content";
const sections={service:{path:"/services",label:"Services",name:"Service"},partnership:{path:"/partnerships",label:"Partnerships",name:"Collaboration opportunity"},resource:{path:"/resources",label:"Resources",name:"Resource"}} as const;
const serviceTopics:Record<string,string>={"websites-digital-experiences":"website","web-applications":"web_application","internal-systems-integrations":"systems_integration","technical-consultation":"consultation"};
const partnershipTopics:Record<string,string>={"product-technology":"product_technology","research-open-development":"research","commercial-collaboration":"commercial","community-initiatives":"community"};
export async function PublicContentDetail({kind,slug}:{kind:Kind;slug:string}){
 if(!isSlug(slug))notFound();
 const [{site},result]=await Promise.all([loadPublicOrganisationSite(),publicContentDetail(kind,slug)]);
 if(result.available&&!result.data)notFound();
 const section=sections[kind],entry=result.data;
 const topicMap=kind==="service"?serviceTopics:partnershipTopics;
 const topic=Object.hasOwn(topicMap,slug)?topicMap[slug]:"other";
 return <><SkipToContent/><div className="public-shell">
  <PublicSiteHeader activePath={section.path} site={site}/>
  <main id="main-content" className="py-8 sm:py-14">
   <a className="public-text-link" href={section.path}>← {section.label}</a>
   {!entry?<header className="public-page-intro"><h1>Content temporarily unavailable</h1><p>Please try again later.</p></header>:<>
    <header className="public-page-intro !pt-7"><p className="public-kicker">{section.name}</p><h1>{entry.title}</h1><p className="whitespace-pre-wrap break-words">{entry.description}</p></header>
    {detailFields[kind].some(([key])=>entry.details?.[key])&&<section className="public-section space-y-5">{detailFields[kind].map(([key,label])=>entry.details?.[key]?<div key={key}><h2 className="text-xl">{label}</h2><p className="mt-2 whitespace-pre-wrap break-words public-muted">{entry.details[key]}</p></div>:null)}</section>}
    {entry.href&&<section className="public-section"><h2 className="text-xl">Related destination</h2><a className="public-text-link mt-3 break-all" href={entry.href}>Open destination <span aria-hidden="true">↗</span></a></section>}
    {kind==="partnership"&&<p className="public-muted">This is an opportunity to discuss collaboration, not a confirmed partnership.</p>}
    {kind==="service"&&<p className="public-muted">Scope, availability and pricing are confirmed during the enquiry process. No commitment is made by submitting an enquiry.</p>}
    {kind==="resource"?<section className="public-section"><a href="/contact" className="public-text-link">Ask about this resource <span aria-hidden="true">→</span></a></section>:<section id="enquiry" className="public-section"><PublicContactForm fixedType={kind} contextLabel={entry.title} initialTopic={topic}/></section>}
   </>}
  </main><PublicSiteFooter site={site}/>
 </div></>;
}
