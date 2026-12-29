import {env} from "cloudflare:workers";
import {adminJson,withOrganisationAdmin} from "@/src/server/auth/admin-api";
import {settings,cloudflareTransport,processNotifications} from "@/src/server/modules/enquiries/infrastructure/notification-delivery";
export const dynamic="force-dynamic";
export function POST(request:Request){return withOrganisationAdmin(request,async({principal,database})=>{
 if(!principal.grants.some(g=>g.moduleKey==="platform"&&g.role==="owner"))return adminJson({error:"not_authorized"},403);
 const config=settings(env);
 return adminJson(await processNotifications(database,config,config?cloudflareTransport(config):null));
});}
