# TGG HUB Platform

The server-backed platform application is isolated in this directory. The existing repository-root website remains a separate application and is not migrated or reconfigured by this scaffold.

## Runtime

- Framework compatibility: vinext App Router on Vite
- Runtime target: Cloudflare Workers
- UI: React, TypeScript, and Tailwind CSS
- Cloudflare configuration: `cloudflare.config.ts` and the `cf` CLI
- Node.js: 22.12 or later
- Package manager: pnpm 11.1.1

## Commands

```bash
pnpm install
pnpm run dev
pnpm run typecheck
pnpm run test
pnpm run check
pnpm run build
pnpm run start
```

## Current boundaries

This is a development-preview application, not a production-ready service.

- The isolated Cloudflare Worker preview, development Neon database, and app/auth/bootstrap Hyperdrive bindings are configured.
- No production domain, DNS record, Vercel project, or existing production deployment has been changed.
- Organisation profile and configuration have independent published revision pointers. Public pages read only published data; the development scaffold remains available when nothing has been published.
- The development Owner has been provisioned and verified with TOTP. Temporary bootstrap access was removed. Do not provision another first Owner.
- Do not add credentials, real user data, or private operator information to this public repository.

The production rollout remains a separate release gate.

## Domain implementation status

- Publication eligibility fails closed unless a record is explicitly published and has a non-empty published-revision pointer. Lifecycle remains independent from publication.
- Portfolio lifecycle vocabularies are separate for Products and Projects. Attribution values are represented as a stable domain vocabulary.
- Organisation and administration database schema, migrations and repositories are implemented. Portfolio persistence, admin draft/publication workflow, public list/detail pages and conventional PostgreSQL search/filtering are implemented. The 17-record catalogue (Beyond the Page removed from the public catalogue) has been imported and published through the authenticated development Owner workspace. The public API, shared taxonomy/relationships/media, and other module implementation remain pending.

- Enquiries: general, commercial and partnership submissions are recorded privately with typed details, unique references, idempotent retries and rate limiting. Owner or explicitly entitled enquiry administrators can triage, assign, record internal notes and record actual external correspondence. Enquiry activity and notification outbox rows are atomic with the relevant change. The preview includes a fail-closed email dispatcher, delivery state, bounded rate-limit retry and an owner-only manual processor. No email sender is configured, so no messages are sent. Acknowledgements and internal notifications are not automatically delivered. Do not connect production traffic before a retention/anonymisation policy, abuse controls review and notification delivery are validated. No private enquiry data is included in public search or API responses.

## Validation

The Platform CI workflow installs dependencies, commits an updated lockfile from trusted branch-push runs, then uses frozen-lockfile installation for validation. It runs TypeScript checking, unit tests, vinext compatibility checking, and a production build. A successful CI run validates the source/build pipeline; it does not prove that a deployed Worker, Cloudflare account binding, database, or production route works.

## Content and notification operations

Services, Partnerships and Resources use independently versioned drafts and published snapshots. The Owner or module-specific permitted roles import the reviewed drafts, publish, revise or archive them. The public pages only display published snapshots. Collaboration opportunities are not claims of actual partnerships.

The notification dispatcher is disabled unless all five settings are configured: `NOTIFICATION_EMAIL_ACCOUNT`, `NOTIFICATION_EMAIL_TOKEN`, `NOTIFICATION_EMAIL_FROM`, `NOTIFICATION_EMAIL_INTERNAL`, and `NOTIFICATION_EMAIL_ALLOWLIST` (comma-separated verified test recipients, including the internal recipient). Store the token using Worker secrets, never commit it. Use only a verified TGG HUB sending identity. The Owner can process the queue manually; a future authenticated scheduler can POST to `/api/internal/notifications` with a separate `NOTIFICATION_SCHEDULER_TOKEN` secret (at least 32 characters). No scheduler is installed by this change. Old, closed, spam and reserved synthetic-domain submissions are suppressed; preview acknowledgements only target explicitly allowlisted addresses. Provider acceptance is not delivery confirmation. Ambiguous transport failures require operator review, not automatic resend.

Before production activation, approve retention/anonymisation durations, validate a real verified sender and delivery receipt, and configure monitored scheduled processing.
