# Vendor Risk Console

A frontend-only vendor risk and security monitoring dashboard. Vendors, assessment
history, regional exposure and monitoring capacity are presented in a single
enterprise workspace.

> **Demonstration data only.** Vendor ratings and assessment results are simulated
> examples. They are not real security assessments and must not be used to make
> procurement or risk decisions.

## Stack

- React 19, TypeScript and Vite
- Tailwind CSS 4 and shadcn/ui primitives
- Recharts (available for the later analytics milestone; current overview charts use SVG/CSS)
- React Router for client-side routes
- Vitest and Testing Library for unit/integration tests
- Playwright Chromium for browser tests

## Requirements

Node.js 22 LTS is the supported runtime. The version is pinned in `.nvmrc`;
npm 10 or newer is required.

```bash
nvm use
npm ci
npm run dev
```

The application is a static single-page app. Cloudflare Pages must serve
`index.html` for unknown routes; `public/_redirects` provides that rule.

## Routes

| Route | View |
| --- | --- |
| `/` | Security overview |
| `/vendors` | Searchable, filterable vendor portfolio |
| `/assessments` | Recent assessment activity |
| `/reports` | Portfolio reporting summary |
| `/settings` | Appearance and local data controls |
| `*` | Not-found recovery page |

Vendor detail routes (`/vendors/:id`) are reserved for the next milestone. Direct
route requests are handled by `public/_redirects` on Cloudflare Pages.

## Current scope

- Vendor directory with URL-backed search, filters, sorting and pagination.
- Create, edit and delete vendors with validation, duplicate detection and a
  confirmation step; deleting a vendor also removes its linked assessments.
- Assessment and reporting views backed by a deterministic demonstration dataset.
- Data-driven regional risk and monitoring capacity visualisations with text
  summaries, empty states and reduced-motion handling.
- Responsive sidebar navigation, mobile sheet, theme selection and route-level
  page loading.
- Versioned local storage with corruption quarantine and an inline reset flow.
- No authentication, backend, telemetry or paid API integration.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Type-check and create a production build |
| `npm run typecheck` | Run the TypeScript project build |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit and integration tests once |
| `npm run test:watch` | Run unit tests in watch mode |
| `npm run test:e2e` | Run Playwright browser tests |
| `npm run preview` | Preview the production build |

## Structure

```text
src/app/          routing, layout and providers
src/components/   shared UI and shadcn primitives
src/data/         typed demonstration seed data
src/features/     route-level product areas
src/lib/          risk, storage, CSV, URL and formatting helpers
src/store/        application state and reducers
e2e/              Playwright browser tests
docs/             recovery plan and progress evidence
```

## Data and storage

Application data is stored locally in the browser under versioned keys. There is
no backend, authentication, telemetry or paid API. Clearing site data resets the
workspace to the deterministic demonstration seed.

## Known limitations

- Single-user, local-only data with no server-side audit trail or access control.
- Ratings are simulated and clearly labelled in the interface.
- The workspace is a demonstration, not a compliance or procurement system.

## Verification

GitHub Actions runs lint, type-check, unit tests, build, dependency audit and
Playwright tests for every push and pull request.
