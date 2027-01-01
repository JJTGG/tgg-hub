import {parseContentDetails,type ContentDetails} from "../../site-content/domain/content";
import {sql,type SQL} from "drizzle-orm";
import type {AppDatabase} from "../../../db/connection";
import {parsePortfolioSnapshot,classificationGroups} from "../../portfolio/domain/portfolio-snapshot";
import {createOrganisationPersistence} from "../../organisation/infrastructure/organisation-persistence";
import {getPublicOrganisationSite} from "../../organisation/application/get-public-organisation-experience";
import {type Collection,type Query,type Endpoint,type RelationInput,page} from "../domain/contract";
const rows=<T>(r:unknown)=>(r as {rows:T[]}).rows;
const publicPortfolio=sql`FROM app.portfolio_items i JOIN app.portfolio_revisions r ON r.id=i.published_revision_id AND r.item_id=i.id`;
const eligible=sql`i.publication_status='published' AND i.published_revision_id IS NOT NULL`;
const publicContent=sql`FROM app.site_content_items i JOIN app.site_content_revisions r ON r.id=i.published_revision_id AND r.item_id=i.id`;
const contentEligible=sql`i.status='published' AND i.published_revision_id IS NOT NULL`;
const publicEndpointCte=sql`WITH endpoints AS (
 SELECT i.id,i.type,r.slug,r.name AS title ${publicPortfolio} WHERE ${eligible}
 UNION ALL
 SELECT i.id,i.kind AS type,i.slug,r.title ${publicContent} WHERE ${contentEligible}
)`;
const kind={services:"service",partnerships:"partnership",resources:"resource"} as const;
const strings=(v:string[])=>sql`ARRAY[${sql.join(v.map(x=>sql`${x}`),sql`,`)}]::text[]`;
type CollectionRecord={id:string;slug:string;title:string;description:string;href:string|null;details:ContentDetails};
type PortfolioCard={id:string;slug:string;name:string;type:string;summary:string;attribution:string;lifecycle:string;featured:boolean;categories:string[];technologies:string[];industries:string[];tags:string[]};
export async function consumeApiQuota(db:AppDatabase,key:string,windowEnd:Date,now:Date,limit=120){
 // One atomic counter, scoped to public API only. Expired ephemeral counters are cleaned in bounded batches.
 return db.transaction(async tx=>{
  const result=rows<{requests:number}>(await tx.execute(sql`INSERT INTO app.public_api_rate_buckets(bucket_key,window_end,requests)
    VALUES(${key},${windowEnd},1) ON CONFLICT(bucket_key) DO UPDATE SET requests=app.public_api_rate_buckets.requests+1
    WHERE app.public_api_rate_buckets.requests<${limit} RETURNING requests`));
  if(result[0]?.requests===1)await tx.execute(sql`DELETE FROM app.public_api_rate_buckets WHERE bucket_key IN
    (SELECT bucket_key FROM app.public_api_rate_buckets WHERE window_end<${now} ORDER BY window_end LIMIT 100 FOR UPDATE SKIP LOCKED)`);
  return result.length>0;
 });
}
export async function readOrganisation(db:AppDatabase){return (await getPublicOrganisationSite(createOrganisationPersistence(db).publicReadRepository)).organisation;}
export async function readPortfolio(db:AppDatabase,q:Query){
 const conditions:SQL[]=[eligible,sql`r.slug COLLATE "C">${q.after}`];
 if(q.q)conditions.push(sql`(to_tsvector('simple',r.name || ' ' || r.summary || ' ' || r.description || ' ' || r.attribution_statement) @@ websearch_to_tsquery('simple',${q.q}) OR position(lower(${q.q}) in lower(r.name))>0 OR EXISTS(SELECT 1 FROM unnest(r.categories || r.technologies || r.industries || r.tags) t(term) WHERE position(lower(${q.q}) in lower(t.term))>0))`);
 if(q.type.length)conditions.push(sql`r.type=ANY(${strings(q.type)})`);
 if(q.lifecycle.length)conditions.push(sql`r.lifecycle=ANY(${strings(q.lifecycle)})`);
 for(const group of classificationGroups)if(q[group].length)conditions.push(sql`EXISTS(SELECT 1 FROM unnest(r.${sql.identifier(group)}) t(term) WHERE lower(t.term)=ANY(${strings(q[group])}))`);
 const result=rows<PortfolioCard>(await db.execute(sql`SELECT i.id,r.slug,r.name,r.type,r.summary,r.attribution,r.lifecycle,r.featured,r.categories,r.technologies,r.industries,r.tags ${publicPortfolio} WHERE ${sql.join(conditions,sql` AND `)} ORDER BY r.slug COLLATE "C" LIMIT ${q.limit+1}`));
 return page("portfolio",q,result,x=>x.slug);
}
export async function readPortfolioDetail(db:AppDatabase,slug:string){
 const row=rows<Record<string,unknown>&{id:string}>(await db.execute(sql`SELECT i.id,r.slug,r.name,r.type,r.summary,r.description,r.attribution,r.attribution_statement AS "attributionStatement",r.lifecycle,r.featured,r.categories,r.technologies,r.industries,r.tags,r.destinations,COALESCE(pd.details,jd.details) AS details
 ${publicPortfolio} JOIN app.portfolio_slugs s ON s.item_id=i.id
 LEFT JOIN app.portfolio_product_details pd ON pd.revision_id=r.id LEFT JOIN app.portfolio_project_details jd ON jd.revision_id=r.id
 WHERE ${eligible} AND s.slug=${slug} LIMIT 1`))[0];
 if(!row)return null;
 const snapshot=parsePortfolioSnapshot(row);
 if(!snapshot)throw new Error("Invalid published snapshot");
 return {id:row.id,...snapshot};
}
export async function readContent(db:AppDatabase,resource:keyof typeof kind,q:Query){
 const result=rows<CollectionRecord>(await db.execute(sql`SELECT i.id,i.slug,r.title,r.description,r.href,r.details ${publicContent}
 WHERE ${contentEligible} AND i.kind=${kind[resource]} AND i.slug COLLATE "C">${q.after}
 AND (${q.q}='' OR position(lower(${q.q}) in lower(r.title || ' ' || r.description))>0)
 ORDER BY i.slug COLLATE "C" LIMIT ${q.limit+1}`));
 return page(resource,q,result.map(x=>({...x,details:parseContentDetails(kind[resource],x.details)??{}})),x=>x.slug);
}
export async function readContentDetail(db:AppDatabase,resource:keyof typeof kind,slug:string){
 const record=rows<CollectionRecord>(await db.execute(sql`SELECT i.id,i.slug,r.title,r.description,r.href,r.details ${publicContent}
 WHERE ${contentEligible} AND i.kind=${kind[resource]} AND i.slug=${slug} LIMIT 1`))[0]??null;
 return record?{...record,details:parseContentDetails(kind[resource],record.details)??{}}:null;
}
export async function classifications(db:AppDatabase,q:Query){
 // Compatibility projection: canonical case-insensitive labels from published snapshots, not a mutable vocabulary.
 const data=rows<{key:string;group:string;label:string;recordCount:number}>(await db.execute(sql`WITH terms AS (
 SELECT i.id,t.group_key,t.term ${publicPortfolio}
 CROSS JOIN LATERAL (VALUES ('categories',r.categories),('technologies',r.technologies),('industries',r.industries),('tags',r.tags)) g(group_key,terms)
 CROSS JOIN LATERAL unnest(g.terms) x(term)
 CROSS JOIN LATERAL (SELECT g.group_key,trim(x.term) AS term) t
 WHERE ${eligible} AND length(t.term) BETWEEN 1 AND 80 AND (${q.group}='' OR t.group_key=${q.group})
 ), grouped AS (
 SELECT group_key || ':' || lower(term) AS key,group_key AS "group",min(term COLLATE "C") AS label,count(DISTINCT id)::int AS "recordCount"
 FROM terms WHERE (${q.q}='' OR position(lower(${q.q}) in lower(term))>0) GROUP BY group_key,lower(term)
 ) SELECT key,"group",label,"recordCount" FROM grouped WHERE key COLLATE "C">${q.after} ORDER BY key COLLATE "C" LIMIT ${q.limit+1}`));
 return page("classifications",q,data,x=>x.key);
}
type Relationship={id:string;relationshipType:string;source:Endpoint;target:Endpoint};
export async function readRelationships(db:AppDatabase,q:Query){
 const data=rows<Relationship>(await db.execute(sql`${publicEndpointCte}
 SELECT l.id,l.relationship_type AS "relationshipType",
 jsonb_build_object('id',s.id,'type',s.type,'slug',s.slug,'title',s.title) AS source,
 jsonb_build_object('id',t.id,'type',t.type,'slug',t.slug,'title',t.title) AS target
 FROM app.content_relationships l JOIN endpoints s ON s.id=l.source_id AND s.type=l.source_type
 JOIN endpoints t ON (t.id=l.target_portfolio_id AND t.type=l.target_portfolio_type) OR (t.id=l.target_content_id AND t.type IN ('service','partnership','resource'))
 WHERE l.status='published' AND l.id::text COLLATE "C">${q.after}
 AND (${q.q}='' OR position(lower(${q.q}) in lower(s.title || ' ' || t.title))>0)
 ORDER BY l.id::text COLLATE "C" LIMIT ${q.limit+1}`));
 return page("relationships",q,data,x=>x.id);
}
export async function readCollection(db:AppDatabase,resource:Collection,q:Query){
 switch(resource){case "portfolio":return readPortfolio(db,q);case "classifications":return classifications(db,q);case "relationships":return readRelationships(db,q);default:return readContent(db,resource,q);}
}
export async function listRelationshipWorkspace(db:AppDatabase){
 const endpoints=rows<Endpoint>(await db.execute(sql`${publicEndpointCte} SELECT id,type,slug,title FROM endpoints ORDER BY type,title,id LIMIT 500`));
 const relationships=rows<{id:string;sourceId:string;targetId:string;relationshipType:string;status:string;version:number}>(await db.execute(sql`SELECT id,source_id AS "sourceId",COALESCE(target_portfolio_id,target_content_id) AS "targetId",relationship_type AS "relationshipType",status,version FROM app.content_relationships ORDER BY created_at DESC,id LIMIT 200`));
 return {endpoints,relationships};
}
export async function mutateRelationship(db:AppDatabase,actor:string,action:{kind:"create";input:RelationInput}|{kind:"archive";id:string;version:number}){
 return db.transaction(async tx=>{
  const grant=rows(await tx.execute(sql`SELECT 1 FROM app.admin_role_assignments g JOIN app.admin_profiles a ON a.id=g.admin_profile_id WHERE a.id=${actor}::uuid AND a.status='active' AND g.revoked_at IS NULL AND g.module_key='platform' AND g.role='owner'`))[0];
  if(!grant)return {ok:false,reason:"not_authorized"} as const;
  let id:string,version:number,key:string;
  if(action.kind==="create"){
   const v=action.input;
   const source=rows(await tx.execute(sql`SELECT id FROM app.portfolio_items WHERE id=${v.sourceId}::uuid AND type=${v.sourceType} AND publication_status='published' FOR SHARE`))[0];
   const portfolio=v.targetType==="product"||v.targetType==="project";
   const target=rows(await tx.execute(portfolio?sql`SELECT id FROM app.portfolio_items WHERE id=${v.targetId}::uuid AND type=${v.targetType} AND publication_status='published' FOR SHARE`:sql`SELECT id FROM app.site_content_items WHERE id=${v.targetId}::uuid AND kind=${v.targetType} AND status='published' FOR SHARE`))[0];
   if(!source||!target)return {ok:false,reason:"not_found"} as const;
   const inserted=rows<{id:string;version:number}>(await tx.execute(sql`INSERT INTO app.content_relationships(source_id,source_type,target_portfolio_id,target_portfolio_type,target_content_id,relationship_type,created_by_admin_id)
   VALUES(${v.sourceId}::uuid,${v.sourceType},${portfolio?v.targetId:null}::uuid,${portfolio?v.targetType:null},${portfolio?null:v.targetId}::uuid,${v.relationshipType},${actor}::uuid) ON CONFLICT DO NOTHING RETURNING id,version`))[0];
   if(!inserted)return {ok:false,reason:"conflict"} as const;
   id=inserted.id;version=inserted.version;key="published";
  }else{
   const updated=rows<{id:string;version:number}>(await tx.execute(sql`UPDATE app.content_relationships SET status='archived',version=version+1,updated_at=now() WHERE id=${action.id}::uuid AND status='published' AND version=${action.version} RETURNING id,version`))[0];
   if(!updated)return {ok:false,reason:"conflict"} as const;
   id=updated.id;version=updated.version;key="archived";
  }
  await tx.execute(sql`INSERT INTO app.audit_events(actor_admin_id,action_key,target_type,target_id,aggregate_version,summary) VALUES(${actor}::uuid,${"relationship."+key},'content_relationship',${id}::uuid,${version},${"Relationship "+key})`);
  return {ok:true,id,version} as const;
 });
}
