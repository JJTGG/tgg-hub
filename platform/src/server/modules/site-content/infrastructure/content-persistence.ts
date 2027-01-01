import {sql} from "drizzle-orm";
import type {AppDatabase} from "../../../db/connection";
import {type Kind,type ContentDraft,seedContent,canManage,parseDraft,type ContentDetails} from "../domain/content";
const rows=<T>(r:unknown)=>(r as {rows:T[]}).rows;
export type ContentItem=ContentDraft&{id:string;version:number;status:"draft"|"published"|"archived";draft_revision_id:string|null;published_revision_id:string|null};
export async function listContent(db:AppDatabase,kind:Kind,published=false){
 if(published)return rows<{slug:string;title:string;description:string;href:string|null;details:ContentDetails}>(await db.execute(sql`SELECT i.slug,r.title,r.description,r.href,r.details FROM app.site_content_items i JOIN app.site_content_revisions r ON r.id=i.published_revision_id AND r.item_id=i.id WHERE i.kind=${kind} AND i.status='published' ORDER BY i.created_at,i.slug LIMIT 100`));
 return rows<ContentItem>(await db.execute(sql`SELECT i.id,i.kind,i.slug,i.version,i.status,i.draft_revision_id,i.published_revision_id,r.title,r.description,r.href,r.details FROM app.site_content_items i JOIN app.site_content_revisions r ON r.id=COALESCE(i.draft_revision_id,i.published_revision_id) AND r.item_id=i.id WHERE i.kind=${kind} ORDER BY i.created_at,i.slug LIMIT 100`));
}
export type Result={ok:true;id:string;version:number}|{ok:false;reason:"conflict"|"not_found"|"not_authorized"};
export async function saveContent(db:AppDatabase,draft:ContentDraft,actor:string,id:string|null,version:number):Promise<Result>{
 const validated=parseDraft(draft);if(!validated)throw Error("invalid_content_draft");
 return db.transaction(async tx=>{
  const grants=rows<{moduleKey:string;role:string}>(await tx.execute(sql`SELECT g.module_key AS "moduleKey",g.role::text FROM app.admin_role_assignments g JOIN app.admin_profiles a ON a.id=g.admin_profile_id WHERE a.id=${actor}::uuid AND a.status='active' AND g.revoked_at IS NULL`));
  if(!canManage(grants,draft.kind))return {ok:false,reason:"not_authorized"};
  let next=1;let itemId=id;
  if(!id){
   const [item]=rows<{id:string}>(await tx.execute(sql`INSERT INTO app.site_content_items(kind,slug) VALUES(${draft.kind},${draft.slug}) ON CONFLICT(kind,slug) DO NOTHING RETURNING id`));
   if(!item)return {ok:false,reason:"conflict"};itemId=item.id;
  }else{
   const [item]=rows<{version:number;slug:string;kind:Kind}>(await tx.execute(sql`SELECT version,slug,kind FROM app.site_content_items WHERE id=${id}::uuid FOR UPDATE`));
   if(!item)return {ok:false,reason:"not_found"};if(item.version!==version||item.slug!==draft.slug||item.kind!==draft.kind)return {ok:false,reason:"conflict"};next=version+1;
  }
  const [revision]=rows<{id:string}>(await tx.execute(sql`INSERT INTO app.site_content_revisions(item_id,version,title,description,href,details,created_by_admin_id) VALUES(${itemId}::uuid,${next},${validated.title},${validated.description},${validated.href},${JSON.stringify(validated.details??{})}::jsonb,${actor}::uuid) RETURNING id`));
  if(!revision||!itemId)throw Error("content_insert_failed");
  await tx.execute(sql`UPDATE app.site_content_items SET draft_revision_id=${revision.id}::uuid,version=${next},updated_at=now() WHERE id=${itemId}::uuid`);
  await tx.execute(sql`INSERT INTO app.audit_events(actor_admin_id,action_key,target_type,target_id,aggregate_version,summary) VALUES(${actor}::uuid,'site_content.draft_saved',${draft.kind},${itemId}::uuid,${next},'Content draft saved')`);
  return {ok:true,id:itemId,version:next};
 });
}
export async function changePublication(db:AppDatabase,kind:Kind,id:string,version:number,action:"publish"|"archive",actor:string):Promise<Result>{
 return db.transaction(async tx=>{
  const grants=rows<{moduleKey:string;role:string}>(await tx.execute(sql`SELECT g.module_key AS "moduleKey",g.role::text FROM app.admin_role_assignments g JOIN app.admin_profiles a ON a.id=g.admin_profile_id WHERE a.id=${actor}::uuid AND a.status='active' AND g.revoked_at IS NULL`));
  if(!canManage(grants,kind,true))return {ok:false,reason:"not_authorized"};
  const [item]=rows<{version:number;draft_revision_id:string|null;status:string}>(await tx.execute(sql`SELECT version,draft_revision_id,status FROM app.site_content_items WHERE id=${id}::uuid AND kind=${kind} FOR UPDATE`));
  if(!item)return {ok:false,reason:"not_found"};
  if(item.version!==version||(action==="publish"&&!item.draft_revision_id)||(action==="archive"&&item.status==="archived"))return {ok:false,reason:"conflict"};
  const next=version+1;
  if(action==="publish")await tx.execute(sql`UPDATE app.site_content_items SET published_revision_id=draft_revision_id,draft_revision_id=NULL,status='published',version=${next},updated_at=now() WHERE id=${id}::uuid`);
  else await tx.execute(sql`UPDATE app.site_content_items SET status='archived',version=${next},updated_at=now() WHERE id=${id}::uuid`);
  await tx.execute(sql`INSERT INTO app.audit_events(actor_admin_id,action_key,target_type,target_id,aggregate_version,summary) VALUES(${actor}::uuid,${"site_content."+action},${kind},${id}::uuid,${next},${"Content "+action})`);
  return {ok:true,id,version:next};
 });
}
export async function importContent(db:AppDatabase,kind:Kind,actor:string){
 let imported=0,existing=0;
 for(const entry of seedContent.filter(x=>x.kind===kind)){const result=await saveContent(db,entry,actor,null,0);if(result.ok)imported++;else if(result.reason==="conflict")existing++;else throw Error("content_import_not_authorized");}
 return {imported,existing};
}

