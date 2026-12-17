CREATE SCHEMA IF NOT EXISTS "app";--> statement-breakpoint
CREATE SCHEMA IF NOT EXISTS "auth";--> statement-breakpoint
CREATE TYPE "app"."admin_role" AS ENUM('owner', 'administrator', 'editor');--> statement-breakpoint
CREATE TABLE "app"."admin_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"auth_user_id" text NOT NULL,
	"display_name" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admin_profiles_status_check" CHECK ("app"."admin_profiles"."status" in ('active', 'suspended'))
);
--> statement-breakpoint
CREATE TABLE "app"."admin_role_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"admin_profile_id" uuid NOT NULL,
	"module_key" text NOT NULL,
	"role" "app"."admin_role" NOT NULL,
	"assigned_by_admin_id" uuid,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "admin_role_assignments_module_key_check" CHECK (length(trim("app"."admin_role_assignments"."module_key")) > 0)
);
--> statement-breakpoint
CREATE TABLE "app"."audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_admin_id" uuid NOT NULL,
	"action_key" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"aggregate_version" integer,
	"revision_id" uuid,
	"request_id" text,
	"changed_fields" text[] DEFAULT '{}'::text[] NOT NULL,
	"summary" text NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth"."account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth"."session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth"."twoFactor" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"secret" text NOT NULL,
	"backup_codes" text NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"failed_verification_count" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "auth"."user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"two_factor_enabled" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth"."verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app"."organisation_brand_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"revision_id" uuid NOT NULL,
	"asset_key" text NOT NULL,
	"role" text NOT NULL,
	"media_asset_id" text NOT NULL,
	CONSTRAINT "organisation_brand_assets_revision_key_uq" UNIQUE("revision_id","asset_key")
);
--> statement-breakpoint
CREATE TABLE "app"."organisation_footer_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"revision_id" uuid NOT NULL,
	"item_key" text NOT NULL,
	"group_key" text NOT NULL,
	"label" text NOT NULL,
	"href" text NOT NULL,
	"visible" boolean NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "organisation_footer_links_revision_key_uq" UNIQUE("revision_id","item_key"),
	CONSTRAINT "organisation_footer_links_revision_group_position_uq" UNIQUE("revision_id","group_key","position"),
	CONSTRAINT "organisation_footer_links_position_check" CHECK ("app"."organisation_footer_links"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "app"."organisation_homepage_section_content_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"section_id" uuid NOT NULL,
	"content_record_id" text NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "organisation_homepage_section_content_record_uq" UNIQUE("section_id","content_record_id"),
	CONSTRAINT "organisation_homepage_section_content_position_uq" UNIQUE("section_id","position"),
	CONSTRAINT "organisation_homepage_section_content_position_check" CHECK ("app"."organisation_homepage_section_content_records"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "app"."organisation_homepage_sections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"revision_id" uuid NOT NULL,
	"section_key" text NOT NULL,
	"title" text NOT NULL,
	"visible" boolean NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "organisation_homepage_sections_revision_key_uq" UNIQUE("revision_id","section_key"),
	CONSTRAINT "organisation_homepage_sections_revision_position_uq" UNIQUE("revision_id","position"),
	CONSTRAINT "organisation_homepage_sections_position_check" CHECK ("app"."organisation_homepage_sections"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "app"."organisation_navigation_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"revision_id" uuid NOT NULL,
	"item_key" text NOT NULL,
	"label" text NOT NULL,
	"href" text NOT NULL,
	"visible" boolean NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "organisation_navigation_items_revision_key_uq" UNIQUE("revision_id","item_key"),
	CONSTRAINT "organisation_navigation_items_revision_position_uq" UNIQUE("revision_id","position"),
	CONSTRAINT "organisation_navigation_items_position_check" CHECK ("app"."organisation_navigation_items"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "app"."organisation_official_channels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"revision_id" uuid NOT NULL,
	"channel_key" text NOT NULL,
	"label" text NOT NULL,
	"href" text NOT NULL,
	CONSTRAINT "organisation_official_channels_revision_key_uq" UNIQUE("revision_id","channel_key")
);
--> statement-breakpoint
CREATE TABLE "app"."organisation_profile_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"snapshot" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by_admin_id" uuid NOT NULL,
	CONSTRAINT "organisation_profile_revisions_org_version_uq" UNIQUE("organisation_id","version"),
	CONSTRAINT "organisation_profile_revisions_id_org_uq" UNIQUE("id","organisation_id"),
	CONSTRAINT "organisation_profile_revisions_version_check" CHECK ("app"."organisation_profile_revisions"."version" > 0)
);
--> statement-breakpoint
CREATE TABLE "app"."organisation_profiles" (
	"organisation_id" uuid PRIMARY KEY NOT NULL,
	"draft_revision_id" uuid,
	"published_revision_id" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "organisation_profiles_version_check" CHECK ("app"."organisation_profiles"."version" > 0)
);
--> statement-breakpoint
CREATE TABLE "app"."organisation_site_configuration_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by_admin_id" uuid NOT NULL,
	CONSTRAINT "organisation_site_configuration_revisions_org_version_uq" UNIQUE("organisation_id","version"),
	CONSTRAINT "organisation_site_configuration_revisions_id_org_uq" UNIQUE("id","organisation_id"),
	CONSTRAINT "organisation_site_configuration_revisions_version_check" CHECK ("app"."organisation_site_configuration_revisions"."version" > 0)
);
--> statement-breakpoint
CREATE TABLE "app"."organisation_site_settings" (
	"organisation_id" uuid PRIMARY KEY NOT NULL,
	"draft_revision_id" uuid,
	"published_revision_id" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "organisation_site_settings_version_check" CHECK ("app"."organisation_site_settings"."version" > 0)
);
--> statement-breakpoint
CREATE TABLE "app"."organisation_slug_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"revision_id" uuid NOT NULL,
	"previous_slug" text NOT NULL,
	"current_slug" text NOT NULL,
	"superseded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app"."organisations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organisation_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app"."outbox_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_key" text NOT NULL,
	"aggregate_type" text NOT NULL,
	"aggregate_id" uuid NOT NULL,
	"revision_id" uuid,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"available_at" timestamp with time zone DEFAULT now() NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"processed_at" timestamp with time zone,
	"last_error" text,
	CONSTRAINT "outbox_events_attempts_check" CHECK ("app"."outbox_events"."attempts" >= 0)
);
--> statement-breakpoint
ALTER TABLE "app"."admin_profiles" ADD CONSTRAINT "admin_profiles_auth_user_id_user_id_fk" FOREIGN KEY ("auth_user_id") REFERENCES "auth"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."admin_role_assignments" ADD CONSTRAINT "admin_role_assignments_admin_profile_id_admin_profiles_id_fk" FOREIGN KEY ("admin_profile_id") REFERENCES "app"."admin_profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."admin_role_assignments" ADD CONSTRAINT "admin_role_assignments_assigned_by_admin_id_admin_profiles_id_fk" FOREIGN KEY ("assigned_by_admin_id") REFERENCES "app"."admin_profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."audit_events" ADD CONSTRAINT "audit_events_actor_admin_id_admin_profiles_id_fk" FOREIGN KEY ("actor_admin_id") REFERENCES "app"."admin_profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."twoFactor" ADD CONSTRAINT "twoFactor_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_brand_assets" ADD CONSTRAINT "organisation_brand_assets_revision_id_organisation_site_configuration_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "app"."organisation_site_configuration_revisions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_footer_links" ADD CONSTRAINT "organisation_footer_links_revision_id_organisation_site_configuration_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "app"."organisation_site_configuration_revisions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_homepage_section_content_records" ADD CONSTRAINT "organisation_homepage_section_content_records_section_id_organisation_homepage_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "app"."organisation_homepage_sections"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_homepage_sections" ADD CONSTRAINT "organisation_homepage_sections_revision_id_organisation_site_configuration_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "app"."organisation_site_configuration_revisions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_navigation_items" ADD CONSTRAINT "organisation_navigation_items_revision_id_organisation_site_configuration_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "app"."organisation_site_configuration_revisions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_official_channels" ADD CONSTRAINT "organisation_official_channels_revision_id_organisation_site_configuration_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "app"."organisation_site_configuration_revisions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_profile_revisions" ADD CONSTRAINT "organisation_profile_revisions_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "app"."organisations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_profile_revisions" ADD CONSTRAINT "organisation_profile_revisions_created_by_admin_id_admin_profiles_id_fk" FOREIGN KEY ("created_by_admin_id") REFERENCES "app"."admin_profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_profiles" ADD CONSTRAINT "organisation_profiles_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "app"."organisations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_profiles" ADD CONSTRAINT "organisation_profiles_draft_revision_org_fk" FOREIGN KEY ("draft_revision_id","organisation_id") REFERENCES "app"."organisation_profile_revisions"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_profiles" ADD CONSTRAINT "organisation_profiles_published_revision_org_fk" FOREIGN KEY ("published_revision_id","organisation_id") REFERENCES "app"."organisation_profile_revisions"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_site_configuration_revisions" ADD CONSTRAINT "organisation_site_configuration_revisions_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "app"."organisations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_site_configuration_revisions" ADD CONSTRAINT "organisation_site_configuration_revisions_created_by_admin_id_admin_profiles_id_fk" FOREIGN KEY ("created_by_admin_id") REFERENCES "app"."admin_profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_site_settings" ADD CONSTRAINT "organisation_site_settings_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "app"."organisations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_site_settings" ADD CONSTRAINT "organisation_site_settings_draft_revision_org_fk" FOREIGN KEY ("draft_revision_id","organisation_id") REFERENCES "app"."organisation_site_configuration_revisions"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_site_settings" ADD CONSTRAINT "organisation_site_settings_published_revision_org_fk" FOREIGN KEY ("published_revision_id","organisation_id") REFERENCES "app"."organisation_site_configuration_revisions"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_slug_history" ADD CONSTRAINT "organisation_slug_history_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "app"."organisations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_slug_history" ADD CONSTRAINT "organisation_slug_history_revision_id_organisation_profile_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "app"."organisation_profile_revisions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "admin_profiles_auth_user_uidx" ON "app"."admin_profiles" USING btree ("auth_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "admin_role_assignments_active_uidx" ON "app"."admin_role_assignments" USING btree ("admin_profile_id","module_key") WHERE "app"."admin_role_assignments"."revoked_at" is null;--> statement-breakpoint
CREATE INDEX "admin_role_assignments_module_role_idx" ON "app"."admin_role_assignments" USING btree ("module_key","role");--> statement-breakpoint
CREATE INDEX "audit_events_target_idx" ON "app"."audit_events" USING btree ("target_type","target_id","occurred_at");--> statement-breakpoint
CREATE INDEX "audit_events_actor_idx" ON "app"."audit_events" USING btree ("actor_admin_id","occurred_at");--> statement-breakpoint
CREATE INDEX "auth_account_user_id_idx" ON "auth"."account" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "auth_account_provider_account_uidx" ON "auth"."account" USING btree ("provider_id","account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "auth_session_token_uidx" ON "auth"."session" USING btree ("token");--> statement-breakpoint
CREATE INDEX "auth_session_user_id_idx" ON "auth"."session" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "auth_two_factor_user_id_uidx" ON "auth"."twoFactor" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "auth_user_email_uidx" ON "auth"."user" USING btree ("email");--> statement-breakpoint
CREATE INDEX "auth_verification_identifier_idx" ON "auth"."verification" USING btree ("identifier");--> statement-breakpoint
CREATE UNIQUE INDEX "organisation_slug_history_previous_slug_uidx" ON "app"."organisation_slug_history" USING btree ("previous_slug");--> statement-breakpoint
CREATE INDEX "organisation_slug_history_org_idx" ON "app"."organisation_slug_history" USING btree ("organisation_id");--> statement-breakpoint
CREATE UNIQUE INDEX "organisations_key_uidx" ON "app"."organisations" USING btree ("organisation_key");--> statement-breakpoint
CREATE INDEX "outbox_events_pending_idx" ON "app"."outbox_events" USING btree ("available_at","created_at");