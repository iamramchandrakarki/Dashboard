# Recovery Plan — Vendor Risk Console

**Status:** Phase 1 audit complete. Awaiting plan approval.

**Branch:** `feat/dashboard-recovery` (local only; not pushed)
**Baseline commit:** `de6a523` (`main`)
**Updated:** 2026-11-28

## 1. Objective

Turn the unfinished single-screen dashboard into a coherent, frontend-only vendor risk
management application for teams that monitor third-party software providers. The result must be
useful without a backend, honest about its demonstration data, and maintainable by a small team.

The recovery is deliberately staged. Phase 1 (this document and `RECOVERY_PROGRESS.md`) records
the audit, baseline, architecture, milestones, acceptance criteria and risks. No application code
has been changed yet.

## 2. Scope boundary

In scope:

- React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui, Radix UI, Recharts and npm remain the stack.
- A multi-route application shell with working navigation and responsive layouts.
- A vendor directory with create, read, update, delete, search, filtering, sorting and pagination.
- Vendor detail views, assessment history, risk classification and score visualisation.
- Dashboard metrics, regional breakdown and monitoring capacity charts.
- A reports view with client-side CSV export.
- Persistent dashboard preferences, light/dark/system themes and local data persistence.
- Unit tests, browser tests and GitHub Actions verification.
- Documentation of real limitations, especially the simulated nature of all ratings.

Out of scope unless separately approved:

- Backend services, databases, authentication, authorisation or multi-user collaboration.
- Paid security-rating APIs, vulnerability scanners or live vendor feeds.
- Claims that simulated ratings are real assessments.
- Deployment, release publication or merging to `main`.

## 3. Baseline summary

| Area | Phase 1 result |
| --- | --- |
| Git | 13 commits, one branch (`main`), clean tree, HEAD `de6a523`, tag `Typescript` |
| Application | One dashboard route; no router; no vendor directory or CRUD |
| Build | Passes: 2,456 modules, 781.38 kB JS (228.56 kB gzip), chunk-size warning |
| Lint | Fails: 4 errors (3 fast-refresh, 1 React purity) |
| Tests | None |
| CI / docs | No `.github`, README, tests or product documentation |
| Dependencies | 43 advisories (3 low, 9 moderate, 31 high); 25 packages behind latest |
| Runtime smoke | Page loads with no console errors; mobile sidebar auto-opens on load |
| Data | Hard-coded chart arrays and ~470 lines of commented vendor data; no model or persistence |

Details and evidence are in `RECOVERY_PROGRESS.md`.


## 4. Product model

**Working product name:** Vendor Risk Console.

**Primary user:** a security, GRC or procurement lead responsible for a portfolio of third-party
software providers.

**Core jobs:**

1. See portfolio exposure at a glance: how many vendors, which are high risk, what is overdue.
2. Find a vendor quickly and inspect its rating, risk tier, ownership and assessment history.
3. Keep the vendor register current through simple, validated create/edit/delete flows.
4. Record assessment activity and upcoming assessment dates.
5. Produce a filtered register or assessment export for internal review.
6. Keep personal display preferences between sessions.

**Product principles:**

- Demonstration data is labelled wherever a rating or assessment could be mistaken for fact.
- Every visible control works, is intentionally disabled with an explanation, or is removed.
- Information hierarchy over decoration: restrained colour, no gradients, no badge sprawl.
- Local-first: no network calls for vendor or assessment data.
- Accessible by keyboard and usable at 375 px, 768 px, 1024 px and 1440 px.

## 5. Information architecture

| Route | Purpose |
| --- | --- |
| `/` | Overview: KPI band, regional risk chart, capacity chart, high-risk list, assessment queue |
| `/vendors` | Vendor directory with search, filters, sorting, pagination and create action |
| `/vendors/:id` | Vendor detail: profile, simulated rating, risk tier, assessment history |
| `/assessments` | Assessment register across vendors, filterable and exportable |
| `/reports` | Risk register and assessment coverage reports, CSV export |
| `/settings` | Theme, table density, page size, default filters, monitoring capacity, reset data |
| `*` | Not-found page with a link back to the overview |

Create, edit and delete vendor flows open as accessible dialogs from the directory or detail
view. Assessment creation opens from the vendor detail view. Deep links and browser back/forward
must work; vendor filters and pagination are represented in the query string.

## 6. Technical architecture

