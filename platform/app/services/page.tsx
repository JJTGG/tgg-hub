import {publicContent} from "../../src/server/modules/site-content/infrastructure/public-content";
import type { Metadata } from "next";
import { PublicSectionPage } from "../../src/components/public-section-page";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Services",description:"Explore TGG HUB's digital engineering capabilities and discuss your project."};
export default async function ServicesPage(){
  const catalogue=await publicContent("service");
  return <PublicSectionPage eyebrow="Services" activePath="/services" title="Build what your business needs." description="Discuss software, web development and digital solutions with TGG HUB. We start by understanding the problem, intended outcomes and scope." sectionTitle="What we can discuss" entries={catalogue.entries} catalogueAvailable={catalogue.available} enquiryType="service"/>;
}
