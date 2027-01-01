import { sql, type SQL } from "drizzle-orm";
import type { AppDatabase } from "../../../db/connection";
import { classificationGroups, parsePortfolioSnapshot, type PortfolioSnapshot } from "../domain/portfolio-snapshot";
import { PAGE_SIZE, emptyFacets, type PortfolioFacets, type PortfolioQuery } from "../application/portfolio-discovery";
import type { PortfolioItemType } from "../domain/portfolio-item";
import type { PublicationStatus } from "../../publication/domain/publication";

type Executor = Pick<AppDatabase,"execute">;
type Aggregate = {id:string; type:PortfolioItemType; version:number; status:PublicationStatus;
  draftRevisionId:string|null; publishedRevisionId:string|null; seedKey:string|null};
type Revision = {id:string; version:number; createdAt:Date|string; snapshot:PortfolioSnapshot};
type ListRow = Pick<PortfolioSnapshot,"name"|"slug"|"type"|"summary"|"attribution"|"lifecycle"|"featured"|"categories">;
export type PublicPortfolioCard = ListRow;
export type PortfolioWorkspace = {aggregate:Aggregate; draft:Revision|null; published:Revision|null;
  history:readonly {id:string;version:number;createdAt:Date|string;name:string}[]};
export type PortfolioMutation = {ok:true;id:string;version:number} | {ok:false;reason:"not_found"|"conflict"|"invalid_input"|"slug_conflict"|"already_imported"};
const rows = <T>(result:unknown) => (result as {rows:T[]}).rows;
const one = <T>(result:unknown) => rows<T>(result)[0] ?? null;
const aggregateFields = sql`id,type,version,publication_status AS status,draft_revision_id AS "draftRevisionId",
  published_revision_id AS "publishedRevisionId",seed_key AS "seedKey"`;
const snapshotFields = sql`r.name,r.slug,r.summary,r.description,r.type,r.lifecycle,r.attribution,
  r.attribution_statement AS "attributionStatement",r.featured,r.categories,r.technologies,r.industries,r.tags,r.destinations,
  COALESCE(pd.details, jd.details) AS details`;
const detailJoins = sql`LEFT JOIN app.portfolio_product_details pd ON pd.revision_id=r.id
  LEFT JOIN app.portfolio_project_details jd ON jd.revision_id=r.id`;
const publicJoin = sql`FROM app.portfolio_items i JOIN app.portfolio_revisions r ON r.id=i.published_revision_id AND r.item_id=i.id`;
const publicWhere = sql`i.publication_status='published' AND i.published_revision_id IS NOT NULL`;
const searchVector = sql`to_tsvector('simple',r.name || ' ' || r.summary || ' ' || r.description || ' ' || r.attribution_statement)`;
const strings = (v: readonly string[]) => sql`ARRAY[${sql.join(v.map(x=>sql`${x}`),sql`,`)}]::text[]`;
const versionIsValid = (v:number) => Number.isSafeInteger(v) && v > 0;