```text
Routes / pages
   |-- layout: sidebar, header, page header, outlet
   |-- feature hooks (useVendors, useAssessments, useDashboardMetrics)
          |-- pure selectors and query helpers
          |-- AppDataProvider (vendor + assessment state, persistence status)
                 |-- repository / storage adapter (versioned localStorage)
                 |-- deterministic seed data (clearly marked demo)
   |-- presentational components (tables, dialogs, charts, empty states)
```

**State management:** React context plus a reducer. No Redux, Zustand, React Query or server-state
library is needed for local synchronous data. Derived metrics and filtering are pure functions so
they can be unit tested without rendering.

**Routing:** add `react-router-dom` as the only new runtime dependency. A hand-rolled router would
save a dependency but would reimplement history, nested layouts, scroll restoration and focus
handling. Route-level code splitting keeps the initial bundle controlled.

**Data access:** a small repository module owns reading, validating, versioning and writing
localStorage. Components never touch `localStorage` directly. This keeps corruption handling and
future replacement by an API in one place.

**Forms:** controlled native inputs with a small validation module. No form library is required
for the handful of fields involved. Validation errors are rendered inline with `aria-describedby`,
and focus moves to the first invalid field on submit.

**Charts:** reuse Recharts through `ChartContainer`. Refactor `AppBarChart` and `AppRadialChart`
to accept typed data and labels instead of importing constants directly. Provide a visually hidden
tabular summary for screen-reader users and disable chart animation under `prefers-reduced-motion`.

**No network calls** for application data. Avatar and vendor logos must be local initials or
locally generated marks so the app works offline and does not leak usage to third parties.

## 7. Data model

```ts
type Region = 'north-america' | 'europe' | 'asia-pacific' | 'latin-america' | 'middle-east-africa';
type VendorStatus = 'active' | 'under-review' | 'inactive';
type Criticality = 'tier-1' | 'tier-2' | 'tier-3';
type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
type DataAccess = 'pii' | 'financial' | 'health' | 'credentials' | 'business' | 'none';

interface Vendor {
  id: string;
  name: string;
  website: string;
  category: string;
  region: Region;
  status: VendorStatus;
  criticality: Criticality;
  dataAccess: DataAccess[];
  owner: string;
  contractRenewal: string | null; // ISO date
  rating: number;                // 0-100, simulated
  ratingTrend: number;           // change since previous simulated rating
  lastAssessedAt: string | null;
  nextAssessmentDue: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

interface Assessment {
  id: string;
  vendorId: string;
  completedAt: string;
  framework: 'SOC 2' | 'ISO 27001' | 'NIST CSF' | 'Internal';
  score: number;                 // 0-100, demonstration assessment
  status: 'completed' | 'scheduled' | 'overdue';
  assessor: string;
  summary: string;
  findings: Array<{ severity: 'low' | 'medium' | 'high'; title: string; resolved: boolean }>;
}

interface Preferences {
  theme: 'light' | 'dark' | 'system';
  pageSize: 10 | 25 | 50;
  density: 'comfortable' | 'compact';
  defaultRegion: Region | 'all';
  defaultRisk: RiskLevel | 'all';
  monitoringLimit: number;
  sidebarOpen: boolean;
}
```

Seed data: approximately 24 vendors and 40 assessments across all regions, categories and risk
tiers. The existing commented `VENDOR_MOVEMENTS` list is the starting point, but it will be
converted to typed, validated records with realistic dates and no external favicon dependency.

## 8. Risk and rating model

Security ratings are simulated. They are not scans, certifications or assessments by a rating
provider. The UI must say so at the point of use and in the README.

Risk is derived deterministically from the simulated rating, vendor criticality and sensitive
data access:

```text
base = 100 - rating
criticalityWeight = tier-1 ? 10 : tier-2 ? 5 : 0
sensitiveWeight = sensitive data types present ? 5 : 0
riskScore = clamp(base + criticalityWeight + sensitiveWeight, 0, 100)

low: 0-24   medium: 25-49   high: 50-74   critical: 75-100
```

`ratingTrend` is the difference from the previous simulated rating. It is not a real market
signal. Assessment scores are separate demonstration records and do not silently overwrite the
vendor rating.

Boundary cases (0, 24/25, 49/50, 74/75, 100) must have unit tests.

## 9. Persistence and error handling

| Key | Content |
| --- | --- |
| `vrc:data:v1` | `{ schemaVersion, vendors, assessments }` |
| `vrc:prefs:v1` | `Preferences` |
| `vrc:theme` | Theme value, duplicated for the pre-paint theme script |
| `vrc:data:corrupt:<timestamp>` | Quarantined unparseable payload, best effort |

