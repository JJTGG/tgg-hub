# Organisation Persistence Design

**Status:** Implementation design draft; no database migrations authorised or created  
**Scope:** Organisation profile, public-site configuration, revision history, concurrency and audit transactions  
**Target:** `development/platform`

## 1. Design constraints

This design is reconciled against the approved TGG HUB Platform documents:

- One authoritative public Organisation Profile.
- Separate organisation profile, site settings, homepage sections, navigation items and footer links.
- Immutable profile revisions and stable identifiers.
- Structured relational fields for core business data; JSONB only for bounded variable data or revision snapshots.
- Public DTOs are explicit allowlists.
- Important mutations and their audit events commit atomically.
- Audit records identify the actor, action, target, timestamp, request/correlation ID and a bounded change summary.
- The platform uses one dedicated Neon PostgreSQL database with business data in `app` and Better Auth records isolated in `auth`.

The current application contracts are ports and use cases only. They are not evidence that persistence, authentication or audit storage is already connected.

## 2. Recommended record layout

### 2.1 Organisation identity

`app.organisations`

- `id`: UUID primary key; stable and never derived from a name or slug.
- `organisation_key`: stable unique machine key; seed the TGG HUB record with `tgg-hub`.
- `created_at`: UTC `timestamptz`.

The MVP seeds one TGG HUB organisation. The schema does not need a general multi-tenant membership or tenant-routing subsystem.

### 2.2 Current profile and immutable revisions

`app.organisation_profiles` is the current profile projection, one row per organisation:

- `organisation_id`: primary key and FK to `organisations`.
- `name`, `slug`, `tagline`, `summary`, `description`, `about_content`.
- `version`: positive monotonically increasing integer, starting at 1.
- `created_at`, `updated_at`: UTC `timestamptz`.

`app.organisation_profile_revisions` is append-only:

- `id`: UUID primary key.
- `organisation_id`: FK to `organisations`.
- `version`: profile version represented by this revision.
- `snapshot`: JSONB containing only the six editable profile fields.
- `created_at`, `created_by_admin_id`.
- Unique constraint on `(organisation_id, version)`.

The current profile row is the fast authoritative read model. Each successful save inserts a complete immutable revision in the same transaction. Revision snapshots are validated against a versioned application schema when read; JSONB is not used as a substitute for relational current-state fields.

The initial seed must create the organisation, current profile and version-1 revision atomically.

### 2.3 Public-site configuration

`app.organisation_site_settings` is the configuration aggregate root:

- `organisation_id`: primary key and FK.
- `current_revision_id`: FK to the current configuration revision.
- `version`: positive monotonically increasing integer, starting at 1.
- `updated_at`: UTC `timestamptz`.

Each configuration save creates a new immutable `app.organisation_site_configuration_revisions` row. Configuration child records are scoped to that revision rather than overwritten in place:

- `homepage_sections`: revision ID, stable section key, title, visibility and position.
- `homepage_section_content_records`: section-to-content-record associations with explicit position and FKs to the shared content registry.
- `navigation_items`: revision ID, stable item ID, label, href, visibility and position.
- `footer_links`: revision ID, stable item ID, group, label, href, visibility and position.
- `official_channels`: revision ID, stable channel ID, label and href.
- `organisation_brand_assets`: revision ID, stable asset-reference ID, role and FK to `media_assets`.

The revision row records organisation, version, creator and creation time. Child rows are immutable after insertion. The settings row advances its current revision pointer only after the complete new revision has been inserted and validated.

This gives the composite configuration one atomic version boundary, preserves a restorable history and keeps the core data relational. It also avoids storing copied portfolio/service/resource records or binary media in configuration. Only references are stored.

Database constraints should enforce, within a revision:

- Unique homepage section keys and positions.
- Unique navigation item IDs and positions.
- Unique footer link IDs; position unique within a footer group.
- Unique official channel IDs and brand-asset reference IDs.
- Unique section/content association and section position.
- Valid foreign keys to organisation, content records and media assets.

Application validation remains necessary for URL policy and cross-record business rules; database constraints are the final integrity boundary.

## 3. Concurrency model

Use integer aggregate versions, not timestamps, as concurrency tokens.

- Profile and site configuration have independent version counters.
- Read operations return the version.
- Write commands carry `expectedVersion`.
- A repository update succeeds only when the stored version equals `expectedVersion`; it increments the version exactly once.
- A zero-row conditional update is a conflict, not a not-found result. The repository distinguishes missing aggregate from stale version within the same transaction.
- Timestamps remain audit/display metadata and are not used for compare-and-swap.

