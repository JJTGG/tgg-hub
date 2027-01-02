-- Existing revisions remain immutable and retain their original content.
ALTER TABLE app.site_content_revisions
 ADD COLUMN details jsonb NOT NULL DEFAULT '{}'::jsonb,
 ADD CONSTRAINT site_content_details_object CHECK (jsonb_typeof(details)='object' AND octet_length(details::text)<=100000);
--> statement-breakpoint
-- A partner identity is private until an independently verified relationship is published.
CREATE TABLE app.partner_identities (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
 identity_type text NOT NULL CHECK (identity_type IN ('organisation','individual')),
 website text CHECK (length(website)<=500),
 status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
 version integer NOT NULL DEFAULT 1 CHECK (version>0),
 created_by_admin_id uuid NOT NULL REFERENCES app.admin_profiles(id),
 created_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE app.verified_partnerships (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 partner_id uuid NOT NULL REFERENCES app.partner_identities(id),
 title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 160),
 scope text NOT NULL CHECK (length(trim(scope)) BETWEEN 1 AND 2000),
 verification_reference text NOT NULL CHECK (length(trim(verification_reference)) BETWEEN 1 AND 1000),
 status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
 version integer NOT NULL DEFAULT 1 CHECK (version>0),
 verified_by_admin_id uuid NOT NULL REFERENCES app.admin_profiles(id),
 verified_at timestamptz NOT NULL DEFAULT now(),
 published_by_admin_id uuid REFERENCES app.admin_profiles(id),
 published_at timestamptz,
 CHECK ((published_at IS NULL)=(published_by_admin_id IS NULL)),
 CHECK (status<>'published' OR published_at IS NOT NULL)
);
--> statement-breakpoint
CREATE UNIQUE INDEX partner_identity_unique ON app.partner_identities(lower(name),identity_type) WHERE status='active';
--> statement-breakpoint
CREATE UNIQUE INDEX verified_partnership_unique ON app.verified_partnerships(partner_id,lower(title)) WHERE status<>'archived';
--> statement-breakpoint
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='tgg_hub_app_runtime') THEN
  GRANT SELECT,INSERT ON app.partner_identities,app.verified_partnerships TO tgg_hub_app_runtime;
  REVOKE UPDATE,DELETE ON app.partner_identities,app.verified_partnerships FROM tgg_hub_app_runtime;
  GRANT UPDATE(status,version) ON app.partner_identities TO tgg_hub_app_runtime;
  GRANT UPDATE(status,version,published_by_admin_id,published_at) ON app.verified_partnerships TO tgg_hub_app_runtime;
 END IF;
END $$;
