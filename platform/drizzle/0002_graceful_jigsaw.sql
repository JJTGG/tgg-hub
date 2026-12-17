ALTER TABLE "app"."media_assets" DROP CONSTRAINT "media_assets_storage_provider_check";--> statement-breakpoint
ALTER TABLE "app"."media_assets" DROP CONSTRAINT "media_assets_media_type_check";--> statement-breakpoint
DROP INDEX "app"."media_assets_object_key_uidx";--> statement-breakpoint
CREATE UNIQUE INDEX "media_assets_storage_object_uidx" ON "app"."media_assets" USING btree ("storage_provider","object_key");--> statement-breakpoint
ALTER TABLE "app"."media_assets" ADD CONSTRAINT "media_assets_storage_provider_check" CHECK (length(trim("app"."media_assets"."storage_provider")) > 0);--> statement-breakpoint
ALTER TABLE "app"."media_assets" ADD CONSTRAINT "media_assets_media_type_check" CHECK (length(trim("app"."media_assets"."media_type")) > 0);