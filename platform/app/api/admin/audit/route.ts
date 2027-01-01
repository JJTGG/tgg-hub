import {adminJson,withOrganisationAdmin} from "@/src/server/auth/admin-api";
import {listAudit} from "@/src/server/modules/audit/infrastructure/audit-persistence";
export const dynamic="force-dynamic";
export function GET(request:Request){return withOrganisationAdmin(request,async({principal,database})=>{
 if(!principal.grants.some(g=>g.moduleKey==="platform"&&g.role==="owner"))return adminJson({error:"not_authorized"},403);
 const params=new URL(request.url).searchParams,raw=params.get("page")??"1";
 if(!/^[1-9]\d{0,3}$/.test(raw)||Number(raw)>1000||params.getAll("page").length>1)return adminJson({error:"invalid_page"},400);
 return adminJson(await listAudit(database,Number(raw)));
});}
