import {adminJson,readAdminJson,withOrganisationAdmin} from "@/src/server/auth/admin-api";
import {validKind,parseDraft,canManage} from "@/src/server/modules/site-content/domain/content";
import {listContent,saveContent,changePublication,importContent,getContentWorkspace,restoreContent} from "@/src/server/modules/site-content/infrastructure/content-persistence";
import {uuid} from "@/src/server/modules/enquiries/domain/enquiry";
export const dynamic="force-dynamic";
export function GET(request:Request){return withOrganisationAdmin(request,async({principal,database})=>{
 const kind=new URL(request.url).searchParams.get("kind");if(!validKind(kind))return adminJson({error:"invalid_kind"},400);
 if(!canManage(principal.grants,kind))return adminJson({error:"not_authorized"},403);
 const id=new URL(request.url).searchParams.get("id");
 if(id!==null){
  if(!uuid(id))return adminJson({error:"invalid_id"},400);
  const workspace=await getContentWorkspace(database,kind,id);
  return workspace?adminJson({workspace,canPublish:canManage(principal.grants,kind,true)}):adminJson({error:"not_found"},404);
 }
 return adminJson({items:await listContent(database,kind),canPublish:canManage(principal.grants,kind,true)});
});}
export function POST(request:Request){return withOrganisationAdmin(request,async({principal,database})=>{
 const parsed=await readAdminJson(request);if(!parsed.ok||!parsed.value||typeof parsed.value!=="object"||Array.isArray(parsed.value))return adminJson({error:"invalid_request"},400);
 const v=parsed.value as Record<string,unknown>;if(!validKind(v.kind))return adminJson({error:"invalid_kind"},400);
 if(!canManage(principal.grants,v.kind,v.action==="publish"||v.action==="archive"))return adminJson({error:"not_authorized"},403);
 if(v.action==="import")return adminJson(await importContent(database,v.kind,principal.actorId));
 const version=v.version;if(typeof version!=="number"||!Number.isInteger(version)||version<0||version>1000000)return adminJson({error:"invalid_version"},400);
 if(v.action==="save"){
  const draft=parseDraft(v);if(!draft||(v.id!==null&&!uuid(v.id)))return adminJson({error:"invalid_draft"},400);
  const result=await saveContent(database,draft,principal.actorId,v.id as string|null,version);return adminJson(result,result.ok?200:result.reason==="not_authorized"?403:409);
 }
 if(v.action==="restore"&&uuid(v.id)&&uuid(v.revisionId)){
  const result=await restoreContent(database,v.kind,v.id,version,v.revisionId,principal.actorId);return adminJson(result,result.ok?200:result.reason==="not_authorized"?403:result.reason==="not_found"?404:409);
 }
 if((v.action==="publish"||v.action==="archive")&&uuid(v.id)){
  const result=await changePublication(database,v.kind,v.id,version,v.action,principal.actorId);return adminJson(result,result.ok?200:result.reason==="not_authorized"?403:409);
 }
 return adminJson({error:"invalid_action"},400);
});}
