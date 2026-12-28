import type { Metadata } from "next";
import { PublicSectionPage } from "../../src/components/public-section-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Services" };

export default function ServicesPage() {
  return (
    <PublicSectionPage
      eyebrow="Services"
      activePath="/services"
      title="Understand the services offered by TGG HUB."
      description="Services have a distinct commercial identity and scope. They are not treated as products or projects in the portfolio."
      scope={["Service descriptions and scope", "Capabilities and delivery boundaries", "Relevant classifications", "Service-specific enquiry pathways"]}
      boundary="Service records and their public claims are not available yet. This page does not advertise a service, establish availability, or create a commercial commitment."
    />
  );
}
