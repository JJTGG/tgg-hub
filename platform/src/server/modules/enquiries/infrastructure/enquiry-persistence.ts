import { sql } from "drizzle-orm";
import type { AppDatabase } from "../../../db/connection";
import { nextStatuses, type EnquiryInput, type EnquiryAction, type EnquiryType, type EnquiryStatus } from "../domain/enquiry";
const rows=<T>(r:unknown)=> (r as {rows:T[]}).rows;
type Receipt={id:string;reference:string;request_digest:string};
type Summary={id:string;reference:string;type:EnquiryType;status:EnquiryStatus;name:string;version:number;assigned_admin_id:string|null;assignee:string|null;created_at:string;updated_at:string};
type Detail=Summary & {email:string;message:string;topic:string;organisation:string|null};
type Activity={kind:string;version:number;actor:string|null;old_status:string|null;new_status:string|null;old_assignee:string|null;new_assignee:string|null;body:string|null;direction:string|null;channel:string|null;created_at:string};
type Notification={event_key:string;processed_at:string|null;attempts:number;state:string;last_error_code:string|null};
export type EnquiryDetail = {enquiry:Detail;activity:Activity[];notifications:Notification[];assignees:{id:string;display_name:string}[]};
export type SubmissionResult = {ok:true;reference:string;duplicate:boolean}|{ok:false;reason:"conflict"|"rate_limited"};
export type ActionResult = {ok:true}|{ok:false;reason:"not_found"|"conflict"|"invalid_transition"|"invalid_assignee"|"not_authorized"};
const eligible=sql`p.status='active' AND EXISTS (SELECT 1 FROM app.admin_role_assignments g WHERE g.admin_profile_id=p.id AND g.revoked_at IS NULL AND ((g.module_key='platform' AND g.role='owner') OR (g.module_key='enquiries' AND g.role IN ('owner','administrator'))))`;
const summary=sql`e.id,e.reference,e.type,e.status,e.name,e.version,e.assigned_admin_id,p.display_name AS assignee,e.created_at,e.updated_at`;