For PostgreSQL, use a conditional update (`WHERE organisation_id = $id AND version = $expectedVersion`) with `RETURNING`, or lock the aggregate row with `SELECT ... FOR UPDATE` and verify the version. Never rely on a prior application-level read as the only concurrency guard.

The application domain types and write commands should gain a positive integer `version` / `expectedVersion`. `updatedAt` remains present but ceases to be the concurrency token.

## 4. Transaction boundaries

### Profile save

One database transaction must:

1. Verify the expected profile version and apply the allowlisted fields.
2. Validate slug availability and record the previous slug if it changed.
3. Increment the profile version and update `updated_at`.
4. Insert the immutable profile revision snapshot.
5. Insert a bounded audit event.
6. Insert an outbox event if public cache, sitemap or other derived state must be refreshed.

Any failure rolls back all six effects. The old profile remains authoritative.

### Configuration save

One database transaction must:

1. Verify the expected site-settings version.
2. Create the new configuration revision.
3. Insert all revision-scoped configuration rows and associations.
4. Validate all foreign keys and uniqueness constraints.
5. Advance the settings current-revision pointer and version.
6. Insert a bounded audit event.
7. Insert an outbox event for required public cache/configuration refresh.

A partial configuration must never become current. The previous revision remains available for restoration.

### External work

Do not call email, Gemini, R2 or other external services while a database transaction is open. Outbox consumers perform post-commit work with idempotent delivery. Failure to refresh a cache or derived index must not roll back a committed profile/configuration save. Public delivery must still validate the authoritative current state.

## 5. Audit model

Use the shared `app.audit_events` table. For organisation mutations, record:

- Actor administrator ID.
- Action key, such as `organisation.profile.updated` or `organisation.site_configuration.updated`.
- Target organisation ID and aggregate/revision identifiers.
- UTC occurrence time.
- Request/correlation ID.
- Bounded `changed_fields` and a concise change summary.

Do not copy the full profile, About body, complete configuration, credentials, session secrets or confidential submissions into audit metadata. Immutable revision records provide the recoverable content history; audit events provide the actor/action trail.

The application runtime may insert audit events but must not update or delete them. Restrict mutation privileges at the database role level; migration/maintenance privileges remain separate and tightly controlled. Audit insertion is part of the same transaction as the business mutation.

## 6. Slug history

The requirements call for redirect history when public slugs change. Profile slug changes therefore need a durable history record, not just a mutable unique column.

Recommended `app.organisation_slug_history` fields:

- Organisation ID.
- Previous slug.
- Superseded timestamp.
- Replaced-by/current slug at the time of change.

A slug change and history insert occur in the profile-save transaction. Old slugs are never silently reassigned to another public target. Route resolution checks the current slug first, then the history table and issues a permanent redirect. The exact namespace and case-folding rule must be shared with other public slugs before final constraints are written.

## 7. Publication boundary requiring confirmation

The current Organisation domain contract has no draft/published state or published-revision pointer. The current profile/configuration write use cases therefore model a successful save as changing the authoritative current public experience immediately.

That is not equivalent to the approved Portfolio/Resource publication workflow, where edits create drafts and an explicit publish action advances the public pointer.

Before migrations, confirm whether Organisation profile and site-configuration edits should:
- take effect immediately on save, with immutable history; or
- create drafts and require a separate preview/publish operation.

If the second behaviour is required, the current application contracts and public projection must be redesigned around a draft/published pointer before persistence is implemented. Do not quietly add a partial publication state to the database while leaving the application model unchanged.

## 8. Implementation sequence

1. Confirm the Organisation publication boundary in section 7.
2. Add version-based concurrency to Organisation domain and application contracts and tests.
3. Implement Drizzle schema for organisation identity, profile/current revision, site settings/configuration revisions, slug history and required audit/outbox references.
4. Add migration tests against a clean preview database and representative seed data.
5. Implement repositories with transaction-level tests for stale writes, rollback, immutable history, slug collisions and audit atomicity.
6. Connect the public Organisation projection to the current profile and current configuration revision.
7. Add administrator permission enforcement through the approved server-side permission service; Better Auth remains the identity/session provider, not the domain authorizer itself.

No production migration, database provisioning, authentication setup or production routing change is part of this design document.
