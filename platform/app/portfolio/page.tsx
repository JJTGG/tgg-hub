import type { Metadata } from "next";
import { PublicSectionPage } from "../../src/components/public-section-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Portfolio" };

export default function PortfolioPage() {
  return (
    <PublicSectionPage
      eyebrow="Portfolio"
      activePath="/portfolio"
      title="Products and projects, with their own identity."
      description="Explore the work associated with TGG HUB while keeping product and project identity, attribution, lifecycle, and publication status clear."
      scope={["Products and their availability", "Projects and demonstrated outcomes", "Ownership and development attribution", "Associated repositories and approved destinations"]}
      boundary="Portfolio records are being implemented. No catalogue, repository association, ownership claim, lifecycle, or public availability should be inferred until each record has been reviewed and published."
    />
  );
}
