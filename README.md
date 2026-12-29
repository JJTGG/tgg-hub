# TGG HUB

**Independent by design. Connected by purpose.**

TGG HUB is the ecosystem layer for independent software products, platforms, infrastructure systems, tools, and research. Projects retain their own identities, repositories, architecture, and lifecycle; shared capabilities and integrations are introduced only where they serve a real need.

[Public website](https://tgg-hub.vercel.app/) · [Platform development branch](https://github.com/JJTGG/tgg-hub/tree/development/platform) · [Project repositories](https://github.com/JJTGG?tab=repositories)

## Public experience

![TGG HUB public ecosystem homepage with the heading Different projects. Shared direction.](https://raw.githubusercontent.com/JJTGG/JJTGG/1a3319bc2ef5a9becc05bbe4abfef544ecc2557a/assets/tgg-hub-public.jpg)

*Actual public website captured on December 28, 2026. It is the existing root website, not the development platform preview.*

## Two applications, distinct lifecycles

| Surface | Status | Purpose |
| --- | --- | --- |
| Repository-root website (`main`) | Publicly deployed | Ecosystem information, project discovery, About, Contact, and project detail pages. |
| [Platform application](https://github.com/JJTGG/tgg-hub/tree/development/platform/platform) | Development preview | Server-backed public experience, portfolio publication, organisation identity, administration, and progressively introduced business capabilities. |

The platform is isolated under `platform/` on the development branch. The existing production website remains separate; development preview validation is not a production rollout.

## Ecosystem

| Project | Direction |
| --- | --- |
| [ClutchTopUp](https://github.com/JJTGG/clutchtopup) | Digital top-ups across gaming, airtime, data, and utilities; expanded first usable release in development. |
| [NEXVARIN](https://github.com/JJTGG/NEXVARIN) | Independent infrastructure and build/deployment engineering. |
| [AI Arena](https://github.com/JJTGG/ai-arena) | Multi-model AI comparison workspace. |
| [Agoré](https://github.com/JJTGG/Agore) | Independent social and communication platform. |
| [Meayu](https://github.com/JJTGG/meayu) | Personalized digital experiences and platform capabilities. |
| [LINKSPAN](https://github.com/JJTGG/LINKSPAN) | Universal integration and orchestration infrastructure. |
| [Trading Tools](https://github.com/JJTGG/trading-tools) | Trading decision support, not trade execution. |

This is a selected overview, not a dependency graph or a guarantee of feature completeness. Product code lives in its own repository.

## Platform development

The following describes development-branch source and verified workflow evidence, not production availability:

- Responsive public experience with portfolio, services, partnerships, resources, About and Contact surfaces.
- Portfolio persistence, draft/publication workflow, public list/detail views, and conventional PostgreSQL search and filtering.
- Organisation and administration persistence, revision pointers, and fail-closed publication eligibility.
- Isolated server-backed development preview with automated validation.

The public API, completed enquiry workflows, shared taxonomy and relationships, media management, remaining module implementation, and production rollout require further work. Publication data and administrative readiness must be verified separately. Unified accounts are not part of the current foundation.

## Architecture

```mermaid
flowchart TD
    Hub["TGG HUB ecosystem"]
    Site["Public website (main)"]
    Platform["Platform (development preview)"]
    Public["Public portfolio and information"]
    Admin["Administration and publication"]
    Data[("PostgreSQL development data")]
    Products["Independent products and infrastructure"]
    Hub --> Site
    Hub --> Platform
    Hub --> Products
    Platform --> Public
    Platform --> Admin
    Public --> Data
    Admin --> Data
```

The diagram shows organisational and application boundaries; standalone products are not embedded in the Hub application.

## Development

### Root website

The root application uses Next.js, React, and TypeScript. Its `package.json` specifies Node.js 20.9 or newer.

```bash
git clone https://github.com/JJTGG/tgg-hub.git
cd tgg-hub
npm install
npm run typecheck
npm run dev
```

Stop the development server before running the production build check:

```bash
npm run build
```

The default branch has no checked-in package lockfile; the install is not claimed to be a fully reproducible dependency resolution.

### Isolated platform application

Follow the [platform README](https://github.com/JJTGG/tgg-hub/blob/development/platform/platform/README.md) for Node.js 22.12+, pinned pnpm, local development and test commands, and environment boundaries. The development stack includes vinext/Vite, React, TypeScript, Tailwind CSS, Cloudflare Workers, PostgreSQL, Drizzle, and Better Auth. Keep production credentials and data out of local development and public documentation.

## Validation

[Platform CI — successful run](https://github.com/JJTGG/tgg-hub/actions/runs/52300689400) at `269d51a10f1c` (December 28, 2026) included type checking, unit tests, compatibility checking, build, isolated PostgreSQL integration, and isolated Cloudflare Worker preview deployment.

A successful development build and preview workflow does not authorize production deployment or establish complete product readiness.

## Principles

- **Independence:** Products keep their purpose and identity.
- **Utility:** Build capabilities that create measurable value.
- **Evolution:** Connect systems deliberately without unnecessary coupling.
- **Evidence:** Distinguish implemented, verified, proposed, and released capabilities.
- **Governance:** Maintain explicit publication, privacy, and administrative boundaries.

Visit the [public website](https://tgg-hub.vercel.app/) for the current public experience. No new license terms are introduced by this README.