Rules:

- Validate parsed data with lightweight guards. Invalid data falls back to the seed, preserves a
  corrupt copy when possible, and shows a non-blocking warning.
- Catch `QuotaExceededError` and storage-denied errors. Keep working in memory and tell the user
  that changes will not survive reload.
- Apply a schema version and write explicit migrations; never silently assume an old shape.
- Synchronise across tabs with the `storage` event where practical; document that this is
  last-write-wins and not multi-user.
- `Reset demo data` requires confirmation and restores the deterministic seed.
- An error boundary wraps the routed application with a reload and reset path.
- Empty states exist for: no vendors, no search results, no assessments, no high-risk vendors and
  no upcoming assessments. Each explains what happened and offers the next action.

## 10. UI direction

**Brand:** working wordmark `Vendor Risk Console`, short form `Vendor Risk`. Retain the existing
grid mark as the basis for a simple logo; replace the `NoobHub` name and page title. Use no
gradients, glows or decorative illustration.

**Typography and colour:** self-host Inter (remove the Google Fonts request) and map it to `--font-sans`; the current build
downloads Inter but renders the system font. Keep the zinc/neutral foundation and the existing
blue primary. Define semantic risk colours with light/dark variants and check contrast. Use
`tabular-nums` for scores and counts.

**Layout:** one primary content column, 4 KPI tiles in a single divided band rather than four
separate cards, two main analysis panels, then two compact lists. Cards use borders, not heavy
shadows. Keep the existing floating sidebar treatment but remove the forced collapsed state.

**Components:** reuse `Button`, `Card`, `ChartContainer`, `DropdownMenu`, `Sheet`, `Sidebar`,
`Tooltip` and `Skeleton`. Add only small local primitives: dialog, table, badge, textarea, alert
and pagination. Prefer native `<select>`, `<input>` and `<label>` for reliability. No new UI
framework or icon library.

**Motion:** only functional transitions (theme icon, sidebar, dialog). No entrance animations on
tables or metrics. Respect `prefers-reduced-motion` in CSS and disable Recharts animation.

**Data honesty:** a persistent but quiet `Demo data` indicator in the app shell; `Simulated`
labels beside ratings; explanatory tooltips; a short note in the README and on the settings page.

## 11. Accessibility and responsive behaviour

- Skip link to main content; one `h1` per route; logical heading order.
- All icon-only controls have accessible names; no unnamed dropdown triggers.
- Dialogs use Radix Dialog with title/description, focus trap, Escape to close and focus return.
- Forms: labels, required indicators, inline errors, `aria-invalid`, keyboard submit.
- Tables: caption, column headers, sortable headers expose `aria-sort`, row actions labelled.
- Status and risk use text plus colour, never colour alone.
- Keyboard-only paths for navigation, filters, dialogs, pagination and theme switching.
- Visible focus rings; target size at least 24x24 px (36-40 px for primary controls).
- Mobile sidebar is closed by default, closes on navigation, and has a visible close control.
- No horizontal page scroll at 375 px. Tables become stacked cards or scroll within a labelled
  region on small screens.
- Chart summaries are available as text tables for assistive technology.


## 12. Testing and CI

**Unit and component tests (Vitest + React Testing Library + jsdom):**

- Risk scoring boundaries, tier escalation and trend formatting.
- Vendor search, multi-filter, sort, pagination and URL-state helpers.
- Storage parsing, schema migration, corrupt/denied/quota handling and reset.
- CSV quoting, CRLF, BOM and spreadsheet formula-injection mitigation.
- Metric aggregation, date formatting and assessment status derivation.
- Vendor form validation and duplicate names.
- Directory table: sorting, empty state, result count, pagination.
- Dialog: focus, validation, save and cancel.
- Sidebar/theme preferences and mobile close-on-navigate.

**Browser tests (Playwright, Chromium):**

1. Overview loads with seeded metrics and no console errors.
2. Every navigation route works with direct URL entry and refresh.
3. Create vendor -> appears in directory -> edit -> persists after reload.
4. Delete vendor with confirmation -> removed -> persists after reload.
5. Search, filter, sort and paginate; reset filters restores the full list.
6. Vendor detail shows assessment history; add assessment and see it in the timeline.
7. CSV download has the expected filename, header and filtered rows.
8. Theme and preferences survive reload; system theme responds to emulation.
9. Mobile viewport: sidebar closed, opens, navigates and closes.
10. Dialog is keyboard operable and returns focus; 404 route is reachable.

