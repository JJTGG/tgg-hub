CREATE TABLE "app"."content_records" (
	"id" text PRIMARY KEY NOT NULL,
	"content_type" text NOT NULL,
	"source_record_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by_admin_id" uuid NOT NULL,
	CONSTRAINT "content_records_type_source_uq" UNIQUE("content_type","source_record_id"),
	CONSTRAINT "content_records_type_check" CHECK ("app"."content_records"."content_type" in ('portfolio_item', 'service', 'partnership_opportunity', 'resource'))
);
--> statement-breakpoint
CREATE TABLE "app"."media_assets" (
	"id" text PRIMARY KEY NOT NULL,
	"storage_provider" text NOT NULL,
	"object_key" text NOT NULL,
	"media_type" text NOT NULL,
	"mime_type" text NOT NULL,
	"byte_size" bigint NOT NULL,
	"checksum_sha256" text,
	"alt_text" text,
	"uploaded_by_admin_id" uuid NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_assets_storage_provider_check" CHECK ("app"."media_assets"."storage_provider" = 'cloudflare_r2'),
	CONSTRAINT "media_assets_media_type_check" CHECK ("app"."media_assets"."media_type" in ('image', 'video', 'document', 'audio')),
	CONSTRAINT "media_assets_byte_size_check" CHECK ("app"."media_assets"."byte_size" >= 0),
	CONSTRAINT "media_assets_status_check" CHECK ("app"."media_assets"."status" in ('active', 'archived'))
);
--> statement-breakpoint
ALTER TABLE "app"."content_records" ADD CONSTRAINT "content_records_created_by_admin_id_admin_profiles_id_fk" FOREIGN KEY ("created_by_admin_id") REFERENCES "app"."admin_profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."media_assets" ADD CONSTRAINT "media_assets_uploaded_by_admin_id_admin_profiles_id_fk" FOREIGN KEY ("uploaded_by_admin_id") REFERENCES "app"."admin_profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "media_assets_object_key_uidx" ON "app"."media_assets" USING btree ("object_key");--> statement-breakpoint
ALTER TABLE "app"."organisation_brand_assets" ADD CONSTRAINT "organisation_brand_assets_media_asset_id_media_assets_id_fk" FOREIGN KEY ("media_asset_id") REFERENCES "app"."media_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."organisation_homepage_section_content_records" ADD CONSTRAINT "organisation_homepage_section_content_records_content_record_id_content_records_id_fk" FOREIGN KEY ("content_record_id") REFERENCES "app"."content_records"("id") ON DELETE restrict ON UPDATE no action;