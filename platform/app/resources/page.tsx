import type { Metadata } from "next";
import { PublicSectionPage } from "../../src/components/public-section-page";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Resources",description:"Explore TGG HUB documentation, engineering work and published resources."};
export default function ResourcesPage(){
  return <PublicSectionPage eyebrow="Resources" activePath="/resources" title="Knowledge worth sharing." description="A place for technical documentation, guides, research and practical material from TGG HUB's work." sectionTitle="Discover available material" entries={[
    {title:"Product documentation",description:"Explore our portfolio for product-specific documentation and official access links.",href:"/portfolio?type=product",linkLabel:"Explore products"},
    {title:"Engineering work",description:"Find project objectives, implementation details and links to published repositories or evidence.",href:"/portfolio?type=project",linkLabel:"Explore projects"},
  ]} note="The independent resource library is not published yet." action={{title:"Looking for something specific?",description:"Contact us if you need information about an initiative or resource.",href:"/contact",label:"Ask a question"}}/>;
}
