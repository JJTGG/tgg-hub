import type {Metadata} from "next";
import {PublicApiExplorer} from "../../src/components/public-api-explorer";
import {PublicSectionPage} from "../../src/components/public-section-page";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Developer interface",description:"Read the TGG HUB public API contract."};
export default async function DevelopersPage(){return <PublicSectionPage eyebrow="Developers" activePath="/developers" title="Build with public ecosystem data." description="Use the versioned, read-only interface to access published TGG HUB records. No account or token is needed." sectionTitle="Public API /api/v1" extra={<PublicApiExplorer/>} entries={[
 {title:"Organisation",description:"Published organisation identity and description.",href:"/api/v1/organisation"},
 {title:"Portfolio",description:"Published products and projects. Filter by type, lifecycle, category, technology, industry and tag. Search with q and paginate using the returned nextCursor.",href:"/api/v1/portfolio"},
 {title:"Services",description:"Published service offerings.",href:"/api/v1/services"},
 {title:"Partnerships",description:"Open collaboration opportunities; not a directory of verified partners.",href:"/api/v1/partnerships"},
 {title:"Resources",description:"Published resource links and descriptions.",href:"/api/v1/resources"},
 {title:"Classifications",description:"Current classification labels derived from published portfolio records.",href:"/api/v1/classifications"},
 {title:"Relationships",description:"Explicitly published, typed associations between published records.",href:"/api/v1/relationships"},
 {title:"OpenAPI 3.1 contract",description:"Machine-readable schemas, query parameters, pagination, caching, CORS and error responses.",href:"/api/v1/openapi.json"}
 ]}/>;}
