import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type {
  OrganisationProfileRevision,
} from "../modules/organisation/domain/organisation";

const app = pgSchema("app");
const auth = pgSchema("auth");

export const adminRole = app.enum("admin_role", [
  "owner",
  "administrator",
  "editor",
]);

export const authUser = auth.table("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
}, (table) => [
  uniqueIndex("auth_user_email_uidx").on(table.email),
]);

export const authSession = auth.table("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => authUser.id, { onDelete: "cascade" }),
}, (table) => [
  uniqueIndex("auth_session_token_uidx").on(table.token),
  index("auth_session_user_id_idx").on(table.userId),
]);

export const authAccount = auth.table("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => authUser.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("auth_account_user_id_idx").on(table.userId),
  uniqueIndex("auth_account_provider_account_uidx").on(table.providerId, table.accountId),
]);

export const authVerification = auth.table("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("auth_verification_identifier_idx").on(table.identifier),
]);

export const authTwoFactor = auth.table("twoFactor", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => authUser.id, { onDelete: "cascade" }),
  secret: text("secret").notNull(),
  backupCodes: text("backup_codes").notNull(),
  verified: boolean("verified").notNull().default(false),
  failedVerificationCount: integer("failed_verification_count").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
}, (table) => [
  uniqueIndex("auth_two_factor_user_id_uidx").on(table.userId),
]);

export const adminProfiles = app.table("admin_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  authUserId: text("auth_user_id").notNull().references(() => authUser.id, { onDelete: "restrict" }),
  displayName: text("display_name").notNull(),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("admin_profiles_auth_user_uidx").on(table.authUserId),
  check("admin_profiles_status_check", sql`${table.status} in ('active', 'suspended')`),
]);

export const adminRoleAssignments = app.table("admin_role_assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  adminProfileId: uuid("admin_profile_id").notNull().references(() => adminProfiles.id, { onDelete: "restrict" }),
  moduleKey: text("module_key").notNull(),
  role: adminRole("role").notNull(),
  assignedByAdminId: uuid("assigned_by_admin_id").references(() => adminProfiles.id, { onDelete: "restrict" }),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("admin_role_assignments_active_uidx")
    .on(table.adminProfileId, table.moduleKey)
    .where(sql`${table.revokedAt} is null`),
  index("admin_role_assignments_module_role_idx").on(table.moduleKey, table.role),
  check("admin_role_assignments_module_key_check", sql`length(trim(${table.moduleKey})) > 0`),
]);

