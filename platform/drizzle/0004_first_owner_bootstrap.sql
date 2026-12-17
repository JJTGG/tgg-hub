CREATE OR REPLACE FUNCTION app.bootstrap_first_owner(
  p_auth_user_id text,
  p_display_name text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $function$
DECLARE
  new_admin_profile_id uuid;
BEGIN
  PERFORM pg_catalog.pg_advisory_xact_lock(731042, 1);

  IF EXISTS (SELECT 1 FROM app.admin_profiles) THEN
    RAISE EXCEPTION 'The first platform Owner has already been provisioned'
      USING ERRCODE = '55000';
  END IF;

  IF p_auth_user_id IS NULL OR length(trim(p_auth_user_id)) = 0 THEN
    RAISE EXCEPTION 'A valid authentication user ID is required'
      USING ERRCODE = '22023';
  END IF;

  IF p_display_name IS NULL
     OR length(trim(p_display_name)) = 0
     OR length(trim(p_display_name)) > 120 THEN
    RAISE EXCEPTION 'A display name between 1 and 120 characters is required'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO app.admin_profiles (auth_user_id, display_name, status)
  VALUES (p_auth_user_id, trim(p_display_name), 'active')
  RETURNING id INTO new_admin_profile_id;

  INSERT INTO app.admin_role_assignments (
    admin_profile_id,
    module_key,
    role,
    assigned_by_admin_id
  )
  VALUES (
    new_admin_profile_id,
    'platform',
    'owner',
    NULL
  );

  INSERT INTO app.audit_events (
    actor_admin_id,
    action_key,
    target_type,
    target_id,
    changed_fields,
    summary
  )
  VALUES (
    new_admin_profile_id,
    'admin.owner.initialized',
    'admin_profile',
    new_admin_profile_id,
    ARRAY['moduleKey', 'role']::text[],
    'Initial platform Owner provisioned'
  );

  RETURN new_admin_profile_id;
END
$function$;

REVOKE ALL ON FUNCTION app.bootstrap_first_owner(text, text) FROM PUBLIC;

DO $permissions$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_roles WHERE rolname = 'tgg_hub_app_runtime'
  ) THEN
    EXECUTE 'REVOKE ALL ON FUNCTION app.bootstrap_first_owner(text, text) FROM tgg_hub_app_runtime';
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_roles WHERE rolname = 'tgg_hub_auth_runtime'
  ) THEN
    EXECUTE 'REVOKE ALL ON FUNCTION app.bootstrap_first_owner(text, text) FROM tgg_hub_auth_runtime';
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_roles WHERE rolname = 'tgg_hub_bootstrap_runtime'
  ) THEN
    EXECUTE 'GRANT USAGE ON SCHEMA app TO tgg_hub_bootstrap_runtime';
    EXECUTE 'GRANT EXECUTE ON FUNCTION app.bootstrap_first_owner(text, text) TO tgg_hub_bootstrap_runtime';
  END IF;
END
$permissions$;
