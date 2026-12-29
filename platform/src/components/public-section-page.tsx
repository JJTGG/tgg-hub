import { PublicContactForm } from "./public-contact-form";
import { PublicSiteFooter, PublicSiteHeader, SkipToContent } from "./public-site-chrome";
import { loadPublicOrganisationSite } from "../server/modules/organisation/infrastructure/public-organisation-runtime";

type PublicSectionPageProps = {
  activePath: string;
  title: string;
  description: string;
  eyebrow: string;
  entries: readonly {title:string;description:string;href?:string;linkLabel?:string}[];
  sectionTitle: string;
  note?:string;
  enquiryType?: "service"|"partnership";
  action?: {title:string;description:string;href:string;label:string};
};

export async function PublicSectionPage({eyebrow,activePath,title,description,entries,sectionTitle,note,action,enquiryType}:PublicSectionPageProps) {
  const {site}=await loadPublicOrganisationSite();
  return <><SkipToContent/><div className="public-shell">
    <PublicSiteHeader activePath={activePath} site={site}/>
    <main id="main-content">
      <header className="public-page-intro"><p className="public-kicker">{eyebrow}</p><h1>{title}</h1><p>{description}</p></header>
      <section className={"public-section public-topic-section topic-"+activePath.slice(1)}><div className="public-section-heading"><h2>{sectionTitle}</h2></div>
        {entries.length===0&&<p className="public-muted">No records have been published yet.</p>}<div className="public-topic-list">{entries.map(entry=><article className="public-topic" key={entry.title}><h3>{entry.title}</h3><div><p>{entry.description}</p>{entry.href&&<a className="public-text-link mt-3" href={entry.href}>{entry.linkLabel??"Explore"} <span aria-hidden="true">↗</span></a>}</div></article>)}</div>
        {note&&<p className="public-muted mt-5">{note}</p>}
      </section>
      {action&&<section className="public-cta"><div><h2>{action.title}</h2><p>{action.description}</p></div><a className="public-action public-action-primary" href={action.href}>{action.label} <span aria-hidden="true">↗</span></a></section>}
      {enquiryType&&<section id="enquiry" className="public-section"><PublicContactForm fixedType={enquiryType}/></section>}
    </main><PublicSiteFooter site={site}/></div></>;
}