async function locked(tx:Executor,id:string) {
  return one<Aggregate>(await tx.execute(sql`SELECT ${aggregateFields} FROM app.portfolio_items WHERE id=${id}::uuid FOR UPDATE`));
}
async function revision(tx:Executor,itemId:string,revisionId:string):Promise<Revision|null> {
  const row=one<Record<string,unknown>&{revisionId:string;revisionVersion:number;createdAt:Date|string}>(await tx.execute(sql`
    SELECT r.id AS "revisionId",r.version AS "revisionVersion",r.created_at AS "createdAt",${snapshotFields}
    FROM app.portfolio_revisions r ${detailJoins} WHERE r.item_id=${itemId}::uuid AND r.id=${revisionId}::uuid
  `));
  if (!row) return null;
  const snapshot=parsePortfolioSnapshot(row);
  return snapshot ? {id:row.revisionId,version:row.revisionVersion,createdAt:row.createdAt,snapshot} : null;
}
async function appendRevision(tx:Executor,id:string,version:number,s:PortfolioSnapshot,actor:string) {
  const record=one<{id:string}>(await tx.execute(sql`
    INSERT INTO app.portfolio_revisions(item_id,type,version,name,slug,summary,description,attribution,attribution_statement,
      lifecycle,featured,categories,technologies,industries,tags,destinations,created_by_admin_id)
    VALUES (${id}::uuid,${s.type},${version},${s.name},${s.slug},${s.summary},${s.description},${s.attribution},
      ${s.attributionStatement},${s.lifecycle},${s.featured},${strings(s.categories)},${strings(s.technologies)},
      ${strings(s.industries)},${strings(s.tags)},${JSON.stringify(s.destinations)}::jsonb,${actor}::uuid) RETURNING id
  `));
  if(!record) throw new Error("Revision insert failed");
  const table=s.type==="product" ? sql`app.portfolio_product_details` : sql`app.portfolio_project_details`;
  await tx.execute(sql`INSERT INTO ${table}(revision_id,details) VALUES (${record.id}::uuid,${JSON.stringify(s.details)}::jsonb)`);
  return record.id;
}
async function event(tx:Executor,actor:string,id:string,version:number,action:string,revisionId:string|null,outbox=true) {
  await tx.execute(sql`INSERT INTO app.audit_events(actor_admin_id,action_key,target_type,target_id,aggregate_version,revision_id,summary)
    VALUES(${actor}::uuid,${'portfolio.'+action},'portfolio_item',${id}::uuid,${version},${revisionId}::uuid,${'Portfolio '+action})`);
  if(outbox) await tx.execute(sql`INSERT INTO app.outbox_events(event_key,aggregate_type,aggregate_id,revision_id,payload)
    VALUES(${'portfolio.'+action},'portfolio_item',${id}::uuid,${revisionId}::uuid,${JSON.stringify({version})}::jsonb)`);
}
export function createPortfolioPersistence(db:AppDatabase) {
  return {
    async listAdmin(page=1) {
      return rows<Aggregate & {name:string;slug:string}>(await db.execute(sql`
        SELECT i.id,i.type,i.version,i.publication_status AS status,i.draft_revision_id AS "draftRevisionId",
          i.published_revision_id AS "publishedRevisionId",i.seed_key AS "seedKey",r.name,r.slug
        FROM app.portfolio_items i JOIN app.portfolio_revisions r ON r.id=COALESCE(i.draft_revision_id,i.published_revision_id)
        ORDER BY i.updated_at DESC,i.id LIMIT 50 OFFSET ${(page-1)*50}
      `));
    },
    async workspace(id:string,actor:string):Promise<PortfolioWorkspace|null> {
      return db.transaction(async tx=>{
        const a=one<Aggregate>(await tx.execute(sql`SELECT ${aggregateFields} FROM app.portfolio_items WHERE id=${id}::uuid`));
        if(!a) return null;
        const draft=a.draftRevisionId ? await revision(tx,id,a.draftRevisionId) : null;
        const published=a.publishedRevisionId ? await revision(tx,id,a.publishedRevisionId) : null;
        const history=rows<PortfolioWorkspace["history"][number]>(await tx.execute(sql`
          SELECT id,version,created_at AS "createdAt",name FROM app.portfolio_revisions
          WHERE item_id=${id}::uuid ORDER BY version DESC LIMIT 50
        `));
        if(draft) await event(tx,actor,id,a.version,"previewed",draft.id,false);
        return {aggregate:a,draft,published,history};
      });
    },
    async createDraft(s:PortfolioSnapshot,actor:string,seedKey?:string):Promise<PortfolioMutation> {
      const valid=parsePortfolioSnapshot(s); if(!valid) return {ok:false,reason:"invalid_input"};
      return db.transaction<PortfolioMutation>(async tx=>{
        if(seedKey){
          await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${'portfolio-seed:'+seedKey}))`);
          if(one(await tx.execute(sql`SELECT id FROM app.portfolio_items WHERE seed_key=${seedKey}`))) return {ok:false,reason:"already_imported"};
        }
        const id=crypto.randomUUID(); const contentId="portfolio:"+id;
        await tx.execute(sql`INSERT INTO app.content_records(id,content_type,source_record_id,created_by_admin_id)
          VALUES(${contentId},'portfolio_item',${id},${actor}::uuid)`);
        await tx.execute(sql`INSERT INTO app.portfolio_items(id,content_record_id,type,seed_key) VALUES(${id}::uuid,${contentId},${valid.type},${seedKey??null})`);
        const rev=await appendRevision(tx,id,1,valid,actor);
        await tx.execute(sql`UPDATE app.portfolio_items SET draft_revision_id=${rev}::uuid WHERE id=${id}::uuid`);
        await event(tx,actor,id,1,"draft_created",rev);
        return {ok:true,id,version:1};
      });
    },
    async saveDraft(id:string,expectedVersion:number,s:PortfolioSnapshot,actor:string):Promise<PortfolioMutation> {
      const valid=parsePortfolioSnapshot(s); if(!valid||!versionIsValid(expectedVersion)) return {ok:false,reason:"invalid_input"};
      return db.transaction<PortfolioMutation>(async tx=>{
        const a=await locked(tx,id); if(!a) return {ok:false,reason:"not_found"};
        if(a.version!==expectedVersion) return {ok:false,reason:"conflict"};
        if(a.type!==valid.type) return {ok:false,reason:"invalid_input"};
        const v=a.version+1, rev=await appendRevision(tx,id,v,valid,actor);
        await tx.execute(sql`UPDATE app.portfolio_items SET draft_revision_id=${rev}::uuid,version=${v},updated_at=now() WHERE id=${id}::uuid`);
        await event(tx,actor,id,v,"draft_saved",rev); return {ok:true,id,version:v};
      });
    },
    async restoreDraft(id:string,expectedVersion:number,revisionId:string,actor:string):Promise<PortfolioMutation> {
      if(!versionIsValid(expectedVersion)) return {ok:false,reason:"invalid_input"};
      return db.transaction<PortfolioMutation>(async tx=>{
        const a=await locked(tx,id); if(!a) return {ok:false,reason:"not_found"};
        if(a.version!==expectedVersion) return {ok:false,reason:"conflict"};
        const previous=await revision(tx,id,revisionId); if(!previous) return {ok:false,reason:"not_found"};
        const v=a.version+1, rev=await appendRevision(tx,id,v,previous.snapshot,actor);
        await tx.execute(sql`UPDATE app.portfolio_items SET draft_revision_id=${rev}::uuid,version=${v},updated_at=now() WHERE id=${id}::uuid`);
        await event(tx,actor,id,v,"restored_as_draft",rev); return {ok:true,id,version:v};
      });
    },
    async publish(id:string,expectedVersion:number,revisionId:string,actor:string):Promise<PortfolioMutation> {
      if(!versionIsValid(expectedVersion)) return {ok:false,reason:"invalid_input"};
      return db.transaction<PortfolioMutation>(async tx=>{
        const a=await locked(tx,id); if(!a) return {ok:false,reason:"not_found"};
        if(a.version!==expectedVersion||a.draftRevisionId!==revisionId) return {ok:false,reason:"conflict"};
        const rev=await revision(tx,id,revisionId); if(!rev) return {ok:false,reason:"invalid_input"};
        await tx.execute(sql`INSERT INTO app.portfolio_slugs(slug,item_id) VALUES(${rev.snapshot.slug},${id}::uuid) ON CONFLICT(slug) DO NOTHING`);
        const owner=one<{item_id:string}>(await tx.execute(sql`SELECT item_id FROM app.portfolio_slugs WHERE slug=${rev.snapshot.slug}`));
        if(owner?.item_id!==id) return {ok:false,reason:"slug_conflict"};
        const v=a.version+1;
        await tx.execute(sql`UPDATE app.portfolio_items SET publication_status='published',published_revision_id=${revisionId}::uuid,
          draft_revision_id=NULL,published_at=now(),version=${v},updated_at=now() WHERE id=${id}::uuid`);
        await event(tx,actor,id,v,"published",revisionId); return {ok:true,id,version:v};
      });
    },
    async withdraw(id:string,expectedVersion:number,status:"unpublished"|"archived",actor:string):Promise<PortfolioMutation> {
      if(!versionIsValid(expectedVersion)) return {ok:false,reason:"invalid_input"};
      return db.transaction<PortfolioMutation>(async tx=>{
        const a=await locked(tx,id); if(!a) return {ok:false,reason:"not_found"};
        if(a.version!==expectedVersion) return {ok:false,reason:"conflict"};
        if(a.status===status || (status==="unpublished"&&a.status!=="published")) return {ok:false,reason:"invalid_input"};
        const v=a.version+1;
        await tx.execute(sql`UPDATE app.portfolio_items SET publication_status=${status},version=${v},updated_at=now() WHERE id=${id}::uuid`);
        await event(tx,actor,id,v,status,a.publishedRevisionId); return {ok:true,id,version:v};
      });
    },
    async listPublic(query:PortfolioQuery):Promise<{items:PublicPortfolioCard[];total:number;facets:PortfolioFacets}> {
      const conditions:SQL[]=[publicWhere];
      const search=sql`websearch_to_tsquery('simple',${query.q})`;
      if(query.q) conditions.push(sql`(${searchVector} @@ ${search}
        OR position(lower(${query.q}) in lower(r.name || ' ' || r.summary || ' ' || r.description || ' ' || r.attribution_statement))>0
        OR EXISTS(SELECT 1 FROM unnest(r.categories || r.technologies || r.industries || r.tags) t(term)
          WHERE position(lower(${query.q}) in lower(t.term))>0))`);
      if(query.type.length) conditions.push(sql`r.type = ANY(${strings(query.type)})`);
      if(query.lifecycle.length) conditions.push(sql`r.lifecycle = ANY(${strings(query.lifecycle)})`);
      for(const group of classificationGroups) if(query[group].length) {
        const column=sql.identifier(group);
        conditions.push(sql`EXISTS (SELECT 1 FROM unnest(r.${column}) term WHERE lower(term) = ANY(${strings(query[group].map(x=>x.toLowerCase()))}))`);
      }
      const where=sql.join(conditions,sql` AND `);
      const order=query.sort==="alphabetical" ? sql`lower(r.name),r.slug` :
        query.sort==="newest" ? sql`i.published_at DESC,r.slug` :
        query.q ? sql`CASE WHEN lower(r.name)=lower(${query.q}) THEN 0 WHEN position(lower(${query.q}) in lower(r.name))=1 THEN 1 WHEN position(lower(${query.q}) in lower(r.name))>0 THEN 2 ELSE 3 END, ts_rank(${searchVector},${search}) DESC, r.featured DESC,lower(r.name),r.slug` :
        sql`r.featured DESC,i.published_at DESC,r.slug`;
      return db.transaction(async tx=>{
        const count=one<{count:number}>(await tx.execute(sql`SELECT count(*)::int AS count ${publicJoin} WHERE ${where}`));
        const items=rows<PublicPortfolioCard>(await tx.execute(sql`
          SELECT r.name,r.slug,r.type,r.summary,r.attribution,r.lifecycle,r.featured,r.categories
          ${publicJoin} WHERE ${where} ORDER BY ${order} LIMIT ${PAGE_SIZE} OFFSET ${(query.page-1)*PAGE_SIZE}
        `));
        const facets={...emptyFacets};
        for(const group of classificationGroups){
          const column=sql.identifier(group);
          facets[group]=rows<{term:string}>(await tx.execute(sql`SELECT DISTINCT term ${publicJoin}
            CROSS JOIN LATERAL unnest(r.${column}) AS t(term) WHERE ${publicWhere} ORDER BY term LIMIT 50`)).map(x=>x.term);
        }
        return {items,total:count?.count??0,facets};
      });
    },
    async publicDetail(slug:string):Promise<{snapshot:PortfolioSnapshot;canonicalSlug:string}|null>{
      const row=one<Record<string,unknown>>(await db.execute(sql`SELECT ${snapshotFields} ${publicJoin} ${detailJoins}
        JOIN app.portfolio_slugs s ON s.item_id=i.id WHERE ${publicWhere} AND s.slug=${slug} LIMIT 1`));
      const snapshot=parsePortfolioSnapshot(row); return snapshot?{snapshot,canonicalSlug:snapshot.slug}:null;
    },
  };
}