export const contentRecords = app.table("content_records", {
  id: text("id").primaryKey(),
  contentType: text("content_type").notNull(),
  sourceRecordId: text("source_record_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  createdByAdminId: uuid("created_by_admin_id").notNull().references(() => adminProfiles.id, { onDelete: "restrict" }),
}, (table) => [
  unique("content_records_type_source_uq").on(table.contentType, table.sourceRecordId),
  check(
    "content_records_type_check",
    sql`${table.contentType} in ('portfolio_item', 'service', 'partnership_opportunity', 'resource')`,
  ),
]);

export const mediaAssets = app.table("media_assets", {
  id: text("id").primaryKey(),
  storageProvider: text("storage_provider").notNull(),
  objectKey: text("object_key").notNull(),
  mediaType: text("media_type").notNull(),
  mimeType: text("mime_type").notNull(),
  byteSize: bigint("byte_size", { mode: "number" }).notNull(),
  checksumSha256: text("checksum_sha256"),
  altText: text("alt_text"),
  uploadedByAdminId: uuid("uploaded_by_admin_id").notNull().references(() => adminProfiles.id, { onDelete: "restrict" }),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("media_assets_storage_object_uidx").on(table.storageProvider, table.objectKey),
  check("media_assets_storage_provider_check", sql`length(trim(${table.storageProvider})) > 0`),
  check("media_assets_media_type_check", sql`length(trim(${table.mediaType})) > 0`),
  check("media_assets_byte_size_check", sql`${table.byteSize} >= 0`),
  check("media_assets_status_check", sql`${table.status} in ('active', 'archived')`),
]);

export const organisations = app.table("organisations", {
  id: uuid("id").primaryKey().defaultRandom(),
  organisationKey: text("organisation_key").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("organisations_key_uidx").on(table.organisationKey),
]);

export const organisationProfileRevisions = app.table("organisation_profile_revisions", {
  id: uuid("id").primaryKey().defaultRandom(),
  organisationId: uuid("organisation_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
  version: integer("version").notNull(),
  snapshot: jsonb("snapshot").$type<OrganisationProfileRevision["snapshot"]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  createdByAdminId: uuid("created_by_admin_id").notNull().references(() => adminProfiles.id, { onDelete: "restrict" }),
}, (table) => [
  unique("organisation_profile_revisions_org_version_uq").on(table.organisationId, table.version),
  unique("organisation_profile_revisions_id_org_uq").on(table.id, table.organisationId),
  check("organisation_profile_revisions_version_check", sql`${table.version} > 0`),
]);

export const organisationProfiles = app.table("organisation_profiles", {
  organisationId: uuid("organisation_id").primaryKey().references(() => organisations.id, { onDelete: "restrict" }),
  draftRevisionId: uuid("draft_revision_id"),
  publishedRevisionId: uuid("published_revision_id"),
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({
    name: "organisation_profiles_draft_revision_org_fk",
    columns: [table.draftRevisionId, table.organisationId],
    foreignColumns: [organisationProfileRevisions.id, organisationProfileRevisions.organisationId],
  }).onDelete("restrict"),
  foreignKey({
    name: "organisation_profiles_published_revision_org_fk",
    columns: [table.publishedRevisionId, table.organisationId],
    foreignColumns: [organisationProfileRevisions.id, organisationProfileRevisions.organisationId],
  }).onDelete("restrict"),
  check("organisation_profiles_version_check", sql`${table.version} > 0`),
]);

export const organisationSiteConfigurationRevisions = app.table("organisation_site_configuration_revisions", {
  id: uuid("id").primaryKey().defaultRandom(),
  organisationId: uuid("organisation_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
  version: integer("version").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  createdByAdminId: uuid("created_by_admin_id").notNull().references(() => adminProfiles.id, { onDelete: "restrict" }),
}, (table) => [
  unique("organisation_site_configuration_revisions_org_version_uq").on(table.organisationId, table.version),
  unique("organisation_site_configuration_revisions_id_org_uq").on(table.id, table.organisationId),
  check("organisation_site_configuration_revisions_version_check", sql`${table.version} > 0`),
]);

export const organisationSiteSettings = app.table("organisation_site_settings", {
  organisationId: uuid("organisation_id").primaryKey().references(() => organisations.id, { onDelete: "restrict" }),
  draftRevisionId: uuid("draft_revision_id"),
  publishedRevisionId: uuid("published_revision_id"),
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({
    name: "organisation_site_settings_draft_revision_org_fk",
    columns: [table.draftRevisionId, table.organisationId],
    foreignColumns: [organisationSiteConfigurationRevisions.id, organisationSiteConfigurationRevisions.organisationId],
  }).onDelete("restrict"),
  foreignKey({
    name: "organisation_site_settings_published_revision_org_fk",
    columns: [table.publishedRevisionId, table.organisationId],
    foreignColumns: [organisationSiteConfigurationRevisions.id, organisationSiteConfigurationRevisions.organisationId],
  }).onDelete("restrict"),
  check("organisation_site_settings_version_check", sql`${table.version} > 0`),
]);

export const organisationHomepageSections = app.table("organisation_homepage_sections", {
  id: uuid("id").primaryKey().defaultRandom(),
  revisionId: uuid("revision_id").notNull().references(() => organisationSiteConfigurationRevisions.id, { onDelete: "restrict" }),
  sectionKey: text("section_key").notNull(),
  title: text("title").notNull(),
  visible: boolean("visible").notNull(),
  position: integer("position").notNull(),
}, (table) => [
  unique("organisation_homepage_sections_revision_key_uq").on(table.revisionId, table.sectionKey),
  unique("organisation_homepage_sections_revision_position_uq").on(table.revisionId, table.position),
  check("organisation_homepage_sections_position_check", sql`${table.position} >= 0`),
]);

export const organisationHomepageSectionContentRecords = app.table("organisation_homepage_section_content_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  sectionId: uuid("section_id").notNull().references(() => organisationHomepageSections.id, { onDelete: "restrict" }),
  contentRecordId: text("content_record_id").notNull().references(() => contentRecords.id, { onDelete: "restrict" }),
  position: integer("position").notNull(),
}, (table) => [
  unique("organisation_homepage_section_content_record_uq").on(table.sectionId, table.contentRecordId),
  unique("organisation_homepage_section_content_position_uq").on(table.sectionId, table.position),
  check("organisation_homepage_section_content_position_check", sql`${table.position} >= 0`),
]);

export const organisationNavigationItems = app.table("organisation_navigation_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  revisionId: uuid("revision_id").notNull().references(() => organisationSiteConfigurationRevisions.id, { onDelete: "restrict" }),
  itemKey: text("item_key").notNull(),
  label: text("label").notNull(),
  href: text("href").notNull(),
  visible: boolean("visible").notNull(),
  position: integer("position").notNull(),
}, (table) => [
  unique("organisation_navigation_items_revision_key_uq").on(table.revisionId, table.itemKey),
  unique("organisation_navigation_items_revision_position_uq").on(table.revisionId, table.position),
  check("organisation_navigation_items_position_check", sql`${table.position} >= 0`),
]);

export const organisationFooterLinks = app.table("organisation_footer_links", {
  id: uuid("id").primaryKey().defaultRandom(),
  revisionId: uuid("revision_id").notNull().references(() => organisationSiteConfigurationRevisions.id, { onDelete: "restrict" }),
  itemKey: text("item_key").notNull(),
  groupKey: text("group_key").notNull(),
  label: text("label").notNull(),
  href: text("href").notNull(),
  visible: boolean("visible").notNull(),
  position: integer("position").notNull(),
}, (table) => [
  unique("organisation_footer_links_revision_key_uq").on(table.revisionId, table.itemKey),
  unique("organisation_footer_links_revision_group_position_uq").on(table.revisionId, table.groupKey, table.position),
  check("organisation_footer_links_position_check", sql`${table.position} >= 0`),
]);

export const organisationOfficialChannels = app.table("organisation_official_channels", {
  id: uuid("id").primaryKey().defaultRandom(),
  revisionId: uuid("revision_id").notNull().references(() => organisationSiteConfigurationRevisions.id, { onDelete: "restrict" }),
  channelKey: text("channel_key").notNull(),
  label: text("label").notNull(),
  href: text("href").notNull(),
}, (table) => [
  unique("organisation_official_channels_revision_key_uq").on(table.revisionId, table.channelKey),
]);

export const organisationBrandAssets = app.table("organisation_brand_assets", {
  id: uuid("id").primaryKey().defaultRandom(),
  revisionId: uuid("revision_id").notNull().references(() => organisationSiteConfigurationRevisions.id, { onDelete: "restrict" }),
  assetKey: text("asset_key").notNull(),
  role: text("role").notNull(),
  mediaAssetId: text("media_asset_id").notNull().references(() => mediaAssets.id, { onDelete: "restrict" }),
}, (table) => [
  unique("organisation_brand_assets_revision_key_uq").on(table.revisionId, table.assetKey),
]);

export const organisationSlugHistory = app.table("organisation_slug_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  organisationId: uuid("organisation_id").notNull().references(() => organisations.id, { onDelete: "restrict" }),
  revisionId: uuid("revision_id").notNull().references(() => organisationProfileRevisions.id, { onDelete: "restrict" }),
  previousSlug: text("previous_slug").notNull(),
  currentSlug: text("current_slug").notNull(),
  supersededAt: timestamp("superseded_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("organisation_slug_history_previous_slug_uidx").on(table.previousSlug),
  index("organisation_slug_history_org_idx").on(table.organisationId),
]);

export const auditEvents = app.table("audit_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorAdminId: uuid("actor_admin_id").notNull().references(() => adminProfiles.id, { onDelete: "restrict" }),
  actionKey: text("action_key").notNull(),
  targetType: text("target_type").notNull(),
  targetId: uuid("target_id").notNull(),
  aggregateVersion: integer("aggregate_version"),
  revisionId: uuid("revision_id"),
  requestId: text("request_id"),
  changedFields: text("changed_fields").array().notNull().default(sql`'{}'::text[]`),
  summary: text("summary").notNull(),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("audit_events_target_idx").on(table.targetType, table.targetId, table.occurredAt),
  index("audit_events_actor_idx").on(table.actorAdminId, table.occurredAt),
]);

