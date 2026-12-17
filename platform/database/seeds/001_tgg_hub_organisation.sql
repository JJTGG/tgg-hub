-- The first Organisation row is created without public revisions.
-- Public profile and site configuration remain unavailable until an
-- administrator saves, reviews and explicitly publishes their first drafts.
INSERT INTO app.organisations (organisation_key)
VALUES ('tgg-hub')
ON CONFLICT (organisation_key) DO NOTHING;

INSERT INTO app.organisation_profiles (organisation_id)
SELECT id
FROM app.organisations
WHERE organisation_key = 'tgg-hub'
ON CONFLICT (organisation_id) DO NOTHING;

INSERT INTO app.organisation_site_settings (organisation_id)
SELECT id
FROM app.organisations
WHERE organisation_key = 'tgg-hub'
ON CONFLICT (organisation_id) DO NOTHING;