**CI (`.github/workflows/ci.yml`):**

- Trigger: pull requests and pushes to `main`.
- `verify` job on Node 22 LTS: `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test:unit`,
  `npm run build`.
- `e2e` job: install Chromium, run `npm run test:e2e` against `vite preview`, upload the report on
  failure.
- Cache npm downloads; keep permissions read-only; no secrets required.
- Dependency audit is a separate scheduled/manual check until the known advisories are resolved.
  It is not silently made non-blocking inside the quality gate.

**Rules:** do not skip, `.only`, loosen assertions or delete tests to get green. Fix the cause or
document a genuine environment limitation.


## 13. Prioritised milestones

Estimates assume one engineer and include tests for each milestone.

### M0 — Recovery guardrails (0.5-1 day)

Work:

- Fix the four lint errors without weakening application rules: split theme context/hook where
  useful, add a narrow override for shadcn-generated primitives, and remove the impure random
  width in `SidebarMenuSkeleton`.
- Repair `tsconfig` paths that only work when the checkout directory is literally named
  `Dashboard`; use `./src` and `./node_modules/.tmp`.
- Add scripts: `typecheck`, `test:unit`, `test:e2e`, `format`, `format:check`.
- Add Vitest/RTL config, Playwright config, test setup, ignore test artefacts.
- Add the first CI workflow and README skeleton.
- Refresh compatible dependency versions within existing ranges; move build-only Tailwind/Vite
  packages to `devDependencies`; re-run audit and record what remains.

Acceptance: `npm ci`, lint, typecheck, unit tests and build pass; CI configuration is valid; no
product behaviour changes; baseline evidence is updated.

### M1 — Application shell and data foundation (1.5 days)

Work:

- Add React Router, `AppLayout`, route placeholders, active navigation, 404 and document titles.
- Remove the forced `open={false}` / mount-time sidebar toggle. Desktop default open; mobile
  closed; state persisted; close on navigation; visible close button.
- Rebuild the header/page header so actions are route-specific; remove fake search/customize
  buttons until they have behaviour.
- Fix theme flash with a pre-paint script, validate stored values, follow system changes and
  persist across reloads.
- Add the data model, deterministic seed, storage adapter, provider, error boundary, empty/error
  states and reset flow.
- Replace remote avatars with local initials and remove the fake account switcher.

Acceptance: every route deep-links and refreshes; mobile sidebar starts closed; theme has no
flash; corrupt storage falls back safely; no unnamed or dead controls in the shell; keyboard
navigation works.

### M2 — Overview dashboard (1.5 days)

Work:

- KPI band: active vendors, high/critical risk count, average simulated rating, overdue
  assessments, capacity used.
- Regional risk breakdown (stacked bars) and monitoring capacity radial, both data-driven.
- High-risk vendor list and assessment queue with links to detail.
- Demo-data labels and chart text summaries.
- Empty states for a fresh/cleared portfolio.

Acceptance: metrics match seed and update after CRUD/assessment changes; charts render in both
themes and at all breakpoints; no hard-coded array indexing; reduced-motion respected.


### M3 — Vendor directory and CRUD (2 days)

Work:

- Sortable, filterable, searchable table with pagination and URL state.
- Create/edit dialog with validation, duplicate-name check and safe website URLs.
- Delete confirmation with explicit vendor name; removal persists.
- Empty and no-results states; clear-filters action; result count.
- Responsive list presentation for narrow screens.

Acceptance: create/edit/delete survive reload; search covers name, website, category and owner;
filters combine correctly; sorting and pagination are deterministic; keyboard-only flow works;
validation and destructive confirmation are accessible.

Implementation: `6222382`, `d5ac51f` and `c6e1f01`; verification and screenshots are recorded
in `docs/RECOVERY_PROGRESS.md`.

### M4 — Vendor detail and assessments (1.5 days)

Work:

- Detail header with edit/delete, risk tier, simulated rating gauge and metadata grid.
- Assessment timeline/table with framework, score, status, date and findings.
- Score history chart and add-assessment dialog.
- Not-found vendor state; deletion returns to the directory with a status message.

Acceptance: history is ordered and complete; adding an assessment updates detail, dashboard and
assessment register; invalid IDs show a useful 404; no rating is presented as real.

### M5 — Reports, export and preferences (1 day)

Work:

