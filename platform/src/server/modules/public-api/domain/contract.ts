import {isSlug,isUuid,isRecord,classificationGroups} from "../../portfolio/domain/portfolio-snapshot";
import {portfolioItemTypes,productLifecycles,projectLifecycles} from "../../portfolio/domain/portfolio-item";
export const collections=["portfolio","services","partnerships","resources","classifications","relationships"] as const;
export type Collection=typeof collections[number];
export type Query={limit:number;after:string;q:string;type:string[];lifecycle:string[];categories:string[];technologies:string[];industries:string[];tags:string[];group:string};
const filters=["type","lifecycle",...classificationGroups] as const;
type Parsed={ok:true;query:Query}|{ok:false};
const encode=(s:string)=>btoa(Array.from(new TextEncoder().encode(s),x=>String.fromCharCode(x)).join("")).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
const decode=(s:string)=>new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(s.replaceAll("-","+").replaceAll("_","/")),x=>x.charCodeAt(0)));
function signature(resource:Collection,q:Query){return JSON.stringify([resource,q.q,q.type,q.lifecycle,q.categories,q.technologies,q.industries,q.tags,q.group]);}
export function cursor(resource:Collection,q:Query,key:string){return encode(JSON.stringify([signature(resource,q),key]));}
export function parseQuery(resource:Collection,p:URLSearchParams):Parsed{
 const allowed=new Set(["limit","cursor","q",...(resource==="portfolio"?filters:[]),...(resource==="classifications"?["group"]:[])]);
 if([...p.entries()].filter(([k])=>k!=="cursor").map(([k,v])=>k+"="+v).join("&").length>2500||[...p.keys()].some(k=>!allowed.has(k)))return {ok:false};
 const single=(k:string)=>p.getAll(k).length<=1;
 if(!["limit","cursor","q","group"].every(single))return {ok:false};
 const rawLimit=p.get("limit")??"20",q=(p.get("q")??"").trim(),group=p.get("group")??"";
 if(!/^([1-9]|[1-4][0-9]|50)$/.test(rawLimit)||q.length>120||group&&!classificationGroups.some(x=>x===group))return {ok:false};
 const values=(key:string)=>[...new Set(p.getAll(key).map(x=>x.trim().toLowerCase()))].sort();
 if(filters.some(k=>p.getAll(k).length>20||values(k).some(x=>!x||x.length>80)))return {ok:false};
 const type=values("type"),lifecycle=values("lifecycle");
 if(type.some(x=>!portfolioItemTypes.some(t=>t===x))||lifecycle.some(x=>![...productLifecycles,...projectLifecycles].some(t=>t===x)))return {ok:false};
 const query:Query={limit:Number(rawLimit),after:"",q,type,lifecycle,categories:values("categories"),technologies:values("technologies"),industries:values("industries"),tags:values("tags"),group};
 const token=p.get("cursor");if(token!==null){
  try{if(!token||token.length>8000||!/^[A-Za-z0-9_-]+$/.test(token))return {ok:false};const tuple=JSON.parse(decode(token));if(!Array.isArray(tuple)||tuple.length!==2||tuple[0]!==signature(resource,query)||typeof tuple[1]!=="string")return {ok:false};const key=tuple[1];if(resource==="relationships"? !isUuid(key):resource==="classifications"? !/^(categories|technologies|industries|tags):[^\u0000-\u001f]{1,80}$/.test(key):!isSlug(key))return {ok:false};query.after=key;}catch{return {ok:false};}
 }
 return {ok:true,query};
}
export function page<T>(resource:Collection,query:Query,rows:T[],key:(row:T)=>string){const data=rows.slice(0,query.limit);return {data,pagination:{nextCursor:rows.length>query.limit?cursor(resource,query,key(data[data.length-1])):null}};}
export type RelationKind="produced"|"builds_on"|"integrates_with"|"relates_to";
export type EndpointType="product"|"project"|"service"|"partnership"|"resource";
export type Endpoint={id:string;type:EndpointType;slug:string;title:string};
export type RelationInput={sourceId:string;sourceType:"product"|"project";targetId:string;targetType:EndpointType;relationshipType:RelationKind};
export function parseRelation(v:unknown):RelationInput|null{
 if(!isRecord(v)||!isUuid(v.sourceId)||!isUuid(v.targetId)||v.sourceId===v.targetId||typeof v.sourceType!=="string"||!["product","project"].includes(v.sourceType)||typeof v.targetType!=="string"||!["product","project","service","partnership","resource"].includes(v.targetType))return null;
 const valid=v.relationshipType==="relates_to"||(v.relationshipType==="produced"&&v.sourceType==="project"&&v.targetType==="product")||(v.relationshipType==="builds_on"&&v.sourceType==="project"&&v.targetType==="project")||(v.relationshipType==="integrates_with"&&v.sourceType==="product"&&v.targetType==="product");
 return valid?{sourceId:v.sourceId,sourceType:v.sourceType as RelationInput["sourceType"],targetId:v.targetId,targetType:v.targetType as EndpointType,relationshipType:v.relationshipType as RelationKind}:null;
}
