import {publicContent} from "../../src/server/modules/site-content/infrastructure/public-content";
import type { Metadata } from "next";
import { PublicSectionPage } from "../../src/components/public-section-page";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Resources",description:"Explore TGG HUB documentation, engineering work and published resources."};
export default async function ResourcesPage(){
  const catalogue=await publicContent("resource");
  return <PublicSectionPage eyebrow="Resources" activePath="/resources" title="Knowledge worth sharing." description="A place for technical documentation, guides, research and practical material from TGG HUB's work." sectionTitle="Discover available material" entries={catalogue.entries} catalogueAvailable={catalogue.available} action={{title:"Looking for something specific?",description:"Contact us if you need information about an initiative or resource.",href:"/contact",label:"Ask a question"}}/>;
}
