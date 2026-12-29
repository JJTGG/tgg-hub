-- Independently tracked notification delivery; the original outbox event remains immutable.
CREATE TABLE app.enquiry_notification_delivery (
  event_id uuid PRIMARY KEY REFERENCES app.outbox_events(id),
  state text NOT NULL DEFAULT 'queued' CHECK(state IN ('queued','sending','retry','accepted','failed','uncertain','suppressed')),
  attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 5),
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  claim_token uuid,
  lease_until timestamptz,
  provider_message_id text,
  last_error_code text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX enquiry_notification_due_idx ON app.enquiry_notification_delivery(state,next_attempt_at);
--> statement-breakpoint
CREATE TABLE app.site_content_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK(kind IN ('service','partnership','resource')),
  slug text NOT NULL CHECK(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug)<=100),
  version integer NOT NULL DEFAULT 1 CHECK(version>0),
  status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
  draft_revision_id uuid,
  published_revision_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(kind,slug),
  CHECK(status<>'published' OR published_revision_id IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE app.site_content_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES app.site_content_items(id),
  version integer NOT NULL CHECK(version>0),
  title text NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 120),
  description text NOT NULL CHECK(length(trim(description)) BETWEEN 1 AND 2000),
  href text CHECK(href IS NULL OR length(href)<=500),
  created_by_admin_id uuid NOT NULL REFERENCES app.admin_profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(item_id,version),
  UNIQUE(item_id,id)
);
--> statement-breakpoint
ALTER TABLE app.site_content_items ADD CONSTRAINT site_content_draft_revision_fk FOREIGN KEY(id,draft_revision_id) REFERENCES app.site_content_revisions(item_id,id), ADD CONSTRAINT site_content_public_revision_fk FOREIGN KEY(id,published_revision_id) REFERENCES app.site_content_revisions(item_id,id);
--> statement-breakpoint
CREATE INDEX site_content_published_idx ON app.site_content_items(kind,status,slug);
--> statement-breakpoint
DO $permissions$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='tgg_hub_app_runtime') THEN
    GRANT SELECT,INSERT,UPDATE ON app.enquiry_notification_delivery TO tgg_hub_app_runtime;
    REVOKE DELETE ON app.enquiry_notification_delivery FROM tgg_hub_app_runtime;
    GRANT SELECT,INSERT ON app.site_content_items,app.site_content_revisions TO tgg_hub_app_runtime;
    REVOKE UPDATE,DELETE ON app.site_content_items,app.site_content_revisions FROM tgg_hub_app_runtime;
    GRANT UPDATE(version,status,draft_revision_id,published_revision_id,updated_at) ON app.site_content_items TO tgg_hub_app_runtime;
  END IF;
END $permissions$;
