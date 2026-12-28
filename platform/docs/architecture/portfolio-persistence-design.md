# Portfolio implementation — development

The unified registry uses a stable UUID paired with a shared content-record identity and a fixed Product/Project type. A type-specific immutable revision contains the public fields, independent lifecycle, classifications, featured flag, attribution statement and HTTPS destinations; a separate Product or Project detail row is linked by a composite type foreign key. Aggregate and revision pointer FKs prevent cross-record pointer substitution.

All writes are administrator-authenticated and MFA-gated, enforce module or platform grants, same-origin and bounded JSON. Owners and Administrators may publish, unpublish and archive; Editors may create/edit and restore private drafts. Save, restore, publication and withdrawal validate optimistic versions and append audit/outbox records within the transaction. Draft selection is private and audited. A publish reserves a slug in the explicit /portfolio namespace; historical slugs remain permanently allocated and resolve to the current published slug. Lifecycle and publication are independent.

Public catalogue and detail pages are request-rendered, read only the authoritative published pointers, exclude internal IDs and private revisions, and support PostgreSQL full-text and name search, group-wise OR/AND multi-filtering, featured ordering, newest and alphabetical sorting, URL-state preservation and twelve-item numbered pagination. Published empty lists and temporarily unavailable data are distinguishable.

The raw SQL migration is a versioned Drizzle custom migration so composite referential constraints, grants and the expression index are reviewed explicitly. No new production resources, migration or publish operation are authorised.

## Initial catalogue

Eighteen candidates are reviewed from the existing public catalogue, public repository metadata and public READMEs, with conservative status and development attribution. ClutchTopUp uses its broader digital top-up direction; Beyond the Page is development affiliation only, not ownership. BuildTrace is explicitly pre-implementation, Fake OS describes only the browser demonstration, and uncertain details are omitted. Import runs through the authenticated Portfolio console and is idempotent by seed key, creating private drafts and attributable audit records. Publication remains a separate explicit admin action. No fake administrator or system bypass is created.

## Remaining release gates

- First Owner provisioning and live authenticated import, edit/preview and publication verification.
- Canonical repository registry and typed associations, media lifecycle, shared taxonomy with stable IDs/aliases, cross-module relationships and standalone curated placement. The current classification strings are revision-scoped; dedicated taxonomy administration is not simulated.
- Conventional autocomplete, opt-in Gemini semantic search, public API v1 and public OpenAPI contracts; deliberately not represented as complete.
- Additional public content modules (Services, Partnerships, Resources), search indexing/operational scaling and production release gates.
