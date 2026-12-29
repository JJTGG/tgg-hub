import { sql } from "drizzle-orm";
import type { AppDatabase } from "../../../db/connection";
export type NotificationSettings={account:string;token:string;sender:string;internal:string;allowlist:string[]};
export type NotificationMessage={to:string;subject:string;text:string};
export type DeliveryResult={state:"accepted";messageId:string}|{state:"retry"|"failed"|"uncertain";code:string};
export type Transport=(message:NotificationMessage)=>Promise<DeliveryResult>;
const rows=<T>(r:unknown)=>(r as {rows:T[]}).rows;
const email=(s:string)=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
export function settings(env:{NOTIFICATION_EMAIL_ACCOUNT?:string;NOTIFICATION_EMAIL_TOKEN?:string;NOTIFICATION_EMAIL_FROM?:string;NOTIFICATION_EMAIL_INTERNAL?:string;NOTIFICATION_EMAIL_ALLOWLIST?:string}):NotificationSettings|null{
 const account=env.NOTIFICATION_EMAIL_ACCOUNT??"",token=env.NOTIFICATION_EMAIL_TOKEN??"",sender=env.NOTIFICATION_EMAIL_FROM??"",internal=env.NOTIFICATION_EMAIL_INTERNAL??"",allowlist=(env.NOTIFICATION_EMAIL_ALLOWLIST??"").split(",").map(x=>x.trim().toLowerCase()).filter(email);
 // This preview can send only to explicit verified, operator-controlled addresses.
 if(!/^[a-f0-9]{32}$/.test(account)||!token||!email(sender)||!email(internal)||!allowlist.includes(internal.toLowerCase()))return null;
 return {account,token,sender,internal,allowlist};
}
export function cloudflareTransport(config:NotificationSettings):Transport{
 return async message=>{
  try{
   const r=await fetch("https://api.cloudflare.com/client/v4/accounts/"+config.account+"/email/sending/send",{method:"POST",headers:{"Authorization":"Bearer "+config.token,"Content-Type":"application/json"},body:JSON.stringify({from:config.sender,to:message.to,subject:message.subject,text:message.text}),signal:AbortSignal.timeout(12000),redirect:"error"});
   if(r.status===429)return {state:"retry",code:"provider_rate_limited"};
   if(r.status>=400&&r.status<500)return {state:"failed",code:"provider_rejected"};
   if(!r.ok)return {state:"uncertain",code:"provider_response_uncertain"};
   const result=await r.json() as {success?:boolean;result?:{message_id?:string;messageId?:string}};
   const id=result.result?.message_id??result.result?.messageId;
   return result.success===true&&typeof id==="string"&&id.length>0&&id.length<=250?{state:"accepted",messageId:id}:{state:"uncertain",code:"provider_receipt_uncertain"};
  }catch{return {state:"uncertain",code:"transport_uncertain"};}
 };
}
type Job={event_id:string;event_key:string;reference:string;type:string;email:string;status:string;created_at:string;attempts:number};
export function messageFor(job:Job,config:NotificationSettings):NotificationMessage|null{
 const recipient=job.event_key==="enquiry.acknowledgement.requested"?job.email:config.internal;
 if(!config.allowlist.includes(recipient.toLowerCase())||/\.(test|invalid|example|localhost)$/i.test(job.email)||/@(?:[^@]+\.)?example\.(com|org|net)$/i.test(job.email)||["closed","spam"].includes(job.status)||Date.now()-new Date(job.created_at).getTime()>86400000)return null;
 return {to:recipient,subject:"TGG HUB — "+(job.event_key==="enquiry.acknowledgement.requested"?"Enquiry received":"New enquiry recorded"),text:"Reference: "+job.reference+"\n\n"+(job.event_key==="enquiry.acknowledgement.requested"?"We have received your enquiry. This receipt does not constitute a commitment. Keep the reference for follow-up.":"A "+job.type+" enquiry is waiting in the private administration inbox.")};
}
export async function processNotifications(db:AppDatabase,config:NotificationSettings|null,transport:Transport|null,limit=10){
 if(!config||!transport)return {configured:false,processed:0};
 let processed=0;
 for(let i=0;i<Math.min(Math.max(limit,1),10);i++){
  const token=crypto.randomUUID();
  const job=await db.transaction(async tx=>{
   await tx.execute(sql`UPDATE app.enquiry_notification_delivery SET state='uncertain',last_error_code='lease_expired',updated_at=now() WHERE state='sending' AND lease_until<now()`);
   await tx.execute(sql`INSERT INTO app.enquiry_notification_delivery(event_id) SELECT o.id FROM app.outbox_events o JOIN app.enquiries e ON e.id=o.aggregate_id WHERE o.aggregate_type='enquiry' AND o.event_key IN ('enquiry.acknowledgement.requested','enquiry.internal_notification.requested') AND o.processed_at IS NULL AND NOT EXISTS(SELECT 1 FROM app.enquiry_notification_delivery d WHERE d.event_id=o.id) ORDER BY o.created_at LIMIT 100 ON CONFLICT DO NOTHING`);
   const [item]=rows<Job>(await tx.execute(sql`SELECT d.event_id,o.event_key,e.reference,e.type,e.email,e.status,e.created_at,d.attempts FROM app.enquiry_notification_delivery d JOIN app.outbox_events o ON o.id=d.event_id JOIN app.enquiries e ON e.id=o.aggregate_id WHERE d.state IN ('queued','retry') AND d.next_attempt_at<=now() AND d.attempts<5 ORDER BY d.next_attempt_at,d.event_id LIMIT 1 FOR UPDATE OF d SKIP LOCKED`));
   if(!item)return null;
   await tx.execute(sql`UPDATE app.enquiry_notification_delivery SET state='sending',attempts=attempts+1,claim_token=${token}::uuid,lease_until=now()+interval '2 minutes',updated_at=now() WHERE event_id=${item.event_id}::uuid`);
   return item;
  });
  if(!job)break;
  const msg=messageFor(job,config);
  let result:DeliveryResult|{state:"suppressed";code:string};
  if(!msg)result={state:"suppressed",code:"preview_recipient_or_record_ineligible"};
  else {try{result=await transport(msg);}catch{result={state:"uncertain",code:"transport_uncertain"};}}
  const state=result.state==="retry"&&job.attempts+1>=5?"failed":result.state;
  const code=result.state==="accepted"?null:result.code;
  const messageId=result.state==="accepted"?result.messageId:null;
  const delay=60*2**job.attempts;
  await db.execute(sql`UPDATE app.enquiry_notification_delivery SET state=${state},provider_message_id=${messageId},last_error_code=${code},next_attempt_at=now()+(${delay}::int * interval '1 second'),claim_token=NULL,lease_until=NULL,updated_at=now() WHERE event_id=${job.event_id}::uuid AND claim_token=${token}::uuid AND state='sending'`);
  processed++;
 }
 return {configured:true,processed};
}