export const outboxEvents = app.table("outbox_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  eventKey: text("event_key").notNull(),
  aggregateType: text("aggregate_type").notNull(),
  aggregateId: uuid("aggregate_id").notNull(),
  revisionId: uuid("revision_id"),
  payload: jsonb("payload").$type<Record<string, string | number | null>>().notNull().default(sql`'{}'::jsonb`),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  availableAt: timestamp("available_at", { withTimezone: true }).notNull().defaultNow(),
  attempts: integer("attempts").notNull().default(0),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  lastError: text("last_error"),
}, (table) => [
  index("outbox_events_pending_idx").on(table.availableAt, table.createdAt),
  check("outbox_events_attempts_check", sql`${table.attempts} >= 0`),
]);

export const organisationSchema = {
  adminProfiles,
  adminRoleAssignments,
  contentRecords,
  mediaAssets,
  organisations,
  organisationProfileRevisions,
  organisationProfiles,
  organisationSiteConfigurationRevisions,
  organisationSiteSettings,
  organisationHomepageSections,
  organisationHomepageSectionContentRecords,
  organisationNavigationItems,
  organisationFooterLinks,
  organisationOfficialChannels,
  organisationBrandAssets,
  organisationSlugHistory,
  auditEvents,
  outboxEvents,
};

export const authSchema = {
  user: authUser,
  session: authSession,
  account: authAccount,
  verification: authVerification,
  twoFactor: authTwoFactor,
};
