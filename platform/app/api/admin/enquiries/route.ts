import { adminJson, readAdminJson, withOrganisationAdmin } from "@/src/server/auth/admin-api";
import { hasEnquiryPermission, isType, isStatus, types, uuid, parseAction } from "@/src/server/modules/enquiries/domain/enquiry";
import { listEnquiries, getEnquiry, actOnEnquiry } from "@/src/server/modules/enquiries/infrastructure/enquiry-persistence";
export const dynamic="force-dynamic";
export function GET(request:Request){
  return withOrganisationAdmin(request,async ({principal,database})=>{
    if(!hasEnquiryPermission(principal.grants))return adminJson({error:"not_authorized"},403);
    const q=new URL(request.url).searchParams;
    const id=q.get("id");
    if(id!==null){
      if(!uuid(id))return adminJson({error:"invalid_id"},400);
      const detail=await getEnquiry(database,id);
      return detail?adminJson(detail):adminJson({error:"not_found"},404);
    }
    const type=q.get("type")??"", status=q.get("status")??"", page=Number(q.get("page")??1);
    if((type!==""&&!isType(type))||(status!==""&&!types.some(t=>(type===""||t===type)&&isStatus(t,status)))||!Number.isInteger(page)||page<1||page>10000)return adminJson({error:"invalid_filter"},400);
    return adminJson(await listEnquiries(database,{type,status,page}));
  });
}
export function POST(request:Request){
  return withOrganisationAdmin(request,async ({principal,database})=>{
    if(!hasEnquiryPermission(principal.grants))return adminJson({error:"not_authorized"},403);
    const parsed=await readAdminJson(request);const action=parsed.ok?parseAction(parsed.value):null;
    if(!action)return adminJson({error:"invalid_action"},400);
    const result=await actOnEnquiry(database,principal.actorId,action);
    if(!result.ok)return adminJson({error:result.reason},result.reason==="conflict"?409:result.reason==="not_found"?404:result.reason==="not_authorized"?403:400);
    return adminJson({ok:true});
  });
}
