import {sql} from "drizzle-orm";
import type {AppDatabase} from "../../../db/connection";
import {parsePartnerAction,type PartnerAction} from "../domain/partner";
const rows=<T>(r:unknown)=>(r as {rows:T[]}).rows;
export type Identity={id:string;name:string;identityType:string;website:string|null;status:string;version:number};
export type Partnership={id:string;partnerId:string;title:string;scope:string;verificationReference:string;status:string;version:number;verifiedAt:string};
export async function partnerWorkspace(db:AppDatabase){
 return {identities:rows<Identity>(await db.execute(sql`SELECT id,name,identity_type AS "identityType",website,status,version FROM app.partner_identities ORDER BY created_at DESC,id LIMIT 200`)),relationships:rows<Partnership>(await db.execute(sql`SELECT id,partner_id AS "partnerId",title,scope,verification_reference AS "verificationReference",status,version,verified_at AS "verifiedAt" FROM app.verified_partnerships ORDER BY verified_at DESC,id LIMIT 200`))};
}
export async function publishedPartners(db:AppDatabase){
 return rows<{id:string;name:string;website:string|null;title:string;scope:string}>(await db.execute(sql`SELECT r.id,p.name,p.website,r.title,r.scope FROM app.verified_partnerships r JOIN app.partner_identities p ON p.id=r.partner_id WHERE p.status='active' AND r.status='published' ORDER BY r.published_at DESC,r.id LIMIT 100`));
}
export async function mutatePartner(db:AppDatabase,actor:string,input:PartnerAction){
 const v=parsePartnerAction(input);if(!v)throw Error("invalid_partner_action");
 return db.transaction(async tx=>{
  const grant=rows(await tx.execute(sql`SELECT 1 FROM app.admin_role_assignments g JOIN app.admin_profiles a ON a.id=g.admin_profile_id WHERE a.id=${actor}::uuid AND a.status='active' AND g.revoked_at IS NULL AND g.module_key='platform' AND g.role='owner'`))[0];
  if(!grant)return {ok:false,reason:"not_authorized"} as const;
  type Row={id:string;version:number};
  let record:Row|undefined;
  if(v.action==="create_identity"){
   record=rows<Row>(await tx.execute(sql`INSERT INTO app.partner_identities(name,identity_type,website,created_by_admin_id) VALUES(${v.name},${v.identityType},${v.website},${actor}::uuid) ON CONFLICT DO NOTHING RETURNING id,version`))[0];
  }else if(v.action==="record_verification"){
   const identity=rows(await tx.execute(sql`SELECT id FROM app.partner_identities WHERE id=${v.partnerId}::uuid AND status='active' FOR SHARE`))[0];
   if(!identity)return {ok:false,reason:"not_found"} as const;
   record=rows<Row>(await tx.execute(sql`INSERT INTO app.verified_partnerships(partner_id,title,scope,verification_reference,verified_by_admin_id) VALUES(${v.partnerId}::uuid,${v.title},${v.scope},${v.verificationReference},${actor}::uuid) ON CONFLICT DO NOTHING RETURNING id,version`))[0];
  }else if(v.action==="archive_identity"){
   record=rows<Row>(await tx.execute(sql`UPDATE app.partner_identities SET status='archived',version=version+1 WHERE id=${v.id}::uuid AND version=${v.version} AND status='active' RETURNING id,version`))[0];
  }else if(v.action==="publish"){
   // Lock identity first, so archiving and publication are serialised.
   const identity=rows(await tx.execute(sql`SELECT p.id FROM app.partner_identities p JOIN app.verified_partnerships r ON r.partner_id=p.id WHERE r.id=${v.id}::uuid AND p.status='active' FOR SHARE OF p`))[0];
   if(!identity)return {ok:false,reason:"not_found"} as const;
   record=rows<Row>(await tx.execute(sql`UPDATE app.verified_partnerships SET status='published',version=version+1,published_by_admin_id=${actor}::uuid,published_at=now() WHERE id=${v.id}::uuid AND version=${v.version} AND status='draft' RETURNING id,version`))[0];
  }else{
   record=rows<Row>(await tx.execute(sql`UPDATE app.verified_partnerships SET status='archived',version=version+1 WHERE id=${v.id}::uuid AND version=${v.version} AND status<>'archived' RETURNING id,version`))[0];
  }
  if(!record)return {ok:false,reason:"conflict"} as const;
  const target=v.action==="create_identity"||v.action==="archive_identity"?"partner_identity":"verified_partnership";
  await tx.execute(sql`INSERT INTO app.audit_events(actor_admin_id,action_key,target_type,target_id,aggregate_version,summary) VALUES(${actor}::uuid,${"partner."+v.action},${target},${record.id}::uuid,${record.version},${"Partner registry: "+v.action})`);
  return {ok:true,...record} as const;
 });
}
