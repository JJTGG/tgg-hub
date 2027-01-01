import {publicContent} from "../../src/server/modules/site-content/infrastructure/public-content";
import type { Metadata } from "next";
import { PublicSectionPage } from "../../src/components/public-section-page";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Partnerships",description:"Explore collaboration opportunities with TGG HUB."};
export default async function PartnershipsPage(){
  const catalogue=await publicContent("partnership");
  return <PublicSectionPage eyebrow="Partnerships" activePath="/partnerships" title="Good work is worth building together." description="We welcome conversations with builders, organisations and teams who see opportunities to create useful technology together." sectionTitle="Ways to collaborate" entries={catalogue.entries} catalogueAvailable={catalogue.available} note="Verified partnership announcements will appear here when approved for publication." enquiryType="partnership"/>;
}
