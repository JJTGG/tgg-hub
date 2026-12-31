# Media management: staged delivery

## Implemented: deployment asset inventory

The Owner-only, MFA-verified read endpoint lists the nine reviewed portfolio images directly from the existing rendering manifest, with current published-revision matches from PostgreSQL. The screen provides previews, search, dimensions, provenance and an unreferenced filter. Reference status is not asset visibility: bundled files remain publicly addressable. No upload, replacement or deletion operation is exposed. The trusted bundled brand mark remains separate. No new database migration or binding is needed for this increment.

## Next: privately managed images

Use an isolated private development R2 bucket for object bytes and the existing app schema for searchable asset metadata. R2 is not currently enabled in the target account. Do not turn on paid storage or create a public bucket as a side effect of this work.

- Accept authenticated same-origin Owner uploads of JPEG, PNG and WebP initially. Require bounded streaming, content inspection and actual image decoding before considering a file valid. Reject active content, files with unexpected types, excessive dimensions and arbitrary remote URL imports. Do not rely on extensions or claimed MIME types; do not claim malware scanning if unavailable.
- Use opaque generated object keys and a private binding; never expose storage credentials or accept a caller's chosen object key. Keep uploaded bytes inaccessible publicly by default.
- Track actor, verified file metadata, checksum, processing/review state and version in PostgreSQL. Keep draft asset references separate from published revisions. Restore and publish operations must preserve the intended immutable revision and check eligible assets.
- Deliver only explicitly eligible published assets through the Worker, checking current references; avoid a cache policy that defeats withdrawal. Public responses use a fixed verified MIME type and nosniff. Keep private previews authenticated and uncacheable.
- Account for partial failures across object storage and PostgreSQL, including retry-safe operations and orphan cleanup. No hard deletion while referenced; revoke delivery independently of eventual storage cleanup.
- Stage and review migration 0010 separately before applying it to Neon development. Test upload bounds, type mismatch, role/CSRF checks, object failures, withdrawal and direct URL access. Inventory existing images and review provenance before migrating; never reintroduce withdrawn personal projects.

The upload workflow, database schema, private serving and migration of existing bytes are not complete.