export type PublishedContent={slug:string;title:string;description:string;href:string|null;details:ContentDetails};
export async function getPublishedContent(db:AppDatabase,kind:Kind,slug:string):Promise<PublishedContent|null>{
 return rows<PublishedContent>(await db.execute(sql`SELECT i.slug,r.title,r.description,r.href,r.details
 FROM app.site_content_items i JOIN app.site_content_revisions r ON r.id=i.published_revision_id AND r.item_id=i.id
 WHERE i.kind=${kind} AND i.slug=${slug} AND i.status='published' LIMIT 1`))[0]??null;
}
export type ContentRevision={id:string;version:number;title:string;description:string;href:string|null;details:ContentDetails;created_at:string};
export type ContentWorkspace={item:ContentItem;draft:ContentRevision|null;published:ContentRevision|null;history:ContentRevision[]};
export async function getContentWorkspace(db:AppDatabase,kind:Kind,id:string):Promise<ContentWorkspace|null>{
 return db.transaction(async tx=>{
  const [item]=rows<ContentItem>(await tx.execute(sql`SELECT i.id,i.kind,i.slug,i.version,i.status,i.draft_revision_id,i.published_revision_id,r.title,r.description,r.href,r.details
    FROM app.site_content_items i JOIN app.site_content_revisions r ON r.id=COALESCE(i.draft_revision_id,i.published_revision_id) AND r.item_id=i.id
    WHERE i.id=${id}::uuid AND i.kind=${kind} FOR SHARE OF i`));
  if(!item)return null;
  const history=rows<ContentRevision>(await tx.execute(sql`SELECT id,version,title,description,href,details,created_at FROM app.site_content_revisions
    WHERE item_id=${id}::uuid ORDER BY version DESC LIMIT 50`));
  async function selected(revisionId:string|null){
   if(!revisionId)return null;
   return history.find(r=>r.id===revisionId)??rows<ContentRevision>(await tx.execute(sql`SELECT id,version,title,description,href,details,created_at FROM app.site_content_revisions WHERE item_id=${id}::uuid AND id=${revisionId}::uuid`))[0]??null;
  }
  return {item,draft:await selected(item.draft_revision_id),published:await selected(item.published_revision_id),history};
 });
}
export async function restoreContent(db:AppDatabase,kind:Kind,id:string,version:number,revisionId:string,actor:string):Promise<Result>{
 return db.transaction(async tx=>{
  const grants=rows<{moduleKey:string;role:string}>(await tx.execute(sql`SELECT g.module_key AS "moduleKey",g.role::text FROM app.admin_role_assignments g JOIN app.admin_profiles a ON a.id=g.admin_profile_id WHERE a.id=${actor}::uuid AND a.status='active' AND g.revoked_at IS NULL`));
  if(!canManage(grants,kind))return {ok:false,reason:"not_authorized"};
  const [item]=rows<{version:number}>(await tx.execute(sql`SELECT version FROM app.site_content_items WHERE id=${id}::uuid AND kind=${kind} FOR UPDATE`));
  if(!item)return {ok:false,reason:"not_found"};
  if(item.version!==version)return {ok:false,reason:"conflict"};
  const next=version+1;
  const [revision]=rows<{id:string}>(await tx.execute(sql`INSERT INTO app.site_content_revisions(item_id,version,title,description,href,details,created_by_admin_id)
   SELECT item_id,${next},title,description,href,details,${actor}::uuid FROM app.site_content_revisions WHERE item_id=${id}::uuid AND id=${revisionId}::uuid RETURNING id`));
  if(!revision)return {ok:false,reason:"not_found"};
  await tx.execute(sql`UPDATE app.site_content_items SET draft_revision_id=${revision.id}::uuid,version=${next},updated_at=now() WHERE id=${id}::uuid`);
  await tx.execute(sql`INSERT INTO app.audit_events(actor_admin_id,action_key,target_type,target_id,aggregate_version,revision_id,summary)
    VALUES(${actor}::uuid,'site_content.restored_as_draft',${kind},${id}::uuid,${next},${revision.id}::uuid,'Content revision restored as a new draft')`);
  return {ok:true,id,version:next};
 });
}
