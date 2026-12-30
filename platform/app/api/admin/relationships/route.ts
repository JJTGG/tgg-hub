import {adminJson,readAdminJson,withOrganisationAdmin} from "@/src/server/auth/admin-api";
import {isRecord,isUuid} from "@/src/server/modules/portfolio/domain/portfolio-snapshot";
import {parseRelation} from "@/src/server/modules/public-api/domain/contract";
import {listRelationshipWorkspace,mutateRelationship} from "@/src/server/modules/public-api/infrastructure/public-api-persistence";
export const dynamic="force-dynamic";
export async function GET(request:Request){return withOrganisationAdmin(request,async({principal,database})=>{
 if(!principal.grants.some(g=>g.moduleKey==="platform"&&g.role==="owner"))return adminJson({error:"not_authorized"},403);
 return adminJson(await listRelationshipWorkspace(database));
});}
export async function POST(request:Request){return withOrganisationAdmin(request,async({principal,database})=>{
 if(!principal.grants.some(g=>g.moduleKey==="platform"&&g.role==="owner"))return adminJson({error:"not_authorized"},403);
 const body=await readAdminJson(request);if(!body.ok||!isRecord(body.value))return adminJson({error:"invalid_input"},400);
 const v=body.value,input=parseRelation(v);
 const action=v.action==="create"&&input?{kind:"create" as const,input}:v.action==="archive"&&isUuid(v.id)&&typeof v.version==="number"&&Number.isSafeInteger(v.version)&&v.version>0?{kind:"archive" as const,id:v.id,version:v.version}:null;
 if(!action)return adminJson({error:"invalid_input"},400);
 const result=await mutateRelationship(database,principal.actorId,action);
 return adminJson(result,result.ok?200:result.reason==="not_authorized"?403:result.reason==="not_found"?404:409);
});}
