import type { Metadata } from "next";
import { PublicSectionPage } from "../../src/components/public-section-page";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Services",description:"Explore TGG HUB's digital engineering capabilities and discuss your project."};
export default function ServicesPage(){
  return <PublicSectionPage eyebrow="Services" activePath="/services" title="Build what your business needs." description="Discuss software, web development and digital solutions with TGG HUB. We start by understanding the problem, intended outcomes and scope." sectionTitle="What we can discuss" entries={[
    {title:"Websites & digital experiences",description:"Business websites, portfolios and content-driven experiences designed around the people using them."},
    {title:"Web applications",description:"Interactive software, dashboards and workflows tailored to the problem you need to solve."},
    {title:"Internal systems & integrations",description:"Tools and connected systems that simplify day-to-day processes."},
    {title:"Technical consultation",description:"A conversation about project feasibility, architecture, delivery and next steps."},
  ]} action={{title:"Tell us about your project.",description:"Share your goals and requirements so we can discuss scope and feasibility.",href:"/contact",label:"Commercial enquiry"}}/>;
}
