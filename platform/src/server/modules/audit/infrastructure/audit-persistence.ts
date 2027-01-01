import {sql} from "drizzle-orm";
import type {AppDatabase} from "../../../db/connection";
export const AUDIT_PAGE_SIZE=50;
export type AuditEntry={id:string;actor:string;action:string;targetType:string;targetId:string;version:number|null;occurredAt:string};
export async function listAudit(db:AppDatabase,page:number):Promise<{items:AuditEntry[];hasNext:boolean}>{
 const result=await db.execute(sql`SELECT e.id,p.display_name AS actor,e.action_key AS action,e.target_type AS "targetType",e.target_id AS "targetId",e.aggregate_version AS version,e.occurred_at AS "occurredAt"
 FROM app.audit_events e JOIN app.admin_profiles p ON p.id=e.actor_admin_id
 ORDER BY e.occurred_at DESC,e.id DESC LIMIT ${AUDIT_PAGE_SIZE+1} OFFSET ${(page-1)*AUDIT_PAGE_SIZE}`);
 const items=result.rows as AuditEntry[];
 return {items:items.slice(0,AUDIT_PAGE_SIZE),hasNext:items.length>AUDIT_PAGE_SIZE};
}
