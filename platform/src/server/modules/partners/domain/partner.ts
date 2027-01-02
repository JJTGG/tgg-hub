import {isUuid,isRecord} from "../../portfolio/domain/portfolio-snapshot";
export const isOwner=(grants:readonly {moduleKey:string;role:string}[])=>grants.some(g=>g.moduleKey==="platform"&&g.role==="owner");
export type PartnerAction={action:"create_identity";name:string;identityType:"organisation"|"individual";website:string|null}|{action:"record_verification";partnerId:string;title:string;scope:string;verificationReference:string}|{action:"publish";id:string;version:number;consent:true}|{action:"archive"|"archive_identity";id:string;version:number};
const validText=(v:unknown,max:number):v is string=>typeof v==="string"&&v.trim().length>0&&v.length<=max&&!/\u0000/.test(v);
export function parsePartnerAction(value:unknown):PartnerAction|null{
 if(!isRecord(value))return null;
 const v=value;
 if(v.action==="create_identity"&&validText(v.name,160)&&(v.identityType==="organisation"||v.identityType==="individual")){
  let website:string|null=null;
  if(v.website!==null&&v.website!==undefined&&v.website!==""){
   if(typeof v.website!=="string"||v.website.length>500||/[\s\\\u0000-\u001f]/.test(v.website))return null;
   try{const u=new URL(v.website);if(u.protocol!=="https:"||u.username||u.password)return null;website=u.href;}catch{return null;}
   if(website.length>500)return null;
  }
  return {action:v.action,name:v.name.trim(),identityType:v.identityType,website};
 }
 if(v.action==="record_verification"&&isUuid(v.partnerId)&&validText(v.title,160)&&validText(v.scope,2000)&&validText(v.verificationReference,1000))return {action:v.action,partnerId:v.partnerId,title:v.title.trim(),scope:v.scope.trim(),verificationReference:v.verificationReference.trim()};
 if(!isUuid(v.id)||typeof v.version!=="number"||!Number.isSafeInteger(v.version)||v.version<1||v.version>1000000)return null;
 if(v.action==="publish"&&v.consent===true)return {action:v.action,id:v.id,version:v.version,consent:true};
 if(v.action==="archive"||v.action==="archive_identity")return {action:v.action,id:v.id,version:v.version};
 return null;
}