export async function submitEnquiry(database:AppDatabase,input:EnquiryInput,digest:string,buckets:readonly {key:string;limit:number}[],windowEnd:Date):Promise<SubmissionResult>{
  return database.transaction(async tx=>{
    // Serialise the idempotency key and rate counters. A duplicate retries the original request without consuming quota.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${"enquiry:"+input.submissionId},0))`);
    const prior=rows<Receipt>(await tx.execute(sql`SELECT id,reference,request_digest FROM app.enquiries WHERE submission_id=${input.submissionId}::uuid`))[0];
    if(prior)return prior.request_digest===digest?{ok:true,reference:prior.reference,duplicate:true}:{ok:false,reason:"conflict"};
    for(const bucket of [...buckets].sort((a,b)=>a.key.localeCompare(b.key))){
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${"rate:"+bucket.key},0))`);
      const current=rows<{submissions:number}>(await tx.execute(sql`SELECT submissions FROM app.enquiry_rate_buckets WHERE bucket_key=${bucket.key}`))[0];
      if(current && current.submissions>=bucket.limit)return {ok:false,reason:"rate_limited"};
    }
    for(const bucket of buckets){
      await tx.execute(sql`INSERT INTO app.enquiry_rate_buckets(bucket_key,window_end,submissions) VALUES(${bucket.key},${windowEnd.toISOString()}::timestamptz,1) ON CONFLICT(bucket_key) DO UPDATE SET submissions=app.enquiry_rate_buckets.submissions+1`);
    }
    // Short-lived keyed fingerprints only; no raw network identifiers are persisted.
    await tx.execute(sql`DELETE FROM app.enquiry_rate_buckets WHERE bucket_key IN (SELECT bucket_key FROM app.enquiry_rate_buckets WHERE window_end<now() ORDER BY window_end LIMIT 100)`);
    const reference="TGG-"+crypto.randomUUID().replace(/-/g,"").slice(0,24).toUpperCase();
    const [created]=rows<Receipt>(await tx.execute(sql`INSERT INTO app.enquiries(reference,submission_id,request_digest,type,name,email,message) VALUES(${reference},${input.submissionId}::uuid,${digest},${input.type},${input.name},${input.email},${input.message}) RETURNING id,reference,request_digest`));
    if(!created)throw new Error("enquiry_insert_failed");
    if(input.type==="general")await tx.execute(sql`INSERT INTO app.enquiry_general_details(enquiry_id,topic) VALUES(${created.id}::uuid,${input.topic})`);
    if(input.type==="service")await tx.execute(sql`INSERT INTO app.enquiry_service_details(enquiry_id,topic) VALUES(${created.id}::uuid,${input.topic})`);
    if(input.type==="partnership")await tx.execute(sql`INSERT INTO app.enquiry_partnership_details(enquiry_id,topic,organisation) VALUES(${created.id}::uuid,${input.topic},${input.organisation})`);
    await tx.execute(sql`INSERT INTO app.enquiry_activity(enquiry_id,version,kind,new_status) VALUES(${created.id}::uuid,1,'submitted','new')`);
    for(const event of ["enquiry.acknowledgement.requested","enquiry.internal_notification.requested"]){
      await tx.execute(sql`INSERT INTO app.outbox_events(event_key,aggregate_type,aggregate_id,payload) VALUES(${event},'enquiry',${created.id}::uuid,jsonb_build_object('reference',${reference}::text,'type',${input.type}::text))`);
    }
    return {ok:true,reference,duplicate:false};
  });
}
export async function listEnquiries(database:AppDatabase,filter:{type:string;status:string;page:number}){
  const conditions=sql`(${filter.type}='' OR e.type=${filter.type}) AND (${filter.status}='' OR e.status=${filter.status})`;
  const items=rows<Summary>(await database.execute(sql`SELECT ${summary} FROM app.enquiries e LEFT JOIN app.admin_profiles p ON p.id=e.assigned_admin_id WHERE ${conditions} ORDER BY e.created_at DESC,e.id LIMIT 25 OFFSET ${(filter.page-1)*25}`));
  const [count]=rows<{total:number}>(await database.execute(sql`SELECT count(*)::int AS total FROM app.enquiries e WHERE ${conditions}`));
  return {items,total:count?.total??0};
}
export async function getEnquiry(database:AppDatabase,id:string):Promise<EnquiryDetail|null>{
  const [enquiry]=rows<Detail>(await database.execute(sql`SELECT ${summary},e.email,e.message,COALESCE(g.topic,s.topic,h.topic) AS topic,h.organisation FROM app.enquiries e LEFT JOIN app.admin_profiles p ON p.id=e.assigned_admin_id LEFT JOIN app.enquiry_general_details g ON g.enquiry_id=e.id LEFT JOIN app.enquiry_service_details s ON s.enquiry_id=e.id LEFT JOIN app.enquiry_partnership_details h ON h.enquiry_id=e.id WHERE e.id=${id}::uuid`));
  if(!enquiry)return null;
  const activity=rows<Activity>(await database.execute(sql`SELECT a.kind,a.version,actor.display_name AS actor,a.old_status,a.new_status,oa.display_name AS old_assignee,na.display_name AS new_assignee,a.body,a.direction,a.channel,a.created_at FROM app.enquiry_activity a LEFT JOIN app.admin_profiles actor ON actor.id=a.actor_admin_id LEFT JOIN app.admin_profiles oa ON oa.id=a.old_assignee LEFT JOIN app.admin_profiles na ON na.id=a.new_assignee WHERE a.enquiry_id=${id}::uuid ORDER BY a.version DESC LIMIT 200`));
  const migration=await database.execute(sql`SELECT to_regclass('app.enquiry_notification_delivery') IS NOT NULL AS ready`);
  const notifications=migration.rows[0]?.ready===true?rows<Notification>(await database.execute(sql`SELECT o.event_key,o.processed_at,COALESCE(d.attempts,o.attempts) AS attempts,COALESCE(d.state,'queued') AS state,d.last_error_code FROM app.outbox_events o LEFT JOIN app.enquiry_notification_delivery d ON d.event_id=o.id WHERE o.aggregate_type='enquiry' AND o.aggregate_id=${id}::uuid ORDER BY o.created_at,o.event_key`)):rows<Notification>(await database.execute(sql`SELECT o.event_key,o.processed_at,o.attempts,'queued' AS state,NULL::text AS last_error_code FROM app.outbox_events o WHERE o.aggregate_type='enquiry' AND o.aggregate_id=${id}::uuid ORDER BY o.created_at,o.event_key`));
  const assignees=rows<{id:string;display_name:string}>(await database.execute(sql`SELECT p.id,p.display_name FROM app.admin_profiles p WHERE ${eligible} ORDER BY p.display_name,p.id`));
  return {enquiry,activity,notifications,assignees};
}
export async function actOnEnquiry(database:AppDatabase,actorId:string,action:EnquiryAction):Promise<ActionResult>{
  return database.transaction(async tx=>{
    const actor=rows<{id:string}>(await tx.execute(sql`SELECT p.id FROM app.admin_profiles p WHERE p.id=${actorId}::uuid AND ${eligible}`))[0];
    if(!actor)return {ok:false,reason:"not_authorized"};
    const [item]=rows<Pick<Summary,"id"|"type"|"status"|"assigned_admin_id"|"version">>(await tx.execute(sql`SELECT id,type,status,assigned_admin_id,version FROM app.enquiries WHERE id=${action.id}::uuid FOR UPDATE`));
    if(!item)return {ok:false,reason:"not_found"};
    if(item.version!==action.version)return {ok:false,reason:"conflict"};
    let status=item.status, assignee=item.assigned_admin_id;
    if(action.action==="status"){
      if(!nextStatuses(item.type,item.status).includes(action.status))return {ok:false,reason:"invalid_transition"};
      status=action.status;
    }
    if(action.action==="assign"){
      if(action.adminId && !rows<{id:string}>(await tx.execute(sql`SELECT p.id FROM app.admin_profiles p WHERE p.id=${action.adminId}::uuid AND ${eligible}`))[0])return {ok:false,reason:"invalid_assignee"};
      assignee=action.adminId;
      if(assignee===item.assigned_admin_id)return {ok:false,reason:"conflict"};
    }
    const version=item.version+1;
    await tx.execute(sql`UPDATE app.enquiries SET status=${status},assigned_admin_id=${assignee}::uuid,version=${version},updated_at=now() WHERE id=${item.id}::uuid`);
    await tx.execute(sql`INSERT INTO app.enquiry_activity(enquiry_id,version,kind,actor_admin_id,old_status,new_status,old_assignee,new_assignee,body,direction,channel) VALUES(${item.id}::uuid,${version},${action.action},${actorId}::uuid,${action.action==="status"?item.status:null},${action.action==="status"?status:null},${action.action==="assign"?item.assigned_admin_id:null}::uuid,${action.action==="assign"?assignee:null}::uuid,${action.action==="note"||action.action==="communication"?action.body:null},${action.action==="communication"?action.direction:null},${action.action==="communication"?action.channel:null})`);
    // General audit history deliberately excludes visitor PII and private notes.
    await tx.execute(sql`INSERT INTO app.audit_events(actor_admin_id,action_key,target_type,target_id,aggregate_version,summary) VALUES(${actorId}::uuid,${"enquiry."+action.action},'enquiry',${item.id}::uuid,${version},${"Enquiry "+action.action+" recorded"})`);
    return {ok:true};
  });
}
