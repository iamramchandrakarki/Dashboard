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
| `/vendors/:id` | Vendor profile, risk posture and assessment history |
| `/assessments` | Full assessment register with create, edit and delete |
| `/reports` | Filterable portfolio reports and CSV exports |
| `/settings` | Appearance, saved defaults, density and local data controls |
| `*` | Not-found recovery page |

Direct route requests are handled by `public/_redirects` on Cloudflare Pages.

## Current scope

- Vendor directory with URL-backed search, filters, sorting and pagination.
- Vendor detail pages with identity, risk posture, scheduled follow-ups and full
  assessment history, reachable by direct URL and browser history.
- Create, edit and delete vendors with validation, duplicate detection and a
  confirmation step; deleting a vendor also removes its linked assessments.
- Assessment register and vendor-level workflows with create, edit and delete,
  validation and deterministic rating synchronisation from the latest effective
  review.
- Reports with region, criticality, risk, outcome and period filters; metrics,
  risk distribution, regional exposure, activity and filtered CSV exports.
- CSV exports protect against formula injection, including values prefixed by
  whitespace, tabs or carriage returns, and handle Unicode, quotes, commas,
  multiline text and empty cells.
- Persisted theme, table density, page size, monitoring capacity and saved
  directory defaults, with explicit reset confirmation and storage-failure
  feedback.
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
- Reports and CSV exports are generated from the browser's current local state;
  report filter selections are session-only and reset on reload.
- The workspace is a demonstration, not a compliance or procurement system.

## Verification

GitHub Actions runs lint, type-check, unit tests, build, dependency audit and
Playwright tests for every push and pull request.
