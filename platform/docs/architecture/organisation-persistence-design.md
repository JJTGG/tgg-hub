# Organisation Persistence Design

**Status:** Organisation persistence, private admin workflows and first-Owner bootstrap implemented; development-only migrations applied; development Worker bindings configured; published public-page renderer implemented; first Owner provision and live authentication verification pending  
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

The application contracts define the domain and use-case boundaries. Their implemented persistence, authentication and integration-test status is recorded in Section 9; the existence of contracts alone is not evidence of live provider connectivity.

## 2. Recommended record layout

### 2.1 Organisation identity

`app.organisations`

- `id`: UUID primary key; stable and never derived from a name or slug.
- `organisation_key`: stable unique machine key; seed the TGG HUB record with `tgg-hub`.
- `created_at`: UTC `timestamptz`.

The MVP seeds one TGG HUB organisation. The schema does not need a general multi-tenant membership or tenant-routing subsystem.

### 2.2 Current profile and immutable revisions

`app.organisation_profiles` is the profile aggregate root, one row per organisation:

- `organisation_id`: primary key and FK to `organisations`.
- `draft_revision_id`: nullable FK to the current working draft revision.
- `published_revision_id`: nullable FK to the immutable revision currently served publicly.
- `version`: positive monotonically increasing integer for concurrency, starting at 1.
- `created_at`, `updated_at`: UTC `timestamptz`.

`app.organisation_profile_revisions` is append-only:

- `id`: UUID primary key.
- `organisation_id`: FK to `organisations`.
- `version`: monotonically increasing profile revision number.
- `snapshot`: JSONB containing only the six editable profile fields.
- `created_at`, `created_by_admin_id`.
- Unique constraint on `(organisation_id, version)`.

Every save creates a new immutable draft revision and moves `draft_revision_id`; it never overwrites a prior revision. Publishing advances `published_revision_id` to a selected validated revision. Publishing advances the published pointer and clears the current draft pointer in the same transaction. A later save creates a new draft revision. The public reader resolves the profile exclusively through `published_revision_id`. Revision snapshots are validated against a versioned application schema when read; JSONB is not used as a substitute for relational current-state fields.

The initial seed creates the organisation identity and profile aggregate at version 1 with null draft and published pointers. It does not create a public profile revision. A profile becomes publicly available only after an administrator saves and explicitly publishes a valid revision.

### 2.3 Public-site configuration

`app.organisation_site_settings` is the configuration aggregate root:

- `organisation_id`: primary key and FK.
- `draft_revision_id`: nullable FK to the current working configuration revision.
- `published_revision_id`: nullable FK to the configuration revision currently served publicly.
- `version`: positive monotonically increasing integer, starting at 1.
- `updated_at`: UTC `timestamptz`.

Each configuration save creates a new immutable `app.organisation_site_configuration_revisions` row and advances only `draft_revision_id`. Publishing advances `published_revision_id` to a selected validated revision. Configuration child records are scoped to that revision rather than overwritten in place:

- `homepage_sections`: revision ID, stable section key, title, visibility and position.
- `homepage_section_content_records`: section-to-content-record associations with explicit position and FKs to the shared content registry.
- `navigation_items`: revision ID, stable item ID, label, href, visibility and position.
- `footer_links`: revision ID, stable item ID, group, label, href, visibility and position.
- `official_channels`: revision ID, stable channel ID, label and href.
- `organisation_brand_assets`: revision ID, stable asset-reference ID, role and FK to `media_assets`.

The revision row records organisation, version, creator and creation time. Child rows are immutable after insertion. The settings row advances its draft pointer only after the complete new revision has been inserted and validated. Public reads resolve exclusively through the published pointer.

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

1. Verify the expected profile aggregate version.
2. Validate the candidate slug against the currently published Organisation slug and Organisation-local historical slugs. A global cross-module slug registry and final case-folding policy remain open before other content modules add public routes.
3. Insert a new immutable draft revision snapshot from allowlisted fields.
4. Advance `draft_revision_id`, increment the aggregate version and update `updated_at`; do not change `published_revision_id`.
5. Insert a bounded audit event identifying the draft save.

Any failure rolls back all effects. The previously published revision remains authoritative. A public cache/sitemap event is not emitted for a draft save.

### Configuration save

One database transaction must:

1. Verify the expected site-settings version.
2. Create the new configuration revision.
3. Insert all revision-scoped configuration rows and associations.
4. Validate all foreign keys and uniqueness constraints.
5. Advance `draft_revision_id` and version; do not change `published_revision_id`.
6. Insert a bounded audit event identifying the draft save.

A partial configuration must never become the working draft. The previously published revision remains publicly authoritative. A public cache/configuration event is emitted only when a revision is published.

### External work

Do not call email, Gemini, R2 or other external services while a database transaction is open. Outbox consumers perform post-commit work with idempotent delivery. Failure to refresh a cache or derived index must not roll back a committed profile/configuration save. Public delivery must still validate the authoritative published pointers.

## 5. Audit model

Use the shared `app.audit_events` table. For organisation mutations, record:

