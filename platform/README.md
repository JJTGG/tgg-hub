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

This is an application scaffold, not a deployed service.

- No Cloudflare Worker has been created or deployed.
- No production domain, DNS record, Vercel project, or existing deployment has been changed.
- No database, Hyperdrive binding, authentication provider, storage bucket, or secret has been provisioned.
- The Worker configuration currently declares only the generated static-assets binding.
- Do not add credentials, real user data, or private operator information to this public repository.

Cloudflare resource provisioning, preview deployment, database connectivity, authentication, and production routing remain separate release-gated tasks.

## Domain implementation status

The first server-side domain policy is the shared publication eligibility check. It fails closed unless a record is explicitly published and has a non-empty published-revision pointer. Lifecycle remains independent from publication. This is a pure domain rule; no database schema or migration is implied.

## Validation

The Platform CI workflow installs dependencies, commits an updated lockfile from trusted branch-push runs, then uses frozen-lockfile installation for validation. It runs TypeScript checking, unit tests, vinext compatibility checking, and a production build. A successful CI run validates the source/build pipeline; it does not prove that a deployed Worker, Cloudflare account binding, database, or production route works.
