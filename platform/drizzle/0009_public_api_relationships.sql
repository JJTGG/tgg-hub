-- Narrow, isolated operational counters and explicit cross-content associations.
CREATE TABLE app.public_api_rate_buckets (
  bucket_key text PRIMARY KEY CHECK(length(bucket_key)=64),
  window_end timestamptz NOT NULL,
  requests integer NOT NULL CHECK(requests>0)
);
--> statement-breakpoint
CREATE INDEX public_api_rate_expiry_idx ON app.public_api_rate_buckets(window_end);
--> statement-breakpoint
CREATE TABLE app.content_relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid NOT NULL,
  source_type text NOT NULL CHECK(source_type IN ('product','project')),
  target_portfolio_id uuid,
  target_portfolio_type text CHECK(target_portfolio_type IN ('product','project')),
  target_content_id uuid REFERENCES app.site_content_items(id) ON DELETE RESTRICT,
  relationship_type text NOT NULL CHECK(relationship_type IN ('produced','builds_on','integrates_with','relates_to')),
  status text NOT NULL DEFAULT 'published' CHECK(status IN ('published','archived')),
  version integer NOT NULL DEFAULT 1 CHECK(version>0),
  created_by_admin_id uuid NOT NULL REFERENCES app.admin_profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(source_id,source_type) REFERENCES app.portfolio_items(id,type) ON DELETE RESTRICT,
  FOREIGN KEY(target_portfolio_id,target_portfolio_type) REFERENCES app.portfolio_items(id,type) MATCH FULL ON DELETE RESTRICT,
  CHECK ((target_portfolio_id IS NOT NULL AND target_portfolio_type IS NOT NULL AND target_content_id IS NULL)
      OR (target_portfolio_id IS NULL AND target_portfolio_type IS NULL AND target_content_id IS NOT NULL)),
  CHECK(target_portfolio_id IS NULL OR source_id<>target_portfolio_id),
  CHECK ((relationship_type='produced' AND source_type='project' AND target_portfolio_type='product' AND target_portfolio_id IS NOT NULL)
      OR (relationship_type='builds_on' AND source_type='project' AND target_portfolio_type='project' AND target_portfolio_id IS NOT NULL)
      OR (relationship_type='integrates_with' AND source_type='product' AND target_portfolio_type='product' AND target_portfolio_id IS NOT NULL)
      OR relationship_type='relates_to')
);
--> statement-breakpoint
CREATE UNIQUE INDEX content_relationship_portfolio_unique ON app.content_relationships(source_id,target_portfolio_id,relationship_type) WHERE target_portfolio_id IS NOT NULL AND status='published';
--> statement-breakpoint
CREATE UNIQUE INDEX content_relationship_content_unique ON app.content_relationships(source_id,target_content_id,relationship_type) WHERE target_content_id IS NOT NULL AND status='published';
--> statement-breakpoint
DO $permissions$
BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='tgg_hub_app_runtime') THEN
  GRANT SELECT,INSERT,UPDATE,DELETE ON app.public_api_rate_buckets TO tgg_hub_app_runtime;
  GRANT SELECT,INSERT ON app.content_relationships TO tgg_hub_app_runtime;
  REVOKE UPDATE,DELETE ON app.content_relationships FROM tgg_hub_app_runtime;
  GRANT UPDATE(status,version,updated_at) ON app.content_relationships TO tgg_hub_app_runtime;
 END IF;
END $permissions$;
