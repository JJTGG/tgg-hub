-- Confidential registry. Public submissions have a source, not a fabricated administrator.
CREATE TABLE app.enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE CHECK (reference ~ '^TGG-[A-F0-9]{24}$'),
  submission_id uuid NOT NULL UNIQUE,
  request_digest text NOT NULL CHECK (length(request_digest)=64),
  notice_version text NOT NULL DEFAULT 'enquiry-privacy-v1',
  type text NOT NULL CHECK (type IN ('general','service','partnership')),
  status text NOT NULL DEFAULT 'new',
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 100),
  email text NOT NULL CHECK (length(email) BETWEEN 3 AND 254),
  message text NOT NULL CHECK (length(trim(message)) BETWEEN 10 AND 3000),
  assigned_admin_id uuid REFERENCES app.admin_profiles(id),
  version integer NOT NULL DEFAULT 1 CHECK (version>0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id,type),
  CHECK (status IN ('new','in_review','awaiting_reply','closed','spam') OR
    (type='service' AND status IN ('qualified','proposal_requested')) OR
    (type='partnership' AND status='discussion'))
);
--> statement-breakpoint
CREATE TABLE app.enquiry_general_details (
  enquiry_id uuid PRIMARY KEY,
  type text NOT NULL DEFAULT 'general' CHECK(type='general'),
  topic text NOT NULL CHECK(topic IN ('general','technical','privacy')),
  FOREIGN KEY(enquiry_id,type) REFERENCES app.enquiries(id,type)
);
--> statement-breakpoint
CREATE TABLE app.enquiry_service_details (
  enquiry_id uuid PRIMARY KEY,
  type text NOT NULL DEFAULT 'service' CHECK(type='service'),
  topic text NOT NULL CHECK(topic IN ('website','web_application','systems_integration','consultation','other')),
  FOREIGN KEY(enquiry_id,type) REFERENCES app.enquiries(id,type)
);
--> statement-breakpoint
CREATE TABLE app.enquiry_partnership_details (
  enquiry_id uuid PRIMARY KEY,
  type text NOT NULL DEFAULT 'partnership' CHECK(type='partnership'),
  topic text NOT NULL CHECK(topic IN ('product_technology','research','commercial','community','other')),
  organisation text NOT NULL DEFAULT '' CHECK(length(organisation)<=150),
  FOREIGN KEY(enquiry_id,type) REFERENCES app.enquiries(id,type)
);
--> statement-breakpoint
CREATE TABLE app.enquiry_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id uuid NOT NULL REFERENCES app.enquiries(id),
  version integer NOT NULL CHECK(version>0),
  kind text NOT NULL CHECK(kind IN ('submitted','status','assign','note','communication')),
  actor_admin_id uuid REFERENCES app.admin_profiles(id),
  old_status text,
  new_status text,
  old_assignee uuid REFERENCES app.admin_profiles(id),
  new_assignee uuid REFERENCES app.admin_profiles(id),
  body text CHECK(length(body)<=3000),
  direction text CHECK(direction IN ('inbound','outbound')),
  channel text CHECK(channel IN ('email','other')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(enquiry_id,version),
  CHECK ((kind='submitted' AND actor_admin_id IS NULL) OR (kind<>'submitted' AND actor_admin_id IS NOT NULL)),
  CHECK ((kind IN ('note','communication') AND body IS NOT NULL) OR (kind NOT IN ('note','communication') AND body IS NULL)),
  CHECK ((kind='communication' AND direction IS NOT NULL AND channel IS NOT NULL) OR (kind<>'communication' AND direction IS NULL AND channel IS NULL))
);
--> statement-breakpoint
CREATE TABLE app.enquiry_rate_buckets (
  bucket_key text PRIMARY KEY CHECK(length(bucket_key)=64),
  window_end timestamptz NOT NULL,
  submissions integer NOT NULL CHECK(submissions>0)
);
--> statement-breakpoint
CREATE INDEX enquiries_registry_idx ON app.enquiries(type,status,created_at DESC,id);
--> statement-breakpoint
CREATE INDEX enquiries_created_idx ON app.enquiries(created_at DESC,id);
--> statement-breakpoint
CREATE INDEX enquiry_rate_expiry_idx ON app.enquiry_rate_buckets(window_end);
--> statement-breakpoint
DO $permissions$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='tgg_hub_app_runtime') THEN
    GRANT SELECT,INSERT ON app.enquiries,app.enquiry_general_details,app.enquiry_service_details,app.enquiry_partnership_details,app.enquiry_activity TO tgg_hub_app_runtime;
    REVOKE UPDATE,DELETE ON app.enquiries FROM tgg_hub_app_runtime;
    GRANT UPDATE(status,assigned_admin_id,version,updated_at) ON app.enquiries TO tgg_hub_app_runtime;
    GRANT SELECT,INSERT,UPDATE,DELETE ON app.enquiry_rate_buckets TO tgg_hub_app_runtime;
    REVOKE UPDATE,DELETE ON app.enquiry_general_details,app.enquiry_service_details,app.enquiry_partnership_details,app.enquiry_activity FROM tgg_hub_app_runtime;
  END IF;
END $permissions$;
