import type { Metadata } from "next";
import { PublicSectionPage } from "../../src/components/public-section-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Resources" };

export default function ResourcesPage() {
  return (
    <PublicSectionPage
      eyebrow="Resources"
      activePath="/resources"
      title="Documentation and useful material, with context."
      description="Find publications and documentation with clear authorship, source, classification, and publication history."
      scope={["Documentation and guides", "Articles and publications", "Authorship and source attribution", "Publication status and revision history"]}
      boundary="The resource library is not populated yet. External material will retain source attribution and applicable licensing information; unpublished or restricted material will not be exposed."
    />
  );
}