- Actor administrator ID.
- Action key, such as `organisation.profile.draft_saved`, `organisation.profile.previewed`, `organisation.profile.restored_as_draft`, `organisation.profile.published`, and the corresponding `organisation.site_configuration.*` actions.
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

A slug history row is inserted or its redirect target is advanced only when the corresponding profile revision is published; this pointer change and history update share one transaction. Draft saves do not change public slug routing. Old slugs are never silently reassigned to another public target. Route resolution checks the current slug first, then the history table and issues a permanent redirect. The exact namespace and case-folding rule must be shared with other public slugs before final constraints are written.

## 7. Publication model — approved

Organisation Profile and public-site configuration use draft-first, explicit publication. Saving changes must never alter public delivery.

### Revision and pointer semantics

- Profile and site configuration are separate aggregates with independent monotonically increasing versions.
- Every successful save creates a complete immutable revision and advances that aggregate's draft_revision_id.
- Each aggregate has an independent published_revision_id; public delivery reads only the revision referenced by that pointer.
- Saving a draft never advances the published pointer and never triggers public cache, sitemap or search-index refreshes.
- Publishing is a distinct, explicit use case. It validates the selected revision, checks the expected aggregate version, advances only the corresponding published pointer, writes an audit event and emits an outbox event atomically.
- Profile and site configuration may be published independently. A coordinated combined publish is not part of this implementation unless separately designed and approved.
- The initial seed creates the Organisation identity and empty profile/site-settings aggregates with null draft and published pointers. No public profile or configuration is returned until reviewed content is saved and explicitly published.
- Each save creates a new immutable draft revision. The aggregate's single draft pointer identifies the current working draft; previous draft revisions remain in history but are no longer the current working draft.
- Restoring any historical revision creates a new draft revision containing that historical snapshot. It never changes or deletes the selected historical revision and never publishes automatically.

### Preview and authorization

- Draft preview is a separate authenticated, non-cacheable server-side read path. It requires a preview permission and an explicit revision selection or the current draft pointer.
- The public projection must not accept caller-controlled revision IDs and must resolve only published pointers. Draft data must never be reachable through public routes, public API responses, search indexes or shared caches.
- Owner and Administrator may publish by default. Editor may create/edit drafts and preview but has no publishing permission by default. The server-side permission service is authoritative; UI visibility is not an authorization boundary.
- Draft save, preview, restore and publish operations are audited. Publish audit records identify the exact revision and prior/new pointer values without copying full content into audit metadata.

### Concurrency and failure behaviour

- Save, restore and publish commands carry expectedVersion and use atomic compare-and-swap at the repository/database boundary.
- A stale command returns a conflict and cannot overwrite a newer draft or published pointer.
- Publishing a selected revision must verify that it belongs to the same organisation and aggregate, is structurally valid, and remains available. A failed publish leaves the previous published pointer unchanged.
- Public cache invalidation and derived-index refresh are post-commit outbox work. Public delivery remains correct even if refresh is delayed because it rechecks the authoritative published pointer.

## 8. Implementation sequence and remaining work

**Implemented:** draft-first domain/application contracts; integer aggregate versions; immutable revision and publication use cases; permission-checked and audited draft preview; restore-as-new-draft use cases; audit/outbox persistence; Drizzle schema and five migrations; development database seed; separated app, auth and bootstrap roles; Better Auth email/password and TOTP configuration; MFA-gated administrator principal resolution; Owner/Administrator/Editor permission checks; authenticated Organisation draft/publish APIs; private profile and site-configuration editors; one-time first-Owner bootstrap function and token-gated provisioning endpoint; first-login TOTP enrolment UI with recovery-code acknowledgement; independent published profile/configuration read model and public-page rendering.

**Remaining:**
1. Verify live Cloudflare Worker-to-Neon connectivity and the deployed public renderer once reviewed content is published.
2. Run the one-time first-Owner provisioning operation, then remove ADMIN_BOOTSTRAP_TOKEN and the bootstrap Hyperdrive binding. No Owner account has been created yet; the development admin_profiles and admin_role_assignments tables remain empty.
3. Complete a real deployed TOTP enrolment and sign-in challenge test. CI verifies Better Auth database account creation, disabled ordinary signup, MFA gating and builds the TOTP enrolment/challenge UI; it does not substitute for the deployed end-to-end authenticator test.
4. Implement the versioned public API under /api/v1 with the approved API contracts and security controls; it is not part of the page renderer. Connect referenced module records and approved brand asset delivery as their implementation becomes available.
5. Add historical revision browsing/restoration controls and the media-library upload lifecycle; brand-asset references are currently preserved read-only in the configuration editor.
6. Define a global cross-module slug registry and case-folding rule before additional modules expose overlapping routes.

No production migration, production database mutation or production routing change is authorised by this design. Development-only database provisioning and migrations are tracked in the implementation status below.

## 9. Development implementation status

The initial PostgreSQL schema and five follow-up migrations are recorded in the Drizzle journal and applied to the Neon development branch only. The Drizzle migration ledger records all six migration files. Migration 0003 begins restricting administrator-table write privileges; migration 0004 installs the one-time first-Owner function; migration 0005 enforces the final app/auth/bootstrap role boundary, including revoking INSERT, UPDATE and DELETE from the app runtime on administrator tables. The default Neon branch and production website remain untouched.