- Reports view with risk register summary, assessment coverage and filters.
- Vendor and assessment CSV exports with safe escaping and formula-injection mitigation.
- Settings: theme, page size, density, default filters, monitoring capacity, reset demo data.
- Preferences persist and are applied on load.

Acceptance: exports contain exactly the filtered rows and correct headers; filenames include the
date; preferences survive reload; reset restores the seed and requires confirmation.

### M6 — Hardening and release candidate (1.5-2 days)

Work:

- Full responsive pass at 375, 768, 1024 and 1440 px.
- Accessibility pass: keyboard, focus, names, contrast, chart summaries, reduced motion.
- Add/complete unit and Playwright suites; remove flaky waits.
- Add GitHub Actions; verify a clean clone build and CI run.
- Write README with setup, scripts, demo-data disclosure, architecture and limitations.
- Re-run audit and either resolve or document residual advisories.
- Update `RECOVERY_PROGRESS.md` with evidence and a release-candidate checklist.

Acceptance: all quality gates pass; no known critical/high functional defects; limitations are
documented; no merge/deploy occurs without separate approval.

## 14. Release acceptance criteria

**Functional**

- [ ] All routes work on direct load, refresh and browser back/forward.
- [ ] Vendor CRUD persists across reload and shows validation errors.
- [ ] Search, combined filters, sorting and pagination work together and are reflected in the URL.
- [ ] Vendor detail shows metadata, risk classification, simulated rating and assessment history.
- [ ] Assessments can be viewed across vendors and added from a vendor.
- [ ] Reports and both CSV exports work with filtered data.
- [ ] Theme, page size, density, default filters, capacity and sidebar state persist.
- [ ] Reset demo data restores the seed after confirmation.
- [ ] Every visible button/link has a working action or is removed/disabled with a reason.

**Data honesty**

- [ ] Every rating surface labels the rating as simulated.
- [ ] Assessment records are labelled as demonstration data.
- [ ] README and settings explain what is simulated and what is stored locally.
- [ ] No network request is required for vendor, assessment, avatar or logo data.


**Quality**

- [ ] `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test:unit`, `npm run build` pass.
- [ ] Playwright suite passes in Chromium.
- [ ] No console errors or unhandled promise rejections on primary journeys.
- [ ] No horizontal page overflow at 375 px; layouts usable at all four breakpoints.
- [ ] Keyboard-only completion of navigation, filters, CRUD dialog and theme switching.
- [ ] Dialogs trap and restore focus; icon buttons have names; sortable headers expose state.
- [ ] `prefers-reduced-motion` disables non-essential motion.
- [ ] Light and dark contrast checks pass for text, controls and risk indicators.
- [ ] Initial JS is below 300 kB gzip, or the exception is documented with evidence.

**Engineering**

- [ ] `tsc -b` passes when the checkout directory is not named `Dashboard`.
- [ ] No direct `localStorage` access outside the storage module.
- [ ] No `any` added to application code without justification; no ignored type errors.
- [ ] Tests cover the risk model, query helpers, storage edge cases and CSV safety.
- [ ] CI runs on pull requests and is green.
- [ ] No secrets, credentials or real vendor data are committed.
- [ ] Commits are small and descriptive; no model names in repository files or commits.

## 15. Risks and limitations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Simulated ratings mistaken for real assessments | Misinformed risk decisions | Persistent demo label, `Simulated` text, README, in-app explanation |
| No backend or auth | Data is local, unshared and visible to anyone using the browser profile | Single-user demo scope; do not enter real data; document clearly |
| localStorage limits, clearing and corruption | Data loss | Versioned schema, validation, quarantine, quota/denied handling, reset, export |
| No server-side audit trail | Cannot prove who changed what | Out of scope; document as a limitation |
| 43 known dependency advisories (31 high), mostly build tooling; `recharts` pulls vulnerable `lodash` | Supply-chain and maintenance risk | Move build deps to dev, refresh compatible versions, re-audit, evaluate Recharts 3 with regression tests, document residuals |
| Recharts 2 bundle size and accessibility | Slow first load; chart data hard to reach | Route-level lazy loading, text summaries, reduced-motion, keep v2 until upgrade is tested |
| CSV formula injection | Spreadsheet executes crafted cell content | Prefix risky leading characters, quote cells, test |
| Browser APIs (`crypto.randomUUID`, `matchMedia`, `Blob`) | Older browser gaps | Modern evergreen support; feature-detect where reasonable; document support |
| Google Fonts and remote avatars at runtime | Offline failure, privacy leak, layout shift | Self-host Inter, use local initials, remove third-party requests |
| Node/npm version drift (local Node 26, CI Node 22) | Install/build differences | Pin CI Node 22, add `.nvmrc`/engines, verify clean install |
| Playwright browser download / CI minutes | CI friction | Chromium only, upload report on failure, keep suite focused |
| Scope growth into backend/PDF reporting | Delay | Explicit out-of-scope list; approval required |

