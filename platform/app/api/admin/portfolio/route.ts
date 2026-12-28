import { adminJson, readAdminJson, withOrganisationAdmin } from "@/src/server/auth/admin-api";
import { hasPortfolioPermission } from "@/src/server/auth/portfolio-authorization";
import { createPortfolioPersistence, type PortfolioMutation } from "@/src/server/modules/portfolio/infrastructure/portfolio-persistence";
import { isRecord, isUuid, parsePortfolioSnapshot } from "@/src/server/modules/portfolio/domain/portfolio-snapshot";
import { getPortfolioSeed } from "@/src/server/modules/portfolio/application/portfolio-seed";

export const dynamic = "force-dynamic";
const invalid = () => adminJson({error:"invalid_input"},400);
function response(result:PortfolioMutation) {
  if(result.ok) return adminJson(result);
  return adminJson({error:result.reason},result.reason==="not_found"?404:
    result.reason==="conflict"||result.reason==="slug_conflict"||result.reason==="already_imported"?409:400);
}
export async function GET(request:Request) {
  return withOrganisationAdmin(request,async ({ principal,database })=>{
    if(!hasPortfolioPermission(principal.grants,"manage")) return adminJson({error:"not_authorized"},403);
    const repository=createPortfolioPersistence(database), url=new URL(request.url);
    const id=url.searchParams.get("id");
    const canPublish=hasPortfolioPermission(principal.grants,"publish");
    if(id!==null){
      if(!isUuid(id)) return invalid();
      const workspace=await repository.workspace(id,principal.actorId);
      return workspace?adminJson({workspace,canPublish}):adminJson({error:"not_found"},404);
    }
    const rawPage=url.searchParams.get("page")??"1";
    if(!/^\d{1,4}$/.test(rawPage)) return invalid();
    const page=Math.max(1,Math.min(1000,Number(rawPage)));
    return adminJson({items:await repository.listAdmin(page),page,canPublish,seedCount:getPortfolioSeed().length});
  });
}
export async function POST(request:Request) {
  return withOrganisationAdmin(request,async ({principal,database})=>{
    if(!hasPortfolioPermission(principal.grants,"manage")) return adminJson({error:"not_authorized"},403);
    const body=await readAdminJson(request);
    if(!body.ok) return adminJson({error:body.reason},400);
    if(!isRecord(body.value)||typeof body.value.action!=="string") return invalid();
    const v=body.value, actor=principal.actorId, repository=createPortfolioPersistence(database);
    const canPublish=hasPortfolioPermission(principal.grants,"publish");
    if(v.action==="import"){
      if(!canPublish) return adminJson({error:"not_authorized"},403);
      let imported=0,existing=0;
      for(const item of getPortfolioSeed()){
        const outcome=await repository.createDraft(item.snapshot,actor,item.seedKey);
        if(outcome.ok) imported++;
        else if(outcome.reason==="already_imported") existing++;
        else return response(outcome);
      }
      return adminJson({ok:true,imported,existing});
    }
    if(v.action==="create"){
      const snapshot=parsePortfolioSnapshot(v.snapshot);
      return snapshot?response(await repository.createDraft(snapshot,actor)):invalid();
    }
    if(!isUuid(v.id)||typeof v.expectedVersion!=="number"||!Number.isSafeInteger(v.expectedVersion)||v.expectedVersion<=0) return invalid();
    if(v.action==="save"){
      const snapshot=parsePortfolioSnapshot(v.snapshot);
      return snapshot?response(await repository.saveDraft(v.id,v.expectedVersion,snapshot,actor)):invalid();
    }
    if(v.action==="restore"){
      if(!isUuid(v.revisionId)) return invalid();
      return response(await repository.restoreDraft(v.id,v.expectedVersion,v.revisionId,actor));
    }
    if(!canPublish) return adminJson({error:"not_authorized"},403);
    if(v.action==="publish"){
      if(!isUuid(v.revisionId)) return invalid();
      return response(await repository.publish(v.id,v.expectedVersion,v.revisionId,actor));
    }
    if(v.action==="unpublish"||v.action==="archive")
      return response(await repository.withdraw(v.id,v.expectedVersion,v.action==="archive"?"archived":"unpublished",actor));
    return invalid();
  });
}
