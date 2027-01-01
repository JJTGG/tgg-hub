import {publicContent,publicVerifiedPartners} from "../../src/server/modules/site-content/infrastructure/public-content";
import type { Metadata } from "next";
import { PublicSectionPage } from "../../src/components/public-section-page";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Partnerships",description:"Explore collaboration opportunities with TGG HUB."};
export default async function PartnershipsPage(){
  const [catalogue,verified]=await Promise.all([publicContent("partnership"),publicVerifiedPartners()]);
  return <PublicSectionPage eyebrow="Partnerships" activePath="/partnerships" title="Good work is worth building together." description="We welcome conversations with builders, organisations and teams who see opportunities to create useful technology together." sectionTitle="Ways to collaborate" entries={catalogue.entries} catalogueAvailable={catalogue.available} extra={<section className="public-section"><h2 className="text-xl">Verified partnerships</h2>{!verified.available?<p className="public-muted mt-3">Verified partnerships are temporarily unavailable.</p>:verified.data.length===0?<p className="public-muted mt-3">No verified partnerships have been published.</p>:<div className="public-topic-list">{verified.data.map(x=><article key={x.id} className="public-topic"><h3>{x.name}</h3><div><h4 className="font-semibold">{x.title}</h4><p className="whitespace-pre-wrap break-words">{x.scope}</p>{x.website&&<a className="public-text-link" href={x.website}>Official website</a>}</div></article>)}</div>}</section>} enquiryType="partnership"/>;
}
