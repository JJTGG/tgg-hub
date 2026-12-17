DO $migration$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_roles
    WHERE rolname = 'tgg_hub_app_runtime'
  ) THEN
    EXECUTE 'REVOKE INSERT, UPDATE ON TABLE app.admin_profiles, app.admin_role_assignments FROM tgg_hub_app_runtime';
  END IF;
END
$migration$;
