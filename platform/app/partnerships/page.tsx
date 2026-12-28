import type { Metadata } from "next";
import { PublicSectionPage } from "../../src/components/public-section-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Partnerships" };

export default function PartnershipsPage() {
  return (
    <PublicSectionPage
      eyebrow="Partnerships"
      activePath="/partnerships"
      title="Make collaboration clear and verifiable."
      description="Discover partnership opportunities and distinguish proposed collaboration from relationships that have been verified and approved for publication."
      scope={["Open partnership opportunities", "Partner identities with approved public details", "Verified partnership relationships", "Associated initiatives and scope"]}
      boundary="A submission or discussion will never automatically become a verified partner or partnership claim. Public relationship records require verification and publication approval."
    />
  );
}
