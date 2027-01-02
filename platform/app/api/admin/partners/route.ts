import {adminJson,readAdminJson,withOrganisationAdmin} from "@/src/server/auth/admin-api";
import {isOwner,parsePartnerAction} from "@/src/server/modules/partners/domain/partner";
import {partnerWorkspace,mutatePartner} from "@/src/server/modules/partners/infrastructure/partners";
export const dynamic="force-dynamic";
export function GET(request:Request){return withOrganisationAdmin(request,async({principal,database})=>{
 if(!isOwner(principal.grants))return adminJson({error:"not_authorized"},403);
 return adminJson(await partnerWorkspace(database));
});}
export function POST(request:Request){return withOrganisationAdmin(request,async({principal,database})=>{
 if(!isOwner(principal.grants))return adminJson({error:"not_authorized"},403);
 const body=await readAdminJson(request);const input=body.ok?parsePartnerAction(body.value):null;
 if(!input)return adminJson({error:"invalid_input"},400);
 const result=await mutatePartner(database,principal.actorId,input);
 return adminJson(result,result.ok?200:result.reason==="not_authorized"?403:result.reason==="not_found"?404:409);
});}
