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
- No first Owner has been provisioned; live authentication verification and removal of temporary bootstrap access remain release gates.
- Do not add credentials, real user data, or private operator information to this public repository.

Live database connectivity, first-Owner provisioning, TOTP enrolment and the production rollout remain separate release gates.

## Domain implementation status

- Publication eligibility fails closed unless a record is explicitly published and has a non-empty published-revision pointer. Lifecycle remains independent from publication.
- Portfolio lifecycle vocabularies are separate for Products and Projects. Attribution values are represented as a stable domain vocabulary.
- Organisation and administration database schema, migrations and repositories are implemented. Portfolio persistence, admin draft/publication workflow, public list/detail pages and conventional PostgreSQL search/filtering are implemented. An initial 18-record catalogue is prepared for authenticated draft import. The public API, shared taxonomy/relationships/media, and other module implementation remain pending.

## Validation

The Platform CI workflow installs dependencies, commits an updated lockfile from trusted branch-push runs, then uses frozen-lockfile installation for validation. It runs TypeScript checking, unit tests, vinext compatibility checking, and a production build. A successful CI run validates the source/build pipeline; it does not prove that a deployed Worker, Cloudflare account binding, database, or production route works.