## 16. Files requiring modification

**Configuration and repository**

- `package.json`, `package-lock.json` — scripts, router, test tooling, dependency placement.
- `vite.config.ts` — test/build integration if needed; preserve aliases.
- `vitest.config.ts` (new), `playwright.config.ts` (new), `src/test/setup.ts` (new).
- `eslint.config.js` — test globals, generated-UI override, artefact ignores.
- `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` — portable paths.
- `index.html` — title, meta, theme pre-paint script, font mapping.
- `.gitignore`, `.prettierignore` — coverage, Playwright reports, test results.
- `.github/workflows/ci.yml` (new), `README.md` (new), `docs/*` (new).

**Existing application files**

- `src/main.tsx`, `src/App.tsx` — providers, router, error boundary.
- `src/index.css` — font tokens, risk tokens, reduced motion, focus and table styles.
- `src/components/AppSidebar.tsx` — remove mount toggle, active links, mobile close, real user menu.
- `src/components/Header.tsx`, `Page.tsx` — responsive shell and route-level page header.
- `src/components/DashboardCard.tsx` — typed actions, accessible menu, optional footer.
- `src/components/AppBarChart.tsx`, `AppRadialChart.tsx` — data props, labels, empty/accessibility states.
- `src/components/ThemeProvider.tsx`, `ThemeToggle.tsx` — storage validation, system sync, no flash.
- `src/components/UserMenu.tsx` — keyboard trigger, working links, no fake accounts.
- `src/components/ui/sidebar.tsx` — remove impure random width; keep generated primitive.
- `src/components/ui/button.tsx` — lint boundary only, unless a variant is added.
- `src/constants/index.ts` — split navigation and seed; remove dead commented block.
- `src/assets/Logo.tsx` — rename and retain the grid mark.
- `src/hooks/use-mobile.ts` — shared breakpoint hook, stable initial value.

**New application areas**

- `src/app/` — providers, router, layouts, error boundary.
- `src/routes/` — overview, vendors, vendor detail, assessments, reports, settings, not found.
- `src/features/vendors/` — types, validation, risk/query selectors, repository, seed.
- `src/features/assessments/` — types, selectors, repository additions.
- `src/features/dashboard/` — metric and chart view models.
- `src/features/reports/` — report selectors and CSV builders.
- `src/components/dashboard/`, `vendors/`, `assessments/`, `reports/`, `common/` — feature UI.
- `src/components/ui/dialog.tsx`, `table.tsx`, `badge.tsx`, `textarea.tsx`, `alert.tsx` — local primitives.
- `src/lib/` — risk, CSV, date/format, query helpers.
- `src/test/`, `e2e/` — fixtures and tests.

## 17. Git and approval workflow

- Work stays on `feat/dashboard-recovery`; `main` is never modified directly.
- Commits are small and descriptive, grouped by milestone (for example: `fix: make tsconfig paths
  portable`, `feat: add vendor directory filters`, `test: cover risk scoring boundaries`).
- No model names, generated-by lines or vendor branding in public repository files or commit
  messages.
- No merge, deployment, release tag or package publication without explicit approval.
- The branch is not pushed until the plan is approved; CI evidence will be attached after push.
- Each milestone updates `RECOVERY_PROGRESS.md` with what changed, commands run and results.

## 18. Decisions and open questions

Defaults proposed for approval:

1. Product name: **Vendor Risk Console**; tagline `Third-party security monitoring`.
2. Demo organisation: `Northwind`; demo user: Salvador Pearson (existing profile data), no auth.
3. Default theme: `system`; dark remains available.
4. Router: `react-router-dom`; no other runtime dependency.
5. Monitoring capacity: editable preference, default 30 slots; seed uses 24 of 30.
6. Seed size: 24 vendors, 40 assessments; reset available from settings.
7. Deployment target: undecided; build remains static-hostable.

These defaults do not change the product direction. They only remove ambiguity during
implementation. Approval of this plan authorises M0-M6 on the branch, not merge or deployment.

