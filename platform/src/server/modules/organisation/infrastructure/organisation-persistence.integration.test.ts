import {mutatePartner,publishedPartners,partnerWorkspace} from "../../partners/infrastructure/partners";
import { sql } from "drizzle-orm";
import {listAudit} from "../../audit/infrastructure/audit-persistence";
import {parseQuery,type Collection} from "../../public-api/domain/contract";
import {readPortfolio,readPortfolioDetail,readContent,readContentDetail,classifications,readRelationships,mutateRelationship,consumeApiQuota} from "../../public-api/infrastructure/public-api-persistence";
import { listContent, saveContent, changePublication, importContent, getPublishedContent, getContentWorkspace, restoreContent } from "../../site-content/infrastructure/content-persistence";
import { processNotifications, type NotificationSettings, type NotificationMessage } from "../../enquiries/infrastructure/notification-delivery";
import { submitEnquiry, listEnquiries, getEnquiry, actOnEnquiry } from "../../enquiries/infrastructure/enquiry-persistence";
import type { EnquiryInput } from "../../enquiries/domain/enquiry";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { twoFactor } from "better-auth/plugins";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import { connectAppDatabase, connectAuthDatabase } from "../../../db/connection";
import { authSchema } from "../../../db/schema";
import { createAdminAuth, createAdminBootstrapAuth } from "../../../auth/admin-auth";
import { requireAdminPrincipal } from "../../../auth/require-admin";
import type {
  OrganisationConfigurationRevision,
  OrganisationProfileRevision,
} from "../domain/organisation";
import { getPublicOrganisationSite } from "../application/get-public-organisation-experience";
import { createPortfolioPersistence } from "../../portfolio/infrastructure/portfolio-persistence";
import { getPortfolioSeed } from "../../portfolio/application/portfolio-seed";
import { parsePortfolioQuery } from "../../portfolio/application/portfolio-discovery";
import { createOrganisationPersistence } from "./organisation-persistence";
import { createOrganisationAuthorizer } from "../../../auth/organisation-authorization";
import { updateOrganisationProfile } from "../application/update-organisation-profile";
import { publishOrganisationProfile } from "../application/publish-organisation-profile";
import { getOrganisationProfilePreview } from "../application/get-organisation-profile-preview";
import { getOrganisationConfigurationPreview } from "../application/get-organisation-configuration-preview";

const connectionString = process.env.PLATFORM_TEST_DATABASE_URL;
const databaseDescribe = connectionString ? describe : describe.skip;