The development database contains the Organisation aggregate roots, immutable profile/configuration revision tables, revision-scoped configuration children, audit and outbox tables, administrator identity/role tables, the shared content registry and media asset identity table. The initial seed creates only the TGG HUB organisation identity and empty aggregates; no profile content is published.

Three separate database roles are provisioned and now enforced by the migration chain:
- tgg_hub_app_runtime: access to the app schema; can read administrator profiles and role assignments for authorization; cannot insert, update or delete those records; cannot read auth; cannot update/delete audit events or immutable revision records.
- tgg_hub_auth_runtime: access to the auth schema; cannot read app.
- tgg_hub_bootstrap_runtime: can use the app schema and execute only app.bootstrap_first_owner(text,text); has no direct read or write privileges on administrator tables and cannot read auth. The function serializes concurrent attempts, refuses to run when any administrator profile already exists, creates a single platform Owner and writes the initialization audit event in the same transaction.

The platform branch now contains the Organisation PostgreSQL repositories, Better Auth configuration, MFA-gated administrator principal resolver, role-based Organisation authorizer, audited draft-preview use cases, and authenticated draft/publish API routes. The private console includes an MFA-aware sign-in page, protected administration shell, Organisation profile editor and independent public-site configuration editor. Administrator writes use bounded JSON bodies, exact same-origin checks and server-side role enforcement. The profile and configuration previews write audit events.

The one-time Owner setup uses a token-gated provisioning endpoint and a separate bootstrap auth instance; ordinary public signup remains disabled. The bootstrap route creates the Better Auth identity through the auth database connection, then calls the first-owner function through the restricted bootstrap database role. The initial login flow now supports first-login TOTP enrolment, requires acknowledgement of recovery codes, verifies the authenticator code, and checks the administrator session before entering the console. The normal application runtime cannot invoke the bootstrap function.

A PostgreSQL 18 integration job applies repository migrations to an ephemeral database and exercises nine scenarios: profile draft save with audit/outbox writes; stale-write rejection; explicit publication/public reads; rollback on an invalid content foreign key; complete relational configuration persistence/publication; Better Auth account creation/sign-in, disabled ordinary signup and the MFA-required administrator-principal gate; database-backed Owner/Editor permission behaviour with audited profile/configuration previews; first-Owner account creation through the restricted bootstrap auth instance and one-time database function, including rejection of a second bootstrap; and effective app/auth/bootstrap database-role privileges, including no administrator-table write/delete grants for the app runtime and function-only access for the bootstrap runtime. GitHub Actions run #50108095535 passed the integration suite, typecheck, migration consistency, unit tests, vinext compatibility, production build and isolated Cloudflare Worker preview deployment. This validates repository persistence and the tested bootstrap/authentication paths; it does not prove live Worker-to-Neon connectivity or the deployed TOTP enrolment and challenge flow.

Two persistence defects were corrected from database-backed tests: section IDs are bound as individual UUID parameters rather than one UUID-array value, and raw PostgreSQL timestamps are normalized to JavaScript Date values before entering domain aggregates and published projections. Better Auth text IDs are generated as UUID strings in the runtime rather than relying on a nonexistent database default. The admin request-body limit is enforced while streaming, not after buffering the complete request.

The Neon development branch was separately checked using each runtime identity after migration 0005. The app runtime can select but cannot insert, update or delete administrator profiles or role assignments and cannot execute the bootstrap function. The auth runtime can use auth but cannot use app or execute the bootstrap function. The bootstrap runtime can execute the one-time function but cannot select or directly mutate the administrator tables, create objects in the app schema, or access auth. These same privilege boundaries are now asserted in the ephemeral PostgreSQL CI suite. No administrator profiles or role assignments have been created in this development database.

**Development infrastructure:** Three Hyperdrive resources and the required Worker bindings and authentication/bootstrap secret names have been configured for the isolated development preview. No Owner has been provisioned. After successful provisioning, remove the temporary token and bootstrap binding. Database credentials and secrets must never be committed to GitHub or this document.

## 10. Public page rendering

The home page and the four public section pages resolve the stable Organisation identity through the app-runtime Hyperdrive connection. They read only the two published revision pointers and validate/allowlist each independently. An unpublished or invalid profile does not hide valid published configuration; an unpublished or invalid configuration does not hide a valid published profile. No public caller can select a revision. The auth and bootstrap connections are not used.

Published profile fields feed the home hero, About section and shared chrome. Published navigation, grouped footer links and official channels are shared across all public section pages. Homepage section order, visibility and titles are driven by published configuration for the supported keys `platform-areas`, `principles` and `about`; About requires a published profile. Unsupported section keys and referenced content records are not rendered pending their delivery modules. An explicitly empty published navigation or homepage section list is honoured.

The development scaffold remains visible when no configuration is published or loading fails. It is not presented as database-published content. The public pages are request-rendered rather than build-time snapshots of mutable data. The temporary static logo remains in use; brand asset references, cross-module records and private identifiers never enter the public projection. The public API is a separate release gate.
