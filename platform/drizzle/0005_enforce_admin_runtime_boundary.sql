REVOKE ALL ON FUNCTION app.bootstrap_first_owner(text, text) FROM PUBLIC;

DO $permissions$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tgg_hub_app_runtime') THEN
    EXECUTE 'GRANT USAGE ON SCHEMA app TO tgg_hub_app_runtime';
    EXECUTE 'GRANT SELECT ON TABLE app.admin_profiles, app.admin_role_assignments TO tgg_hub_app_runtime';
    EXECUTE 'REVOKE INSERT, UPDATE, DELETE ON TABLE app.admin_profiles, app.admin_role_assignments FROM tgg_hub_app_runtime';
    EXECUTE 'REVOKE USAGE ON SCHEMA auth FROM tgg_hub_app_runtime';
    EXECUTE 'REVOKE ALL ON FUNCTION app.bootstrap_first_owner(text, text) FROM tgg_hub_app_runtime';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tgg_hub_auth_runtime') THEN
    EXECUTE 'GRANT USAGE ON SCHEMA auth TO tgg_hub_auth_runtime';
    EXECUTE 'REVOKE USAGE ON SCHEMA app FROM tgg_hub_auth_runtime';
    EXECUTE 'REVOKE ALL ON FUNCTION app.bootstrap_first_owner(text, text) FROM tgg_hub_auth_runtime';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tgg_hub_bootstrap_runtime') THEN
    EXECUTE 'GRANT USAGE ON SCHEMA app TO tgg_hub_bootstrap_runtime';
    EXECUTE 'REVOKE ALL ON TABLE app.admin_profiles, app.admin_role_assignments FROM tgg_hub_bootstrap_runtime';
    EXECUTE 'REVOKE USAGE ON SCHEMA auth FROM tgg_hub_bootstrap_runtime';
    EXECUTE 'GRANT EXECUTE ON FUNCTION app.bootstrap_first_owner(text, text) TO tgg_hub_bootstrap_runtime';
  END IF;
END
$permissions$;
