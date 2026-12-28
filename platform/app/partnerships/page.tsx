import type { Metadata } from "next";
import { PublicSectionPage } from "../../src/components/public-section-page";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Partnerships",description:"Explore collaboration opportunities with TGG HUB."};
export default function PartnershipsPage(){
  return <PublicSectionPage eyebrow="Partnerships" activePath="/partnerships" title="Good work is worth building together." description="We welcome conversations with builders, organisations and teams who see opportunities to create useful technology together." sectionTitle="Ways to collaborate" entries={[
    {title:"Product & technology",description:"Explore complementary products, integration ideas and technical collaboration."},
    {title:"Research & open development",description:"Discuss experiments, shared learning and contributions to engineering initiatives."},
    {title:"Commercial collaboration",description:"Explore working together on projects or opportunities where our capabilities complement yours."},
    {title:"Community initiatives",description:"Propose meaningful ways to support builders and technology-focused communities."},
  ]} note="Verified partnership announcements will appear here when approved for publication." action={{title:"Have a collaboration in mind?",description:"Introduce yourself and tell us what you would like to work on.",href:"/contact",label:"Propose a partnership"}}/>;
}