databaseDescribe("Organisation PostgreSQL persistence", () => {
  let setupClient: Client | null = null;
  let appConnection: Awaited<ReturnType<typeof connectAppDatabase>> | null = null;
  let authConnection: Awaited<ReturnType<typeof connectAuthDatabase>> | null = null;
  let organisationId = "";
  let adminId = "";
  let seededAuthUserId = "";

  const actorUserId = () => `integration-${randomUUID()}`;
  const timestamp = () => new Date("2026-12-17T10:00:00.000Z");

  function getConnectionString(): string {
    if (!connectionString) {
      throw new Error("PLATFORM_TEST_DATABASE_URL is required for PostgreSQL integration tests.");
    }
    return connectionString;
  }

  function setupDatabase() {
    if (!setupClient) {
      throw new Error("The PostgreSQL test connection has not been initialised.");
    }
    return setupClient;
  }

  function repositories() {
    if (!appConnection) {
      throw new Error("The PostgreSQL test connection has not been initialised.");
    }
    return createOrganisationPersistence(appConnection.db);
  }

  async function countRows(table: string, where: string, value: string) {
    const result = await setupDatabase().query(
      `SELECT count(*)::int AS count FROM ${table} WHERE ${where} = $1`,
      [value],
    );
    return result.rows[0]?.count as number;
  }

  function profileSnapshot(
    slug = "tgg-hub",
  ): OrganisationProfileRevision["snapshot"] {
    return {
      name: "TGG HUB",
      slug,
      tagline: "Independent by design. Connected by purpose.",
      summary: "An independent interconnected digital ecosystem.",
      description: "A global-first portfolio of independent products and services.",
      aboutContent: "The Organisation profile draft used by the integration suite.",
    };
  }

  function configurationSnapshot(
    contentRecordIds: readonly string[] = [],
  ): OrganisationConfigurationRevision["snapshot"] {
    return {
      organisationId,
      homepageSections: [
        {
          key: "featured-work",
          title: "Featured work",
          visible: true,
          position: 0,
          contentRecordIds,
        },
      ],
      navigationItems: [
        {
          id: "portfolio",
          label: "Portfolio",
          href: "/portfolio",
          visible: true,
          position: 0,
        },
      ],
      footerLinks: [
        {
          id: "resources",
          group: "company",
          label: "Resources",
          href: "/resources",
          visible: true,
          position: 0,
        },
      ],
      officialChannels: [
        {
          id: "github",
          label: "GitHub",
          href: "https://github.com/JJTGG",
        },
      ],
      brandAssets: [],
    };
  }

  beforeAll(async () => {
    if (!connectionString) return;
    setupClient = new Client({ connectionString: getConnectionString() });
    await setupClient.connect();
  });

  beforeEach(async () => {
    await setupDatabase().query(
      'TRUNCATE TABLE app.organisations, app.admin_profiles, auth."user", app.enquiries, app.enquiry_rate_buckets, app.public_api_rate_buckets, app.outbox_events CASCADE',
    );

    seededAuthUserId = actorUserId();
    organisationId = randomUUID();
    adminId = randomUUID();

    await setupDatabase().query(
      'INSERT INTO auth."user" (id, name, email, email_verified) VALUES ($1, $2, $3, true)',
      [seededAuthUserId, "Integration Administrator", `${seededAuthUserId}@example.test`],
    );
    await setupDatabase().query(
      "INSERT INTO app.admin_profiles (id, auth_user_id, display_name, status) VALUES ($1, $2, $3, 'active')",
      [adminId, seededAuthUserId, "Integration Administrator"],
    );
    await setupDatabase().query(
      "INSERT INTO app.organisations (id, organisation_key) VALUES ($1, 'tgg-hub')",
      [organisationId],
    );
    await setupDatabase().query(
      "INSERT INTO app.organisation_profiles (organisation_id, version) VALUES ($1, 1)",
      [organisationId],
    );
    await setupDatabase().query(
      "INSERT INTO app.organisation_site_settings (organisation_id, version) VALUES ($1, 1)",
      [organisationId],
    );

    appConnection = await connectAppDatabase({ connectionString: getConnectionString() });
    authConnection = await connectAuthDatabase({ connectionString: getConnectionString() });
  });

  afterEach(async () => {
    await Promise.all([
      appConnection?.close(),
      authConnection?.close(),
    ]);
    appConnection = null;
    authConnection = null;
  });

  afterAll(async () => {
    await setupClient?.end();
  });

  it("persists confidential typed enquiries, deduplicates concurrent retries and records attributable actions atomically",async()=>{
    const db=appConnection!.db;
    await setupDatabase().query("INSERT INTO app.admin_role_assignments(admin_profile_id,module_key,role) VALUES($1,'platform','owner')",[adminId]);
    const payload:EnquiryInput={submissionId:randomUUID(),type:"service",name:"Synthetic visitor",email:"qa@example.test",topic:"website",message:"Synthetic integration work request.",organisation:""};
    const digest="a".repeat(64),key=randomUUID().replace(/-/g,"").repeat(2),buckets=[{key,limit:1}],until=new Date(Date.now()+3600000);
    const retryConnection=await connectAppDatabase({connectionString:getConnectionString()});
    const [first,second]=await Promise.all([submitEnquiry(db,payload,digest,buckets,until),submitEnquiry(retryConnection.db,payload,digest,buckets,until)]).finally(()=>retryConnection.close());
    expect(first.ok&&second.ok).toBe(true);
    if(!first.ok||!second.ok)throw new Error("Submission failed");
    expect(first.reference).toBe(second.reference);
    expect([first.duplicate,second.duplicate].sort()).toEqual([false,true]);
    expect(await submitEnquiry(db,payload,"b".repeat(64),buckets,until)).toEqual({ok:false,reason:"conflict"});
    expect(await submitEnquiry(db,{...payload,submissionId:randomUUID()},digest,buckets,until)).toEqual({ok:false,reason:"rate_limited"});
    const list=await listEnquiries(db,{type:"service",status:"new",page:1});
    const item=list.items.find(i=>i.reference===first.reference)!;
    expect(item).toBeTruthy();
    expect(JSON.stringify(item)).not.toContain(payload.email);
    expect(JSON.stringify(item)).not.toContain(payload.message);
    const details=await getEnquiry(db,item.id);
    expect(details?.enquiry).toMatchObject({email:payload.email,topic:"website",message:payload.message,status:"new"});
    expect(details?.notifications).toHaveLength(2);
    expect(details?.notifications.every(n=>n.processed_at===null)).toBe(true);
    expect(details?.activity[0]).toMatchObject({kind:"submitted",actor:null});
    expect(await actOnEnquiry(db,randomUUID(),{id:item.id,version:1,action:"status",status:"in_review"})).toEqual({ok:false,reason:"not_authorized"});
    expect(await actOnEnquiry(db,adminId,{id:item.id,version:1,action:"status",status:"qualified"})).toEqual({ok:false,reason:"invalid_transition"});
    expect(await actOnEnquiry(db,adminId,{id:item.id,version:1,action:"status",status:"in_review"})).toEqual({ok:true});
    expect(await actOnEnquiry(db,adminId,{id:item.id,version:1,action:"note",body:"Stale"})).toEqual({ok:false,reason:"conflict"});
    expect(await actOnEnquiry(db,adminId,{id:item.id,version:2,action:"assign",adminId})).toEqual({ok:true});
    expect(await actOnEnquiry(db,adminId,{id:item.id,version:3,action:"status",status:"qualified"})).toEqual({ok:true});
    expect(await actOnEnquiry(db,adminId,{id:item.id,version:4,action:"note",body:"Private test note"})).toEqual({ok:true});
    expect(await actOnEnquiry(db,adminId,{id:item.id,version:5,action:"communication",direction:"outbound",channel:"email",body:"Synthetic communication record; no message sent."})).toEqual({ok:true});
    expect((await getEnquiry(db,item.id))?.enquiry).toMatchObject({status:"qualified",assigned_admin_id:adminId,version:6});
    expect((await getEnquiry(db,item.id))?.activity.map(a=>a.kind)).toEqual(["communication","note","status","assign","status","submitted"]);
    expect(await countRows("app.audit_events","target_id",item.id)).toBe(5);
    // Service detail cannot point at a general or partnership parent.
    await expect(setupDatabase().query("INSERT INTO app.enquiry_general_details(enquiry_id,topic) VALUES($1,'general')",[item.id])).rejects.toThrow();
    for(const [type,topic] of [["general","privacy"],["partnership","research"]] as const){
      const result=await submitEnquiry(db,{...payload,submissionId:randomUUID(),type,topic,organisation:type==="partnership"?"Example":" "},digest,[],until);
      expect(result.ok).toBe(true);
      if(!result.ok)throw new Error("Typed submission failed");
      const found=(await listEnquiries(db,{type,status:"",page:1})).items.find(i=>i.reference===result.reference)!;
      expect((await getEnquiry(db,found.id))?.enquiry.topic).toBe(topic);
    }
    const grants=await db.execute(sql`SELECT has_table_privilege('tgg_hub_app_runtime','app.enquiry_activity','INSERT') AS event_insert,has_table_privilege('tgg_hub_app_runtime','app.enquiry_activity','UPDATE') AS event_update,has_table_privilege('tgg_hub_app_runtime','app.enquiry_activity','DELETE') AS event_delete,has_column_privilege('tgg_hub_app_runtime','app.enquiries','status','UPDATE') AS status_update,has_column_privilege('tgg_hub_app_runtime','app.enquiries','message','UPDATE') AS message_update,has_table_privilege('tgg_hub_auth_runtime','app.enquiries','SELECT') AS auth_read`);
    expect(grants.rows[0]).toMatchObject({event_insert:true,event_update:false,event_delete:false,status_update:true,message_update:false,auth_read:false});
  });

  it("publishes only saved content snapshots, rejects stale changes and preserves revision authorship",async()=>{
    const db=appConnection!.db;
    await setupDatabase().query("INSERT INTO app.admin_role_assignments(admin_profile_id,module_key,role) VALUES($1,'platform','owner')",[adminId]);
    expect(await importContent(db,"service",adminId)).toEqual({imported:4,existing:0});
    expect(await importContent(db,"service",adminId)).toEqual({imported:0,existing:4});
    expect(await listContent(db,"service",true)).toEqual([]);
    const draft={kind:"resource" as const,slug:"integration-resource",title:"Original title",description:"Original description",href:"/portfolio",details:{author:"Synthetic author",body:"First version"}};
    expect(await saveContent(db,draft,randomUUID(),null,0)).toEqual({ok:false,reason:"not_authorized"});
    const created=await saveContent(db,draft,adminId,null,0);
    if(!created.ok)throw Error("Content draft failed");
    expect(await changePublication(db,"resource",created.id,0,"publish",adminId)).toEqual({ok:false,reason:"conflict"});
    expect((await changePublication(db,"resource",created.id,1,"publish",adminId)).ok).toBe(true);
    const saved=await saveContent(db,{...draft,title:"Revised title",details:{body:"Revised version"}},adminId,created.id,2);
    expect(saved.ok).toBe(true);
    expect(await listContent(db,"resource",true)).toEqual([{slug:draft.slug,title:"Original title",description:draft.description,href:draft.href,details:draft.details}]);
    expect(await getPublishedContent(db,"resource",draft.slug)).toMatchObject({title:"Original title"});
    expect((await changePublication(db,"resource",created.id,3,"publish",adminId)).ok).toBe(true);
    expect((await listContent(db,"resource",true))[0].title).toBe("Revised title");
    const workspace=await getContentWorkspace(db,"resource",created.id);
    expect(workspace?.draft).toBeNull();
    expect(workspace?.published?.title).toBe("Revised title");
    expect(workspace?.history).toHaveLength(2);
    expect(await getContentWorkspace(db,"service",created.id)).toBeNull();
    const first=workspace!.history[1].id;
    expect(await restoreContent(db,"resource",created.id,4,first,randomUUID())).toEqual({ok:false,reason:"not_authorized"});
    expect(await restoreContent(db,"resource",created.id,3,first,adminId)).toEqual({ok:false,reason:"conflict"});
    expect(await restoreContent(db,"resource",created.id,4,randomUUID(),adminId)).toEqual({ok:false,reason:"not_found"});
    expect(await restoreContent(db,"resource",created.id,4,first,adminId)).toEqual({ok:true,id:created.id,version:5});
    const restored=await getContentWorkspace(db,"resource",created.id);
    expect(restored?.draft?.title).toBe("Original title");
    expect(restored?.draft?.details).toEqual(draft.details);
    expect(restored?.published?.details).toEqual({body:"Revised version"});
    expect(restored?.draft?.id).not.toBe(first);
    expect(restored?.published?.title).toBe("Revised title");
    expect(await getPublishedContent(db,"resource",draft.slug)).toMatchObject({title:"Revised title"});
    expect((await listAudit(db,1)).items).toEqual(expect.arrayContaining([expect.objectContaining({actor:"Integration Administrator",action:"site_content.restored_as_draft",targetId:created.id,version:5})]));
    expect((await changePublication(db,"resource",created.id,5,"archive",adminId)).ok).toBe(true);
    expect(await getPublishedContent(db,"resource",draft.slug)).toBeNull();
    expect(await listContent(db,"resource",true)).toEqual([]);
    const revisions=await setupDatabase().query("SELECT title,created_by_admin_id FROM app.site_content_revisions WHERE item_id=$1 ORDER BY version",[created.id]);
    expect(revisions.rows).toEqual([{title:"Original title",created_by_admin_id:adminId},{title:"Revised title",created_by_admin_id:adminId},{title:"Original title",created_by_admin_id:adminId}]);
    const privileges=await db.execute(sql`SELECT has_table_privilege('tgg_hub_app_runtime','app.site_content_revisions','UPDATE') AS edit_revision,has_table_privilege('tgg_hub_auth_runtime','app.site_content_revisions','SELECT') AS auth_read`);
    expect(privileges.rows[0]).toEqual({edit_revision:false,auth_read:false});
  });

  it("keeps identities and verification evidence private until owner-approved publication and hides archived identities",async()=>{
    const db=appConnection!.db;
    const identityInput={action:"create_identity" as const,name:"Synthetic partner",identityType:"organisation" as const,website:"https://example.test/"};
    expect(await mutatePartner(db,adminId,identityInput)).toEqual({ok:false,reason:"not_authorized"});
    await setupDatabase().query("INSERT INTO app.admin_role_assignments(admin_profile_id,module_key,role) VALUES($1,'platform','owner')",[adminId]);
    const identity=await mutatePartner(db,adminId,identityInput);
    if(!identity.ok)throw Error("Identity fixture failed");
    expect(await mutatePartner(db,adminId,identityInput)).toEqual({ok:false,reason:"conflict"});
    const relation=await mutatePartner(db,adminId,{action:"record_verification",partnerId:identity.id,title:"Synthetic collaboration",scope:"Synthetic statement",verificationReference:"Internal synthetic evidence"});
    if(!relation.ok)throw Error("Relationship fixture failed");
    expect(await publishedPartners(db)).toEqual([]);
    expect((await partnerWorkspace(db)).relationships[0].verificationReference).toBe("Internal synthetic evidence");
    expect(await mutatePartner(db,randomUUID(),{action:"publish",id:relation.id,version:1,consent:true})).toEqual({ok:false,reason:"not_authorized"});
    expect(await mutatePartner(db,adminId,{action:"publish",id:relation.id,version:2,consent:true})).toEqual({ok:false,reason:"conflict"});
    expect((await mutatePartner(db,adminId,{action:"publish",id:relation.id,version:1,consent:true})).ok).toBe(true);
    expect(await publishedPartners(db)).toEqual([{id:relation.id,name:identityInput.name,website:identityInput.website,title:"Synthetic collaboration",scope:"Synthetic statement"}]);
    expect((await mutatePartner(db,adminId,{action:"archive_identity",id:identity.id,version:1})).ok).toBe(true);
    expect(await publishedPartners(db)).toEqual([]);
    expect(await mutatePartner(db,adminId,{action:"record_verification",partnerId:identity.id,title:"Other",scope:"Other",verificationReference:"Synthetic"})).toEqual({ok:false,reason:"not_found"});
    const privileges=await db.execute(sql`SELECT has_column_privilege('tgg_hub_app_runtime','app.verified_partnerships','verification_reference','UPDATE') AS evidence_update,has_table_privilege('tgg_hub_auth_runtime','app.verified_partnerships','SELECT') AS auth_read`);
    expect(privileges.rows[0]).toEqual({evidence_update:false,auth_read:false});
  });

  it("processes notification jobs with a simulated transport, never duplicating accepted messages",async()=>{
    const db=appConnection!.db;
    const payload:EnquiryInput={submissionId:randomUUID(),type:"service",name:"Synthetic visitor",email:"qa@example.test",topic:"website",message:"Private synthetic enquiry.",organisation:""};
    const until=new Date(Date.now()+3600000);
    expect((await submitEnquiry(db,payload,"a".repeat(64),[],until)).ok).toBe(true);
    const next=await submitEnquiry(db,{...payload,submissionId:randomUUID(),email:"qa@tgg-hub-preview.dev"},"b".repeat(64),[],until);
    if(!next.ok)throw Error("Notification fixture failed");
    expect(await processNotifications(db,null,null)).toEqual({configured:false,processed:0});
    const config:NotificationSettings={account:"a".repeat(32),token:"fake-test-token",sender:"sender@tgg-hub-preview.dev",internal:"internal@tgg-hub-preview.dev",allowlist:["qa@tgg-hub-preview.dev","internal@tgg-hub-preview.dev"]};
    const messages:NotificationMessage[]=[];
    const transport=async(message:NotificationMessage)=>{messages.push(message);return {state:"accepted" as const,messageId:randomUUID()};};
    expect(await processNotifications(db,config,transport)).toEqual({configured:true,processed:4});
    expect(messages).toHaveLength(2);
    expect(messages.map(x=>x.to).sort()).toEqual([...config.allowlist].sort());
    expect(messages.every(x=>!x.text.includes(payload.message))).toBe(true);
    expect(await processNotifications(db,config,transport)).toEqual({configured:true,processed:0});
    const item=(await listEnquiries(db,{type:"service",status:"",page:1})).items.find(x=>x.reference===next.reference)!;
    expect((await getEnquiry(db,item.id))?.notifications.map(n=>n.state)).toEqual(["accepted","accepted"]);
  });

  it("exposes only published API snapshots, keyset pages, classifications and eligible relationships",async()=>{
    const db=appConnection!.db,repo=createPortfolioPersistence(db);
    await setupDatabase().query("INSERT INTO app.admin_role_assignments(admin_profile_id,module_key,role) VALUES($1,'platform','owner')",[adminId]);
    const query=(resource:Collection,params="")=>{const result=parseQuery(resource,new URLSearchParams(params));if(!result.ok)throw Error("Invalid query fixture");return result.query;};
    const [product,project]=["product","project"].map(type=>getPortfolioSeed().find(x=>x.snapshot.type===type)!.snapshot);
    const a=await repo.createDraft({...product,categories:["Integration Test"]},adminId);
    const b=await repo.createDraft({...project,categories:["integration test"]},adminId);
    if(!a.ok||!b.ok)throw Error("Fixture create failed");
    expect(await readPortfolioDetail(db,product.slug)).toBeNull();
    expect((await readPortfolio(db,query("portfolio"))).data).toEqual([]);
    for(const id of [a.id,b.id]){const w=await repo.workspace(id,adminId);expect((await repo.publish(id,1,w!.draft!.id,adminId)).ok).toBe(true);}
    const first=await readPortfolio(db,query("portfolio","limit=1"));
    expect(first.data).toHaveLength(1);expect(first.pagination.nextCursor).toBeTruthy();
    const second=await readPortfolio(db,query("portfolio","limit=1&cursor="+first.pagination.nextCursor));
    expect(second.data).toHaveLength(1);expect(second.data[0].id).not.toBe(first.data[0].id);expect(second.pagination.nextCursor).toBeNull();
    expect((await classifications(db,query("classifications","group=categories"))).data).toEqual([{key:"categories:integration test",group:"categories",label:"Integration Test",recordCount:2}]);
    const saved=await repo.saveDraft(a.id,2,{...product,name:"Private draft sentinel",categories:["Private sentinel"]},adminId);
    expect(saved.ok).toBe(true);expect(JSON.stringify(await readPortfolioDetail(db,product.slug))).not.toContain("Private draft sentinel");
    expect(JSON.stringify(await readPortfolioDetail(db,product.slug))).not.toContain(adminId);
    expect(JSON.stringify(await classifications(db,query("classifications")))).not.toContain("Private sentinel");
    const draft={kind:"resource" as const,slug:"api-resource",title:"Public resource",description:"Published API record",href:"/portfolio"};
    const content=await saveContent(db,draft,adminId,null,0);if(!content.ok)throw Error("Content create failed");
    expect(await readContentDetail(db,"resources",draft.slug)).toBeNull();
    expect((await readContent(db,"resources",query("resources"))).data).toEqual([]);
    expect((await changePublication(db,"resource",content.id,1,"publish",adminId)).ok).toBe(true);
    expect(await readContentDetail(db,"resources",draft.slug)).toEqual({id:content.id,slug:draft.slug,title:draft.title,description:draft.description,href:draft.href,details:{}});
    const input={sourceId:b.id,sourceType:"project" as const,targetId:a.id,targetType:"product" as const,relationshipType:"produced" as const};
    expect(await mutateRelationship(db,randomUUID(),{kind:"create",input})).toEqual({ok:false,reason:"not_authorized"});
    const link=await mutateRelationship(db,adminId,{kind:"create",input});if(!link.ok)throw Error("Relation creation failed");
    expect(await mutateRelationship(db,adminId,{kind:"create",input})).toEqual({ok:false,reason:"conflict"});
    const external=await mutateRelationship(db,adminId,{kind:"create",input:{sourceId:a.id,sourceType:"product",targetId:content.id,targetType:"resource",relationshipType:"relates_to"}});
    expect(external.ok).toBe(true);
    expect((await readRelationships(db,query("relationships"))).data).toHaveLength(2);
    expect((await repo.withdraw(a.id,3,"archived",adminId)).ok).toBe(true);
    expect((await readRelationships(db,query("relationships"))).data).toEqual([]);
    expect(await readPortfolioDetail(db,product.slug)).toBeNull();
    expect((await mutateRelationship(db,adminId,{kind:"archive",id:link.id,version:link.version})).ok).toBe(true);
    expect(await countRows("app.audit_events","target_id",link.id)).toBe(2);
    const permissions=await setupDatabase().query("SELECT has_column_privilege('tgg_hub_app_runtime','app.content_relationships','source_id','UPDATE') AS source_edit,has_table_privilege('tgg_hub_auth_runtime','app.content_relationships','SELECT') AS auth_read");
    expect(permissions.rows[0]).toEqual({source_edit:false,auth_read:false});
  });

  it("atomically bounds public API quota and stores only pseudonymous keys",async()=>{
    const db=appConnection!.db,key="f".repeat(64),now=new Date(),end=new Date(now.getTime()+60000);
    expect(await consumeApiQuota(db,key,end,now,2)).toBe(true);
    expect(await consumeApiQuota(db,key,end,now,2)).toBe(true);
    expect(await consumeApiQuota(db,key,end,now,2)).toBe(false);
    const row=await setupDatabase().query("SELECT bucket_key,requests FROM app.public_api_rate_buckets WHERE bucket_key=$1",[key]);
    expect(row.rows).toEqual([{bucket_key:key,requests:2}]);
  });

  it("persists separate portfolio revisions, isolates drafts, supports filtering and historic slugs", async () => {
    const repo=createPortfolioPersistence(appConnection!.db);
    const seed=getPortfolioSeed()[0].snapshot;
    const created=await repo.createDraft(seed,adminId,"integration:agore");
    expect(created.ok).toBe(true);
    if(!created.ok)throw new Error("Draft creation failed");
    expect(await repo.createDraft(seed,adminId,"integration:agore")).toEqual({ok:false,reason:"already_imported"});
    expect((await repo.listPublic(parsePortfolioQuery({}))).total).toBe(0);
    expect(await repo.publicDetail(seed.slug)).toBeNull();
    const draft=await repo.workspace(created.id,adminId);
    expect(draft?.draft?.snapshot).toEqual(seed);
    const rev=draft!.draft!.id;
    expect((await repo.publish(created.id,created.version,rev,adminId)).ok).toBe(true);
    const publicResult=await repo.listPublic(parsePortfolioQuery({q:"Agoré",type:["product"],categories:["Social","Nonexistent"]}));
    expect(publicResult.total).toBe(1);expect(publicResult.items[0]?.name).toBe("Agoré");
    expect((await repo.listPublic(parsePortfolioQuery({type:"project",categories:"Social"}))).total).toBe(0);
    const publicItem=await repo.publicDetail(seed.slug);
    expect(publicItem?.snapshot).toEqual(seed);
    expect(JSON.stringify(publicItem)).not.toContain(created.id);
    expect(JSON.stringify(publicItem)).not.toContain(adminId);
    expect((await repo.saveDraft(created.id,1,{...seed,name:"Stale"},adminId))).toEqual({ok:false,reason:"conflict"});
    const next=await repo.saveDraft(created.id,2,{...seed,name:"Revised public name",slug:"agore-revised"},adminId);
    expect(next.ok).toBe(true);
    expect((await repo.publicDetail(seed.slug))?.snapshot.name).toBe(seed.name);
    expect(await repo.publicDetail("agore-revised")).toBeNull();
    const nextDraft=await repo.workspace(created.id,adminId);
    expect((await repo.publish(created.id,3,nextDraft!.draft!.id,adminId)).ok).toBe(true);
    expect((await repo.publicDetail(seed.slug))?.canonicalSlug).toBe("agore-revised");
    const conflicting=await repo.createDraft(seed,adminId);
    if(!conflicting.ok)throw new Error("Second draft creation failed");
    const conflictDraft=await repo.workspace(conflicting.id,adminId);
    expect(await repo.publish(conflicting.id,1,conflictDraft!.draft!.id,adminId)).toEqual({ok:false,reason:"slug_conflict"});
    expect((await repo.withdraw(created.id,4,"unpublished",adminId)).ok).toBe(true);
    expect(await repo.publicDetail(seed.slug)).toBeNull();
    expect((await repo.listPublic(parsePortfolioQuery({}))).total).toBe(0);
    expect((await repo.restoreDraft(created.id,5,rev,adminId)).ok).toBe(true);
    expect((await repo.workspace(created.id,adminId))?.draft?.snapshot).toEqual(seed);
    expect(await repo.publicDetail(seed.slug)).toBeNull();
    expect(await countRows("app.audit_events","target_id",created.id)).toBeGreaterThan(5);
  });

  it("ranks exact titles first and searches partial public classification terms without exposing drafts",async()=>{
    const db=appConnection!.db,repo=createPortfolioPersistence(db);
    const seed=getPortfolioSeed()[0].snapshot;
    const fixtures=[
      {...seed,slug:"exact-search-fixture",name:"Example",featured:false,categories:["UniqueCategoryXYZ"]},
      {...seed,slug:"prefix-search-fixture",name:"Example project",featured:true},
      {...seed,slug:"metadata-search-fixture",name:"Other record",summary:"Example is discussed here",featured:true},
    ];
    for(const snapshot of fixtures){
      const created=await repo.createDraft(snapshot,adminId);
      if(!created.ok)throw Error("Fixture failed");
      const w=await repo.workspace(created.id,adminId);
      expect((await repo.publish(created.id,1,w!.draft!.id,adminId)).ok).toBe(true);
    }
    const draft=await repo.createDraft({...seed,slug:"private-search-fixture",name:"Example",categories:["UniqueCategoryXYZ"]},adminId);
    expect(draft.ok).toBe(true);
    const result=await repo.listPublic(parsePortfolioQuery({q:"eXaMpLe"}));
    expect(result.items.map(x=>x.slug)).toEqual(["exact-search-fixture","prefix-search-fixture","metadata-search-fixture"]);
    expect((await repo.listPublic(parsePortfolioQuery({q:"categoryxyz"}))).items.map(x=>x.slug)).toEqual(["exact-search-fixture"]);
  });

  it("imports all 17 reviewed portfolio candidates as private drafts with type-specific details",async()=>{
    const repo=createPortfolioPersistence(appConnection!.db);
    const seed=getPortfolioSeed();
    expect(seed).toHaveLength(17);
    expect(seed.some(x=>x.snapshot.slug==='beyond-the-page')).toBe(false);
    for(const item of seed)expect((await repo.createDraft(item.snapshot,adminId,item.seedKey)).ok).toBe(true);
    const list=await repo.listAdmin();
    expect(list).toHaveLength(seed.length);
    expect(list.every(item=>item.status==="draft"&&item.publishedRevisionId===null)).toBe(true);
    expect((await repo.listPublic(parsePortfolioQuery({}))).total).toBe(0);
    const privilege=await setupDatabase().query(`SELECT
      has_table_privilege('tgg_hub_app_runtime','app.portfolio_revisions','INSERT') AS can_insert,
      has_table_privilege('tgg_hub_app_runtime','app.portfolio_revisions','UPDATE') AS can_update,
      has_table_privilege('tgg_hub_app_runtime','app.portfolio_items','DELETE') AS can_delete`);
    expect(privilege.rows[0]).toEqual({can_insert:true,can_update:false,can_delete:false});
  });

  it("saves a profile draft without changing the published pointer and records audit/outbox events", async () => {
    const { profileRepository, publicReadRepository } = repositories();
    const result = await profileRepository.saveDraft({
      organisationId,
      expectedVersion: 1,
      snapshot: profileSnapshot(),
      actorId: adminId,
      createdAt: timestamp(),
    });

    expect(result.status).toBe("saved");
    if (result.status !== "saved") return;

    expect(result.aggregate).toMatchObject({
      organisationId,
      version: 2,
      draftRevisionId: result.revision.id,
      publishedRevisionId: null,
    });
    expect(await publicReadRepository.getPublishedProfile()).toBeNull();
    expect(await countRows("app.audit_events", "actor_admin_id", adminId)).toBe(1);
    expect(await countRows("app.outbox_events", "aggregate_id", organisationId)).toBe(1);
  });

  it("delivers independent published snapshots and never substitutes newer private drafts", async () => {
    const { profileRepository, configurationRepository, publicReadRepository } = repositories();
    const read = () => getPublicOrganisationSite(publicReadRepository);
    const empty = { organisation: null, configuration: null };
    expect(await read()).toEqual(empty);
    const savedProfile = await profileRepository.saveDraft({
      organisationId, expectedVersion: 1, snapshot: profileSnapshot(),
      actorId: adminId, createdAt: timestamp(),
    });
    expect(savedProfile.status).toBe("saved");
    if (savedProfile.status !== "saved") throw new Error("Profile save failed");
    expect(await read()).toEqual(empty);
    expect(await profileRepository.publishRevision({
      organisationId, revisionId: savedProfile.revision.id, expectedVersion: 2, actorId: adminId,
    })).toBe("published");
    expect(await read()).toMatchObject({ organisation: { name: "TGG HUB" }, configuration: null });
    const savedConfiguration = await configurationRepository.saveDraft({
      organisationId, expectedVersion: 1, snapshot: configurationSnapshot(),
      actorId: adminId, createdAt: timestamp(),
    });
    expect(savedConfiguration.status).toBe("saved");
    if (savedConfiguration.status !== "saved") throw new Error("Configuration save failed");
    expect((await read()).configuration).toBeNull();
    expect(await configurationRepository.publishRevision({
      organisationId, revisionId: savedConfiguration.revision.id, expectedVersion: 2, actorId: adminId,
    })).toBe("published");
    const published = await read();
    expect(published).toMatchObject({
      organisation: { name: "TGG HUB" },
      configuration: { navigation: [{ href: "/portfolio", label: "Portfolio" }] },
    });
    expect(JSON.stringify(published)).not.toContain(organisationId);
    expect((await profileRepository.saveDraft({
      organisationId, expectedVersion: 3, snapshot: { ...profileSnapshot(), name: "Private draft" },
      actorId: adminId, createdAt: timestamp(),
    })).status).toBe("saved");
    expect((await configurationRepository.saveDraft({
      organisationId, expectedVersion: 3, snapshot: { ...configurationSnapshot(), navigationItems: [] },
      actorId: adminId, createdAt: timestamp(),
    })).status).toBe("saved");
    expect(await read()).toEqual(published);
  });

  it("rejects a stale profile write without creating a second revision or side effect", async () => {
    const { profileRepository } = repositories();
    const first = await profileRepository.saveDraft({
      organisationId,
      expectedVersion: 1,
      snapshot: profileSnapshot(),
      actorId: adminId,
      createdAt: timestamp(),
    });
    expect(first.status).toBe("saved");

    const stale = await profileRepository.saveDraft({
      organisationId,
      expectedVersion: 1,
      snapshot: profileSnapshot("tgg-hub-updated"),
      actorId: adminId,
      createdAt: timestamp(),
    });

    expect(stale.status).toBe("conflict");
    expect(await countRows("app.organisation_profile_revisions", "organisation_id", organisationId)).toBe(1);
    expect(await countRows("app.audit_events", "actor_admin_id", adminId)).toBe(1);
    expect(await countRows("app.outbox_events", "aggregate_id", organisationId)).toBe(1);
  });

  it("publishes only the current profile draft and serves that published revision", async () => {
    const { profileRepository, publicReadRepository } = repositories();
    const saved = await profileRepository.saveDraft({
      organisationId,
      expectedVersion: 1,
      snapshot: profileSnapshot(),
      actorId: adminId,
      createdAt: timestamp(),
    });
    expect(saved.status).toBe("saved");
    if (saved.status !== "saved") return;

    const outcome = await profileRepository.publishRevision({
      organisationId,
      revisionId: saved.revision.id,
      expectedVersion: 2,
      actorId: adminId,
    });

    expect(outcome).toBe("published");
    const aggregate = await profileRepository.getAggregate();
    expect(aggregate).toMatchObject({
      version: 3,
      draftRevisionId: null,
      publishedRevisionId: saved.revision.id,
    });
    expect(await publicReadRepository.getPublishedProfile()).toMatchObject({
      id: organisationId,
      slug: "tgg-hub",
      name: "TGG HUB",
    });
    expect(await countRows("app.audit_events", "actor_admin_id", adminId)).toBe(2);
    expect(await countRows("app.outbox_events", "aggregate_id", organisationId)).toBe(2);
  });

  it("rolls back an invalid configuration revision when a content reference violates a foreign key", async () => {
    const { configurationRepository } = repositories();

    await expect(configurationRepository.saveDraft({
      organisationId,
      expectedVersion: 1,
      snapshot: configurationSnapshot(["missing-content-record"]),
      actorId: adminId,
      createdAt: timestamp(),
    })).rejects.toThrow();

    expect(await configurationRepository.getAggregate(organisationId)).toMatchObject({
      version: 1,
      draftRevisionId: null,
      publishedRevisionId: null,
    });
    expect(await countRows("app.organisation_site_configuration_revisions", "organisation_id", organisationId)).toBe(0);
    expect(await countRows("app.audit_events", "actor_admin_id", adminId)).toBe(0);
    expect(await countRows("app.outbox_events", "aggregate_id", organisationId)).toBe(0);
  });

  it("persists and publishes a complete relational site-configuration revision", async () => {
    const contentRecordId = `portfolio:${randomUUID()}`;
    await setupDatabase().query(
      "INSERT INTO app.content_records (id, content_type, source_record_id, created_by_admin_id) VALUES ($1, 'portfolio_item', $2, $3)",
      [contentRecordId, randomUUID(), adminId],
    );

    const { configurationRepository, publicReadRepository } = repositories();
    const saved = await configurationRepository.saveDraft({
      organisationId,
      expectedVersion: 1,
      snapshot: configurationSnapshot([contentRecordId]),
      actorId: adminId,
      createdAt: timestamp(),
    });

    expect(saved.status).toBe("saved");
    if (saved.status !== "saved") return;

    expect(saved.aggregate).toMatchObject({
      organisationId,
      version: 2,
      draftRevisionId: saved.revision.id,
      publishedRevisionId: null,
    });

    const revision = await configurationRepository.getRevision(saved.revision.id);
    expect(revision).toMatchObject({
      id: saved.revision.id,
      snapshot: {
        homepageSections: [
          {
            key: "featured-work",
            contentRecordIds: [contentRecordId],
          },
        ],
        navigationItems: [{ id: "portfolio", href: "/portfolio" }],
        footerLinks: [{ id: "resources", group: "company" }],
        officialChannels: [{ id: "github" }],
        brandAssets: [],
      },
    });

    const outcome = await configurationRepository.publishRevision({
      organisationId,
      revisionId: saved.revision.id,
      expectedVersion: 2,
      actorId: adminId,
    });
    expect(outcome).toBe("published");

    expect(await getPublicOrganisationSite(publicReadRepository)).toMatchObject({
      organisation: null,
      configuration: { navigation: [{ label: "Portfolio", href: "/portfolio" }] },
    });
    const published = await publicReadRepository.getPublishedConfiguration(organisationId);
    expect(published).toMatchObject({
      organisationId,
      homepageSections: [
        {
          key: "featured-work",
          contentRecordIds: [contentRecordId],
        },
      ],
      navigationItems: [{ id: "portfolio" }],
      footerLinks: [{ id: "resources" }],
      officialChannels: [{ id: "github" }],
      brandAssets: [],
    });
    expect(await countRows("app.audit_events", "actor_admin_id", adminId)).toBe(2);
    expect(await countRows("app.outbox_events", "aggregate_id", organisationId)).toBe(2);
  });

  it("uses the Better Auth PostgreSQL schema, blocks public signup, and rejects sessions without verified MFA", async () => {
    if (!authConnection || !appConnection) {
      throw new Error("The PostgreSQL integration connections have not been initialised.");
    }

    const baseURL = "https://platform.integration.test";
    const secret = "integration-only-better-auth-secret-2026";
    const email = `auth-${randomUUID()}@example.test`;
    const password = "Integration-Test-Password-2026";

    const testSeedAuth = betterAuth({
      appName: "TGG HUB Administration",
      baseURL,
      secret,
      trustedOrigins: [baseURL],
      database: drizzleAdapter(authConnection.db, {
        provider: "pg",
        schema: authSchema,
        schemaName: "auth",
      }),
      emailAndPassword: {
        enabled: true,
        disableSignUp: false,
        autoSignIn: false,
      },
      advanced: {
        useSecureCookies: true,
        database: {
          generateId: () => crypto.randomUUID(),
        },
      },
      plugins: [
        twoFactor({
          issuer: "TGG HUB",
          trustDeviceMaxAge: 0,
          skipVerificationOnEnable: false,
          totpOptions: {
            digits: 6,
            period: 30,
          },
          backupCodeOptions: {
            amount: 10,
            length: 10,
            storeBackupCodes: "encrypted",
          },
        }),
      ],
    });

    const created = await testSeedAuth.api.signUpEmail({
      body: {
        email,
        password,
        name: "Integration Auth User",
      },
    });
    expect(created.user.email).toBe(email);

    const adminAuth = createAdminAuth({
      database: authConnection.db,
      secret,
      baseURL,
    });

    await expect(adminAuth.api.signUpEmail({
      body: {
        email: `blocked-${randomUUID()}@example.test`,
        password,
        name: "Blocked Signup",
      },
    })).rejects.toThrow();

    const signIn = await adminAuth.api.signInEmail({
      returnHeaders: true,
      body: {
        email,
        password,
        rememberMe: false,
      },
    });
    expect(signIn.response.user.email).toBe(email);

    const cookie = signIn.headers
      .getSetCookie()
      .map((value) => value.split(";")[0])
      .join("; ");
    expect(cookie.length).toBeGreaterThan(0);

    const request = new Request(`${baseURL}/api/admin/session`, {
      headers: { cookie },
    });
    const principal = await requireAdminPrincipal(
      request,
      adminAuth,
      appConnection.db,
    );

    expect(principal).toEqual({
      ok: false,
      reason: "mfa_required",
    });
  });


  it("enforces Organisation roles through the database-backed authorizer and application use cases", async () => {
    await setupDatabase().query(
      "INSERT INTO app.admin_role_assignments (admin_profile_id, module_key, role, assigned_by_admin_id) VALUES ($1, 'organisation', 'owner', $1)",
      [adminId],
    );

    const { profileRepository, publicReadRepository } = repositories();
    const authorizer = createOrganisationAuthorizer(appConnection!.db);

    const grants = await setupDatabase().query(
      "SELECT admin_profile_id, module_key, role, revoked_at FROM app.admin_role_assignments WHERE admin_profile_id = $1",
      [adminId],
    );
    expect(grants.rows).toHaveLength(1);
    expect(await authorizer.canManageOrganisation(adminId)).toBe(true);

    const aggregateBefore = await profileRepository.getAggregate();
    expect(aggregateBefore).toMatchObject({
      organisationId,
      version: 1,
      createdAt: expect.any(Date),
      updatedAt: expect.any(Date),
    });

    const saved = await updateOrganisationProfile(
      {
        actorId: adminId,
        expectedVersion: 1,
        changes: profileSnapshot(),
      },
      { authorizer, repository: profileRepository },
    );
    expect(saved).toMatchObject({ ok: true });
    if (!saved.ok) return;

    const profilePreview = await getOrganisationProfilePreview(
      { actorId: adminId },
      { authorizer, repository: profileRepository },
    );
    expect(profilePreview).toMatchObject({ ok: true, revision: { id: saved.revision.id } });
    expect(await countRows("app.audit_events", "action_key", "organisation.profile.previewed")).toBe(1);

    const configurationDraft = await repositories().configurationRepository.saveDraft({
      organisationId,
      expectedVersion: 1,
      snapshot: configurationSnapshot(),
      actorId: adminId,
      createdAt: timestamp(),
    });
    expect(configurationDraft.status).toBe("saved");

    const configurationPreview = await getOrganisationConfigurationPreview(
      { actorId: adminId, organisationId },
      { authorizer, repository: repositories().configurationRepository },
    );
    expect(configurationPreview).toMatchObject({ ok: true });
    expect(await countRows("app.audit_events", "action_key", "organisation.site_configuration.previewed")).toBe(1);

    const published = await publishOrganisationProfile(
      {
        actorId: adminId,
        revisionId: saved.revision.id,
        expectedVersion: saved.aggregate.version,
      },
      { authorizer, repository: profileRepository },
    );
    expect(published.ok).toBe(true);
    expect(await publicReadRepository.getPublishedProfile()).toMatchObject({
      id: organisationId,
      name: "TGG HUB",
      slug: "tgg-hub",
    });

    const editorUserId = actorUserId();
    const editorId = randomUUID();
    await setupDatabase().query(
      'INSERT INTO auth."user" (id, name, email, email_verified) VALUES ($1, $2, $3, true)',
      [editorUserId, "Integration Editor", `${editorUserId}@example.test`],
    );
    await setupDatabase().query(
      "INSERT INTO app.admin_profiles (id, auth_user_id, display_name, status) VALUES ($1, $2, $3, 'active')",
      [editorId, editorUserId, "Integration Editor"],
    );
    await setupDatabase().query(
      "INSERT INTO app.admin_role_assignments (admin_profile_id, module_key, role, assigned_by_admin_id) VALUES ($1, 'organisation', 'editor', $2)",
      [editorId, adminId],
    );

    const editorPublish = await publishOrganisationProfile(
      {
        actorId: editorId,
        revisionId: saved.revision.id,
        expectedVersion: saved.aggregate.version,
      },
      { authorizer, repository: profileRepository },
    );
    expect(editorPublish).toEqual({
      ok: false,
      reason: "not_authorized",
    });
  });
  it("creates the first Owner through the restricted Better Auth bootstrap instance and one-time database function", async () => {
    if (!authConnection) throw new Error("The auth database connection has not been initialised.");
    await setupDatabase().query("DELETE FROM app.admin_profiles WHERE id = $1", [adminId]);

    const bootstrapAuth = createAdminBootstrapAuth({
      database: authConnection.db,
      secret: "integration-only-better-auth-secret-2026",
      baseURL: "https://platform.integration.test",
    });
    const created = await bootstrapAuth.api.signUpEmail({
      body: {
        email: `first-owner-${randomUUID()}@example.test`,
        password: "First-Owner-Integration-Password-2026",
        name: "Initial Platform Owner",
      },
    });
    expect(created.user.email).toContain("first-owner-");

    const result = await setupDatabase().query(
      "SELECT app.bootstrap_first_owner($1, $2) AS admin_profile_id",
      [created.user.id, "Initial Platform Owner"],
    );
    const ownerId = result.rows[0]?.admin_profile_id as string;
    expect(ownerId).toMatch(/^[0-9a-f-]{36}$/i);

    const [profile] = await setupDatabase().query(
      "SELECT id, auth_user_id, display_name, status FROM app.admin_profiles WHERE id = $1",
      [ownerId],
    ).then((query) => query.rows);
    expect(profile).toMatchObject({
      id: ownerId,
      auth_user_id: created.user.id,
      display_name: "Initial Platform Owner",
      status: "active",
    });

    const [grant] = await setupDatabase().query(
      "SELECT module_key, role, assigned_by_admin_id FROM app.admin_role_assignments WHERE admin_profile_id = $1",
      [ownerId],
    ).then((query) => query.rows);
    expect(grant).toMatchObject({
      module_key: "platform",
      role: "owner",
      assigned_by_admin_id: null,
    });

    expect(await countRows("app.audit_events", "action_key", "admin.owner.initialized")).toBe(1);

    await expect(setupDatabase().query(
      "SELECT app.bootstrap_first_owner($1, $2)",
      [actorUserId(), "Second Owner"],
    )).rejects.toThrow("The first platform Owner has already been provisioned");
  });


  it("enforces the app, auth and one-time bootstrap database privilege boundaries", async () => {
    const result = await setupDatabase().query(`
      SELECT
        has_schema_privilege('tgg_hub_app_runtime', 'app', 'USAGE') AS app_schema_usage,
        has_schema_privilege('tgg_hub_app_runtime', 'auth', 'USAGE') AS app_auth_schema_usage,
        has_table_privilege('tgg_hub_app_runtime', 'app.admin_profiles', 'SELECT') AS app_profiles_select,
        has_table_privilege('tgg_hub_app_runtime', 'app.admin_profiles', 'INSERT') AS app_profiles_insert,
        has_table_privilege('tgg_hub_app_runtime', 'app.admin_profiles', 'UPDATE') AS app_profiles_update,
        has_table_privilege('tgg_hub_app_runtime', 'app.admin_profiles', 'DELETE') AS app_profiles_delete,
        has_table_privilege('tgg_hub_app_runtime', 'app.admin_role_assignments', 'SELECT') AS app_roles_select,
        has_table_privilege('tgg_hub_app_runtime', 'app.admin_role_assignments', 'INSERT') AS app_roles_insert,
        has_table_privilege('tgg_hub_app_runtime', 'app.admin_role_assignments', 'UPDATE') AS app_roles_update,
        has_table_privilege('tgg_hub_app_runtime', 'app.admin_role_assignments', 'DELETE') AS app_roles_delete,
        has_schema_privilege('tgg_hub_auth_runtime', 'auth', 'USAGE') AS auth_schema_usage,
        has_schema_privilege('tgg_hub_auth_runtime', 'app', 'USAGE') AS auth_app_schema_usage,
        has_schema_privilege('tgg_hub_bootstrap_runtime', 'app', 'USAGE') AS bootstrap_app_schema_usage,
        has_schema_privilege('tgg_hub_bootstrap_runtime', 'auth', 'USAGE') AS bootstrap_auth_schema_usage,
        has_table_privilege('tgg_hub_bootstrap_runtime', 'app.admin_profiles', 'SELECT') AS bootstrap_profiles_select,
        has_table_privilege('tgg_hub_bootstrap_runtime', 'app.admin_profiles', 'INSERT') AS bootstrap_profiles_insert,
        has_table_privilege('tgg_hub_bootstrap_runtime', 'app.admin_role_assignments', 'INSERT') AS bootstrap_roles_insert,
        has_function_privilege('tgg_hub_app_runtime', 'app.bootstrap_first_owner(text,text)', 'EXECUTE') AS app_can_bootstrap,
        has_function_privilege('tgg_hub_auth_runtime', 'app.bootstrap_first_owner(text,text)', 'EXECUTE') AS auth_can_bootstrap,
        has_function_privilege('tgg_hub_bootstrap_runtime', 'app.bootstrap_first_owner(text,text)', 'EXECUTE') AS bootstrap_can_bootstrap
    `);

    expect(result.rows[0]).toMatchObject({
      app_schema_usage: true,
      app_auth_schema_usage: false,
      app_profiles_select: true,
      app_profiles_insert: false,
      app_profiles_update: false,
      app_profiles_delete: false,
      app_roles_select: true,
      app_roles_insert: false,
      app_roles_update: false,
      app_roles_delete: false,
      auth_schema_usage: true,
      auth_app_schema_usage: false,
      bootstrap_app_schema_usage: true,
      bootstrap_auth_schema_usage: false,
      bootstrap_profiles_select: false,
      bootstrap_profiles_insert: false,
      bootstrap_roles_insert: false,
      app_can_bootstrap: false,
      auth_can_bootstrap: false,
      bootstrap_can_bootstrap: true,
    });
  });
});
