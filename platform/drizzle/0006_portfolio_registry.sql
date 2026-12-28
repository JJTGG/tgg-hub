-- Portfolio revisions are immutable. Lifecycle is a revision field; publication is aggregate state.
CREATE TABLE app.portfolio_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_record_id text NOT NULL UNIQUE REFERENCES app.content_records(id) ON DELETE RESTRICT,
  type text NOT NULL CHECK (type IN ('product','project')),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  publication_status text NOT NULL DEFAULT 'draft' CHECK (publication_status IN ('draft','published','unpublished','archived')),
  draft_revision_id uuid,
  published_revision_id uuid,
  published_at timestamptz,
  seed_key text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id,type),
  CHECK (publication_status <> 'published' OR (published_revision_id IS NOT NULL AND published_at IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE app.portfolio_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL,
  type text NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 100),
  summary text NOT NULL CHECK (length(trim(summary)) BETWEEN 1 AND 400),
  description text NOT NULL CHECK (length(trim(description)) BETWEEN 1 AND 12000),
  attribution text NOT NULL CHECK (attribution IN ('owned_by_tgg_hub','developed_by_tgg_hub','collaborative_work','contribution','independent_initiative')),
  attribution_statement text NOT NULL CHECK (length(trim(attribution_statement)) BETWEEN 1 AND 1000),
  lifecycle text NOT NULL,
  featured boolean NOT NULL DEFAULT false,
  categories text[] NOT NULL DEFAULT '{}',
  technologies text[] NOT NULL DEFAULT '{}',
  industries text[] NOT NULL DEFAULT '{}',
  tags text[] NOT NULL DEFAULT '{}',
  destinations jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(destinations) = 'array'),
  created_by_admin_id uuid NOT NULL REFERENCES app.admin_profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (item_id,type) REFERENCES app.portfolio_items(id,type) ON DELETE RESTRICT,
  UNIQUE (item_id,version),
  UNIQUE (item_id,id),
  UNIQUE (id,type),
  CHECK ((type = 'product' AND lifecycle IN ('in_development','early_access','available','maintenance','paused','discontinued'))
    OR (type = 'project' AND lifecycle IN ('planned','active','paused','completed','archived')))
);
--> statement-breakpoint
CREATE TABLE app.portfolio_product_details (
  revision_id uuid PRIMARY KEY,
  type text NOT NULL DEFAULT 'product' CHECK (type = 'product'),
  details jsonb NOT NULL CHECK (jsonb_typeof(details) = 'object'),
  FOREIGN KEY (revision_id,type) REFERENCES app.portfolio_revisions(id,type) ON DELETE RESTRICT
);
--> statement-breakpoint
CREATE TABLE app.portfolio_project_details (
  revision_id uuid PRIMARY KEY,
  type text NOT NULL DEFAULT 'project' CHECK (type = 'project'),
  details jsonb NOT NULL CHECK (jsonb_typeof(details) = 'object'),
  FOREIGN KEY (revision_id,type) REFERENCES app.portfolio_revisions(id,type) ON DELETE RESTRICT
);
--> statement-breakpoint
ALTER TABLE app.portfolio_items
  ADD CONSTRAINT portfolio_draft_revision_fk FOREIGN KEY (id,draft_revision_id) REFERENCES app.portfolio_revisions(item_id,id) ON DELETE RESTRICT,
  ADD CONSTRAINT portfolio_published_revision_fk FOREIGN KEY (id,published_revision_id) REFERENCES app.portfolio_revisions(item_id,id) ON DELETE RESTRICT;
--> statement-breakpoint
CREATE TABLE app.portfolio_slugs (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 100),
  item_id uuid NOT NULL REFERENCES app.portfolio_items(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX portfolio_items_public_idx ON app.portfolio_items (published_at DESC, id) WHERE publication_status = 'published';
--> statement-breakpoint
CREATE INDEX portfolio_revision_search_idx ON app.portfolio_revisions USING gin (to_tsvector('simple',name || ' ' || summary || ' ' || description || ' ' || attribution_statement));
--> statement-breakpoint
CREATE INDEX portfolio_slug_item_idx ON app.portfolio_slugs(item_id);
--> statement-breakpoint
DO $permissions$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tgg_hub_app_runtime') THEN
    GRANT SELECT, INSERT, UPDATE ON app.portfolio_items TO tgg_hub_app_runtime;
    GRANT SELECT, INSERT ON app.portfolio_revisions, app.portfolio_product_details, app.portfolio_project_details, app.portfolio_slugs TO tgg_hub_app_runtime;
    GRANT SELECT, INSERT ON app.content_records TO tgg_hub_app_runtime;
    REVOKE UPDATE, DELETE ON app.portfolio_revisions, app.portfolio_product_details, app.portfolio_project_details, app.portfolio_slugs FROM tgg_hub_app_runtime;
    REVOKE DELETE ON app.portfolio_items FROM tgg_hub_app_runtime;
  END IF;
END $permissions$;
