export const types = ["general","service","partnership"] as const;
export type EnquiryType = typeof types[number];
export const topics = {
  general: ["general","technical","privacy"],
  service: ["website","web_application","systems_integration","consultation","other"],
  partnership: ["product_technology","research","commercial","community","other"],
} as const;
export const labels: Record<string,string> = {
  general:"General enquiry", technical:"Technical enquiry", privacy:"Privacy & data",
  service:"Commercial / project enquiry", partnership:"Partnership",
  website:"Website or digital experience", web_application:"Web application", systems_integration:"Internal systems & integrations", consultation:"Technical consultation", other:"Other",
  product_technology:"Product & technology", research:"Research & open development", commercial:"Commercial collaboration", community:"Community initiatives",
  new:"New", in_review:"In review", awaiting_reply:"Awaiting reply", qualified:"Qualified", proposal_requested:"Proposal requested", discussion:"Discussion", closed:"Closed", spam:"Spam",
};
export const statuses = {
  general:["new","in_review","awaiting_reply","closed","spam"],
  service:["new","in_review","qualified","proposal_requested","awaiting_reply","closed","spam"],
  partnership:["new","in_review","discussion","awaiting_reply","closed","spam"],
} as const;
export type EnquiryStatus = typeof statuses[EnquiryType][number];
export function isType(value: unknown): value is EnquiryType {
  return typeof value === "string" && (types as readonly string[]).includes(value);
}
export function isStatus(type: EnquiryType,value: unknown): value is EnquiryStatus {
  return typeof value === "string" && (statuses[type] as readonly string[]).includes(value);
}
export function nextStatuses(type: EnquiryType,current: EnquiryStatus): EnquiryStatus[] {
  if (!isStatus(type,current)) return [];
  const transitions: Record<EnquiryStatus,EnquiryStatus[]> = {
    new:["in_review","closed","spam"],
    in_review:["awaiting_reply","qualified","discussion","closed","spam"],
    qualified:["proposal_requested","awaiting_reply","in_review","closed","spam"],
    proposal_requested:["awaiting_reply","qualified","in_review","closed","spam"],
    discussion:["awaiting_reply","in_review","closed","spam"],
    awaiting_reply:["in_review","qualified","discussion","closed","spam"],
    closed:["in_review"],
    spam:["in_review"],
  };
  return transitions[current].filter(status=>isStatus(type,status));
}
export function hasEnquiryPermission(grants:readonly {moduleKey:string;role:string}[]) {
  return grants.some(g => (g.moduleKey==="platform" && g.role==="owner") ||
    (g.moduleKey==="enquiries" && ["owner","administrator"].includes(g.role)));
}
export const uuid = (v:unknown):v is string => typeof v==="string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const record = (v:unknown):v is Record<string,unknown>=> v!==null && typeof v==="object" && !Array.isArray(v);
const bounded = (v:unknown,min:number,max:number):string|null => typeof v==="string" && v.trim().length>=min && v.trim().length<=max && !v.includes("\u0000") ? v.trim():null;
export interface EnquiryInput {
  submissionId:string; type:EnquiryType; name:string; email:string; topic:string; message:string; organisation:string;
}
export function parseEnquiry(v:unknown):EnquiryInput|null {
  if (!record(v) || !uuid(v.submissionId) || !isType(v.type) || v.privacy!==true || v.website!=="" ||
      typeof v.topic!=="string" || !(topics[v.type] as readonly string[]).includes(v.topic)) return null;
  const name=bounded(v.name,1,100), email=bounded(v.email,3,254), message=bounded(v.message,10,3000);
  const organisation=v.type==="partnership" ? bounded(v.organisation??"",0,150):"";
  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message || organisation===null) return null;
  return {submissionId:v.submissionId.toLowerCase(),type:v.type,name,email:email.toLowerCase(),topic:v.topic,message,organisation};
}
export type EnquiryAction = {id:string;version:number} & (
  {action:"status";status:EnquiryStatus} | {action:"assign";adminId:string|null} |
  {action:"note";body:string} | {action:"communication";direction:"inbound"|"outbound";channel:"email"|"other";body:string}
);
export function parseAction(v:unknown):EnquiryAction|null {
  if (!record(v)||!uuid(v.id)||typeof v.version!=="number"||!Number.isSafeInteger(v.version)||v.version<1) return null;
  const base={id:v.id,version:v.version};
  if(v.action==="status" && types.some(t=>isStatus(t,v.status))) return {...base,action:"status",status:v.status as EnquiryStatus};
  if(v.action==="assign" && (v.adminId===null||uuid(v.adminId))) return {...base,action:"assign",adminId:v.adminId};
  const body=bounded(v.body,1,3000);
  if(v.action==="note" && body) return {...base,action:"note",body};
  if(v.action==="communication" && body && (v.direction==="inbound"||v.direction==="outbound") && (v.channel==="email"||v.channel==="other")) return {...base,action:"communication",direction:v.direction,channel:v.channel,body};
  return null;
}
