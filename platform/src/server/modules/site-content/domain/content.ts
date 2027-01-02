export const kinds=["service","partnership","resource"] as const;
export type Kind=typeof kinds[number];
export const validKind=(v:unknown):v is Kind=>typeof v==="string"&&(kinds as readonly string[]).includes(v);
export type ContentDetails=Record<string,string>;
export const detailFields={
 service:[["scope","Scope"],["deliverables","Deliverables"],["exclusions","Exclusions"],["intendedCustomers","Who it is for"],["engagementProcess","Engagement process"],["pricingModel","Pricing model"],["availability","Availability"]],
 partnership:[["category","Collaboration category"],["proposedScope","Proposed scope"],["contributions","Contributions"],["mutualBenefits","Mutual benefits"],["opportunityStatus","Opportunity status"]],
 resource:[["resourceType","Resource type"],["author","Author"],["attribution","Attribution"],["licence","Licence"],["body","Resource content"],["citation","Citation"]]
} as const;
export function parseContentDetails(kind:Kind,value:unknown):ContentDetails|null{
 if(value===undefined)return {};
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const allowed=new Set<string>(detailFields[kind].map(([key])=>key));
 const result:ContentDetails={};
 for(const [key,raw] of Object.entries(value)){
  if(!allowed.has(key)||typeof raw!=="string"||raw.length>2000||/\u0000/.test(raw))return null;
  if(raw.trim())result[key]=raw.trim();
 }
 return new TextEncoder().encode(JSON.stringify(result)).byteLength<=48_000?result:null;
}
export type ContentDraft={kind:Kind;slug:string;title:string;description:string;href:string|null;details?:ContentDetails};
export function parseDraft(value:unknown):ContentDraft|null{
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const v=value as Record<string,unknown>;
 if(!validKind(v.kind)||typeof v.slug!=="string"||!(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v.slug))||v.slug.length>100||typeof v.title!=="string"||!v.title.trim()||v.title.trim().length>120||typeof v.description!=="string"||!v.description.trim()||v.description.trim().length>2000)return null;
 let href:string|null=null;
 if(v.href!==null&&v.href!==undefined&&v.href!==""){
  if(typeof v.href!=="string"||v.href.length>500||/[\s\\\u0000-\u001f]/.test(v.href))return null;
  if(!(/^\/(?!\/)/.test(v.href))){try{const u=new URL(v.href);if(u.protocol!=="https:"||u.username||u.password)return null;}catch{return null;}}
  href=v.href;
 }
 const details=parseContentDetails(v.kind,v.details);if(!details)return null;
 return {kind:v.kind,slug:v.slug,title:v.title.trim(),description:v.description.trim(),href,details};
}
export function canManage(grants:readonly {moduleKey:string;role:string}[],kind:Kind,publish=false){
 const moduleKey={service:"services",partnership:"partnerships",resource:"resources"}[kind];
 return grants.some(g=>(g.moduleKey==="platform"&&g.role==="owner")||(g.moduleKey===moduleKey&&["owner","administrator",...(publish?[]:["editor"])].includes(g.role)));
}
export const seedContent:readonly ContentDraft[]=[
 {kind:"service",slug:"websites-digital-experiences",title:"Websites & digital experiences",description:"Business websites, portfolios and content-driven experiences designed around the people using them.",href:null},
 {kind:"service",slug:"web-applications",title:"Web applications",description:"Interactive software, dashboards and workflows tailored to the problem you need to solve.",href:null},
 {kind:"service",slug:"internal-systems-integrations",title:"Internal systems & integrations",description:"Tools and connected systems that simplify day-to-day processes.",href:null},
 {kind:"service",slug:"technical-consultation",title:"Technical consultation",description:"A conversation about project feasibility, architecture, delivery and next steps.",href:null},
 {kind:"partnership",slug:"product-technology",title:"Product & technology",description:"Explore complementary products, integration ideas and technical collaboration.",href:null},
 {kind:"partnership",slug:"research-open-development",title:"Research & open development",description:"Discuss experiments, shared learning and contributions to engineering initiatives.",href:null},
 {kind:"partnership",slug:"commercial-collaboration",title:"Commercial collaboration",description:"Explore working together on projects or opportunities where our capabilities complement yours.",href:null},
 {kind:"partnership",slug:"community-initiatives",title:"Community initiatives",description:"Propose meaningful ways to support builders and technology-focused communities.",href:null},
 {kind:"resource",slug:"product-documentation",title:"Product documentation",description:"Explore our portfolio for product-specific documentation and official access links.",href:"/portfolio?type=product"},
 {kind:"resource",slug:"engineering-work",title:"Engineering work",description:"Find project objectives, implementation details and links to published repositories or evidence.",href:"/portfolio?type=project"},
];
