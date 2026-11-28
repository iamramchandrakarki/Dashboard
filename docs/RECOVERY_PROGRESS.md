# Recovery Progress

**Project:** Dashboard / Vendor Risk Console
**Phase:** 2 — implementation (M0-M5 complete and locally verified)
**Status:** M5 implemented; checks pass. Branch is local only and has not been pushed, merged or deployed.
**Branch:** `feat/dashboard-recovery` (created from `main`, local only)
**Baseline commit:** `de6a523`
**Audit date:** 2026-11-28
**Documentation commits:** `5991444` (audit log), `07d2873` (recovery plan), `e00d4d1` (hash log)
**Engineering guardrails:** `6b5d89e` (M0)

## Phase 1 checklist

- [x] Inspect repository structure, tracked files and Git history.
- [x] Inspect `package.json`, lockfile, Vite, TypeScript, ESLint, Prettier and shadcn configuration.
- [x] Inspect all application components, constants, hooks, styles and UI primitives.
- [x] Run a clean dependency install.
- [x] Run the production build and record output.
- [x] Run ESLint and record failures.
- [x] Check for tests, CI, documentation and release history.
- [x] Run dependency audit and outdated-package checks.
- [x] Smoke-test the development server in a browser and capture console/network state.
- [x] Record findings, risks, milestones, acceptance criteria and files to change.
- [x] Create `docs/RECOVERY_PLAN.md` and this progress log.
- [ ] Obtain approval before beginning implementation.

## Environment

| Item | Value |
| --- | --- |
| OS | macOS (local development environment) |
| Node | v26.13.1 |
| npm | 11.20.0 |
| Lockfile | `package-lock.json`, lockfileVersion 3 |
| Installed tree | 289 packages after `npm ci` |
| Remote | `https://github.com/iamramchandrakarki/Dashboard.git` |
| Source files | 26 tracked files under `src/`, 3,392 lines |
| Tracked files total | 39 |

Node 26 is newer than the recommended CI baseline. The plan pins CI to Node 22 LTS and adds
version metadata so local and CI behaviour do not drift silently.

## Verification log

Commands were run from the repository root on the baseline commit. `dist/` is gitignored and was
not committed.

### 1. Clean install

Command: `npm ci --no-audit --no-fund`

Result: **PASS** (exit 0), `added 289 packages in 3s`.

Notable warnings: npm reported install scripts not covered by its allow-list for `core-js-pure`
(postinstall), `esbuild` (postinstall) and `fsevents` (install). The build still succeeded. These
packages are build/test tooling, not shipped application code.

### 2. Production build

Command: `npm run build` (`tsc -b && vite build`)

Result: **PASS** (exit 0).

```text
vite v7.3.1 building client environment for production...
✓ 2456 modules transformed.
dist/assets/favicon-DvX6ZSdF.svg    0.41 kB │ gzip:   0.20 kB
dist/index.html                     0.74 kB │ gzip:   0.41 kB
dist/assets/index-BFHpwPqu.css     52.06 kB │ gzip:   9.36 kB
dist/assets/index-CcPQ-OvX.js     781.38 kB │ gzip: 228.56 kB
(!) Some chunks are larger than 500 kB after minification.
✓ built in 1.90s
```

The build emits one chunk-size warning. The warning is not suppressed; bundle splitting and route
lazy-loading are part of the implementation plan.

### 3. Lint

Command: `npm run lint` (`eslint .`)

Result: **FAIL** (exit 1), 4 errors, 0 warnings.

```text
src/components/ThemeProvider.tsx
  69:14  error  Fast refresh only works when a file only exports components.
                react-refresh/only-export-components

src/components/ui/button.tsx
  62:18  error  Fast refresh only works when a file only exports components.
                react-refresh/only-export-components

src/components/ui/sidebar.tsx
  615:26 error  Cannot call impure function during render (`Math.random`).
                react-hooks/purity

src/components/ui/sidebar.tsx
  729:3  error  Fast refresh only works when a file only exports components.
                react-refresh/only-export-components

✖ 4 problems (4 errors, 0 warnings)
```

Three errors come from the common pattern of exporting a provider hook, sidebar hook or button variants beside a component.
One is a real render-purity issue in the generated sidebar skeleton. M0 fixes the purity issue and
scopes the fast-refresh exception narrowly to generated primitives; application code remains under
the strict rule.


### 4. Dependency audit

Command: `npm audit`

Result: **43 advisories** reported: 3 low, 9 moderate, 31 high, 0 critical.

`npm audit --omit=dev` still reports 12 advisories (2 moderate, 10 high) because Tailwind and the
Tailwind Vite plugin are declared as runtime dependencies and because Recharts pulls `lodash`.
Most of the full count is build and lint tooling (Babel, ESLint, Rollup, picomatch, source-map-js).
All entries in the current tree reported `fixAvailable: false`; that reflects the registry
snapshot at audit time, not a claim that no mitigation exists.

Command: `npm outdated --cache /tmp/npm-cache-dashboard-audit`

Result: 25 packages have newer releases, including React 19.3.1, Vite 7.3.8, Tailwind 4.3.5,
ESLint 9.39.5, Radix packages, and major versions of TypeScript, Vite, Recharts, ESLint and
Lucide. The plan refreshes compatible patch/minor versions in M0 and evaluates major upgrades
only with regression coverage. Recharts 3 and TypeScript 7 are not drive-by upgrades.

The first `npm outdated` attempt failed with `EPERM` because the user-level npm cache contained
root-owned files. Re-running with an isolated temporary cache produced the result above. This is a
local environment issue, not a repository defect.

### 5. Runtime smoke test

Command: `npm run dev -- --port 5173 --strictPort`

Result: **PASS for page load, with visible layout defects.** Vite 7.3.1 was ready in 215 ms.

- Browser loaded `http://localhost:5173/` with title `NoobHub`.
- Console contained only Vite connection debug messages; no runtime errors.
- All requested application modules and dependencies returned HTTP 200.
- The preview viewport was approximately 714 CSS px wide.
- The mobile sidebar sheet was **open on initial load** and covered the left portion of the
  dashboard. The chart card header was underneath it. This was not a click; it is the default
  behaviour caused by the mount effect in `AppSidebar`.
- The desktop layout was not visually captured at 1440 px in this environment. The desktop
  collapse defect is established from the controlled `open={false}` prop and the absence of any
  sidebar trigger/rail, not from a desktop screenshot.

## Repository audit

### Git and history

- 13 commits on `main`; clean working tree at audit start; no feature branches.
- HEAD `de6a523` (`Radial chart`), also tagged `Typescript`.
- History is a sequence of UI increments (sidebar, header, theme, page layout, shadcn, radial
  chart). There is no recovery, test, CI or documentation history.
- No release process, versioning, changelog or pull-request history.
- Remote is the expected GitHub repository. No secrets or large generated files are tracked.

### Application structure

- Entry: `src/main.tsx` → `src/App.tsx`; no router, no providers beyond theme/sidebar.
- One screen: a page header, a chart card and a monitoring card.
- 26 source files: 11 application/component files, 10 shadcn primitives, 5 support files.
- No feature folders, data layer, validation, storage, routes, tests or error boundary.

### Configuration and dependencies

- React 19.2.3, TypeScript 5.9.3, Vite 7.3.1, Tailwind 4.1.18, Recharts 2.15.4, Radix packages,
  lucide-react, react-avatar, cva, clsx and tailwind-merge are installed and resolve.
- `package.json` is still named `shadcn`, version `0.0.0`; only `dev`, `build`, `lint` and `preview`
  scripts exist. No `test`, `typecheck`, `format` or `audit` script.
- `vite.config.ts` configures React, Tailwind and the `@` alias correctly for the current directory.
- TypeScript is strict and has `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly` and
  `verbatimModuleSyntax`. This is a good foundation.
- **Portability defect:** all three tsconfigs use `../Dashboard/...` for build info, includes and
  `baseUrl`. The build passes only when the checkout directory is literally named `Dashboard`.
  A clone into `vendor-risk-console/` fails type checking. CI happens to check out into a folder
  named `Dashboard`, which hides the defect.
- ESLint uses flat config with recommended JS/TS, React Hooks 7 and React Refresh. It currently
  fails (see verification log).
- Prettier is installed and configured, but there is no format script or check; formatting is
  inconsistent between generated primitives (double quotes, no semicolons) and app code.
- `index.html` title is `NoobHub`, favicon path is the nonstandard `/public/favicon.svg` (it
  resolves in dev and is hashed in the build), and the Google Fonts request for Inter is never
  applied to `--font-sans`. The app renders the system font while paying the network cost.


### Components and features

**Working:** shadcn sidebar/sheet primitives render; theme drop-down switches light/dark/system
visually; the mobile menu button opens the sheet; chart containers render; cards and page layout
are responsive at a basic level; Radix dropdowns work with a mouse; tooltips render.

**Incomplete or broken:**

- `App.tsx` renders a single dashboard. There is no route table, directory, detail view, reports,
  settings or not-found page.
- `SidebarProvider open={false}` makes the desktop sidebar permanently icon-collapsed. `AppSidebar`
  has no `SidebarTrigger` or `SidebarRail`, so there is no way to expand it; the keyboard shortcut
  updates internal state that the controlled prop overrides. The cookie is written but never read.
- `AppSidebar` runs `toggleSidebar()` in a mount effect. Because `useIsMobile` flips from false to
  true after mount, the effect re-runs and opens the mobile sheet automatically on every load.
  There is no visible close button; the sheet relies on overlay click or Escape.
- All 12 sidebar/user-menu URLs are `#`. Header search, Customize, Export, both card menus, all six
  card menu items, both card footer buttons, mobile log-out, profile/account/documentation/sign-out
  menu items and Add Account have no handlers. The profile radio group has a fixed value and no
  change handler. The displayed keyboard shortcuts are decorative.
- `UserMenu` uses a default Radix trigger around a `<div>` avatar. That renders a `<button>` with a
  block element inside and no reliable accessible name; it is not the intended `asChild` pattern.
- `PageHeader` is hard-coded to `Welcome back, Ram!` while the profile is Salvador Pearson.
- `DashboardCard` accepts `text` and `footerText` but ignores them. Its menu trigger is an unnamed
  icon button. Its footer always renders an outline button, which encourages dead actions.
- `ThemeProvider` reads `localStorage` without validation or error handling, applies the class in
  `useEffect` after first paint (dark-theme flash), does not listen for system-theme changes, and
  checks `context === undefined` even though the context default is an object, so using the hook
  outside the provider silently returns no-ops instead of failing.
- `AppRadialChart` indexes `VENDOR_MONITORED[0]` without a guard. An empty array crashes the page.
  The radial chart has fixed geometry (`cy=104`, `innerRadius=90`, `outerRadius=140`) inside a
  small container and can clip.
- `AppBarChart` hard-codes the region series and `VENDOR_BREAKDOWN`; it uses a `ChartLegend` slot to
  render the word `Month` instead of a region legend, so the colours are unexplained. The chart
  card is titled only `Dashboard` and described as `Keep Track and Security ratings`.
- Chart data is a synthetic monthly count from 2025, not vendor risk, and does not update with any
  portfolio state.
- `Card` defaults to `bg-card`, but `DashboardCard` overrides it with `bg-background`. In dark mode
  the cards blend into the page background; the screenshot shows essentially border-only panels.
- There is no data model, no vendor list, no create/edit/delete, no search/filter/sort/pagination,
  no assessment history, no reports, no CSV export and no preferences.
- There is no 404, error boundary, toast/status region, form validation or empty state.

### Constants and data

- `src/constants/index.ts` is 620 lines. Lines 151-620 (about 470 lines) are a commented-out
  `VENDOR_MOVEMENTS` array with 50 vendor records, Google favicon URLs and inline `categories`
  strings. It references a missing `@/components/Columns` type import.
- Live chart constants (`VENDOR_BREAKDOWN`, `VENDOR_MONITORED`) are hard-coded and untyped beyond
  inference. `year` is unused.
- Navigation, user menu, profiles, card menu and chart data are mixed in one file.
- Profile avatars are fetched from `randomuser.me`; the commented vendor logos would be fetched
  from Google. Both create an avoidable network/privacy dependency and fail offline.
- No seed data is typed, validated or versioned.

### Theme, responsive and accessibility

- Light/dark variables exist and are coherent. `color-scheme` is not set, so native controls and
  scrollbars do not follow the theme.
- No pre-paint theme script: a stored dark preference paints light first.
- No `prefers-reduced-motion` handling anywhere; sidebar/sheet/chart transitions always run.
- Breakpoints: the mobile/desktop switch is 1024 px; the header is `lg:hidden`; the page header
  hides search/theme below `lg`. Between 768 and 1023 px the app uses the mobile header and sheet,
  which is coherent, but the sidebar state bugs dominate both ranges.
- Icon-only card menu and user menu triggers are unnamed or unreliable; sortable table semantics
  do not exist yet because there is no table.
- Card menus use icon buttons without labels. The chart has no text summary for assistive tech.
- Focus rings exist via shadcn styles, but there is no skip link, no `main` id and no route focus
  management.
- Mobile sheet has no visible close control. Overlay click is the only pointer exit.

### Tests, CI and documentation

- No test files, test runner, coverage configuration or fixtures.
- No `.github/` directory, workflow, branch protection evidence or CI badge.
- No README, CONTRIBUTING, SECURITY, CHANGELOG, LICENSE or product documentation.
- No deployment configuration or documented hosting target.
- No `.nvmrc` or `engines` field.


## Findings register

Severity: **Critical** blocks any credible use; **High** is required for the target product;
**Medium** affects quality, accessibility or security; **Low** is polish or maintainability.

| ID | Severity | Finding | Evidence | Target |
| --- | --- | --- | --- | --- |
| A1 | Critical | Desktop sidebar is permanently icon-collapsed and cannot be expanded. | `SidebarProvider open={false}`; no trigger/rail; controlled prop overrides toggles. | M1 |
| A2 | High | Mobile sidebar auto-opens on every load and lacks a visible close control. | `AppSidebar` mount effect + `useIsMobile` transition; runtime smoke. | M1 |
| A3 | High | No routing and no working navigation; all sidebar/user-menu links are `#`. | `App.tsx`, `constants/index.ts`; 12 dead hrefs. | M1 |
| A4 | High | No vendor domain: no directory, CRUD, detail, assessments, reports, CSV or preferences. | Only one dashboard screen; constants are chart arrays. | M1-M5 |
| A5 | High | TypeScript config is coupled to a directory literally named `Dashboard`. | `../Dashboard` in three tsconfigs; CI checkout masks it. | M0 |
| A6 | High | Lint fails with four errors and there is no CI to catch regressions. | `npm run lint` output. | M0 |
| A7 | High | No automated tests, CI, README or recovery documentation. | Repository inventory. | M0/M6 |
| A8 | Medium | Theme flashes on load, accepts invalid storage values and ignores system changes. | `ThemeProvider` effect/storage code; no pre-paint script. | M1 |
| A9 | Medium | Branding and identity are inconsistent (`NoobHub`, `Ram`, Salvador Pearson, unused Inter). | `index.html`, `Logo`, `PageHeader`, constants, `index.css`. | M1 |
| A10 | Medium | User menu trigger is invalid/unlabelled and menus contain fake accounts and shortcuts. | `UserMenu.tsx`; `constants/index.ts`. | M1 |
| A11 | Medium | More than 20 visible controls are inert; some are destructive-looking. | Verified handlers on header, cards, user menu, sign-out. | M1-M2 |
| A12 | Medium | Charts hard-code data, lack a region legend, crash on empty data and have no text summary. | `AppBarChart`, `AppRadialChart`, constants. | M2 |
| A13 | Medium | 43 dependency advisories (31 high) and 25 outdated packages; no remediation process. | `npm audit`, `npm outdated`. | M0/M6 |
| A14 | Medium | Initial bundle is 781 kB (228.56 kB gzip); Recharts is eagerly loaded. | Build output; chunk warning. | M2/M6 |
| A15 | Medium | Cards have no footer action contract and use `bg-background`, reducing dark-mode hierarchy. | `DashboardCard`, `Card`, runtime screenshot. | M2 |
| A16 | Medium | No empty, error, 404 or loading states; a bad storage payload or empty chart array can break the page. | No boundary/404; `VENDOR_MONITORED[0]`. | M1/M6 |
| A17 | Low | Dead commented vendor block (~470 lines, 50 records) and a broken type import remain. | `constants/index.ts:24,151-620`. | M1 |
| A18 | Low | `DashboardCard` accepts unused `text`/`footerText`; menu trigger has no accessible name. | Component source. | M2 |
| A19 | Low | No `color-scheme`, reduced-motion handling, skip link or route focus management. | `index.css`, layout. | M6 |
| A20 | Low | Remote avatars and Google Fonts create network/privacy dependencies; fonts are not applied. | `index.html`, constants. | M1 |
| A21 | Low | No Node version pin or engines; local Node 26 differs from likely CI runtime. | `package.json`; no `.nvmrc`. | M0 |
| A22 | Low | Git tag `Typescript` points at HEAD; no versioning/release process. | `git tag -n`. | M6 |
| A23 | Info | Favicon path is nonstandard but resolves in dev and is hashed in the build. | `index.html`; curl 200; dist output. | M1 |

## What is already useful

- The React/Vite/TypeScript/Tailwind foundation is sound and builds quickly.
- The neutral zinc palette, radius tokens and blue primary are a credible enterprise base.
- shadcn sidebar, sheet, dropdown, tooltip, card, button, skeleton and chart wrappers are reusable.
- `ChartContainer` already handles responsive sizing and theme-aware CSS variables.
- The strict TypeScript settings are a good baseline.
- The logo grid mark can be retained with a new wordmark.
- The existing page rhythm (content padding, card header/footer borders) can be refined rather
  than discarded.

## Audit limitations

- The desktop (1440 px) screenshot was not captured because the available preview viewport was
  approximately 714 px. Desktop sidebar behaviour is proven from source, not visual capture.
- CI has not run because no workflow exists and the branch has not been pushed.
- Dependency advisory counts are a point-in-time registry snapshot and will change.
- No load, memory or cross-browser profiling was performed beyond the production bundle size.
- No real vendor data was supplied, so the proposed seed model is based on the commented records
  and the target feature set, not on an approved production schema.
- The `npm outdated` check required an isolated cache because of a local npm cache permission
  problem; the repository's own install was unaffected.

## Files inspected

Configuration: `package.json`, `package-lock.json`, `vite.config.ts`, `eslint.config.js`,
`tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `components.json`, `index.html`,
`.gitignore`, `.prettierrc`, `.prettierignore`.

Application: `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/assets/Logo.tsx`,
`src/components/AppSidebar.tsx`, `AppBarChart.tsx`, `AppRadialChart.tsx`, `DashboardCard.tsx`,
`Header.tsx`, `Page.tsx`, `ThemeProvider.tsx`, `ThemeToggle.tsx`, `UserMenu.tsx`,
`src/constants/index.ts`, `src/hooks/use-mobile.ts`, `src/lib/utils.ts`.

Primitives: `src/components/ui/button.tsx`, `card.tsx`, `chart.tsx`, `dropdown-menu.tsx`, `input.tsx`,
`separator.tsx`, `sheet.tsx`, `sidebar.tsx`, `skeleton.tsx`, `tooltip.tsx`.

Repository metadata: Git log, branches, tags, remotes, tracked file inventory and working tree.

## Phase 1 outputs

1. `docs/RECOVERY_PLAN.md` — scope, architecture, data/risk model, milestones, acceptance criteria,
   risks, files to change and approval workflow.
2. `docs/RECOVERY_PROGRESS.md` — this audit log, environment, command evidence and findings.
3. Branch `feat/dashboard-recovery` with the two docs committed separately from `main`.

No dependency, source, configuration or test file has been changed in Phase 1.

## Approval gate

Implementation was approved with conditions: proceed through M0 and M1 sequentially,
keep the work frontend-only, and return the M1 evidence before M2. Approval confirmed:

- The product direction and working name (`Vendor Risk Console`).
- Frontend-only scope with local persistence and no auth/backend.
- The proposed data and risk model, including the simulated-rating disclosure.
- The single new runtime dependency (`react-router-dom`) and the test-only tooling.
- Milestone order M0-M6 and the acceptance criteria.
- The defaults in section 18 of the plan (demo organisation, seed size, capacity, theme).

Explicit approval is required before merge, deployment, release publication or pushing the branch.

---

## Implementation log

### M0 — engineering guardrails

Commit: `6b5d89e` (`chore: establish engineering guardrails`).

- Node 22 is pinned through `.nvmrc` and `engines`; GitHub Actions runs install, lint,
  type-check, unit tests, build, dependency audit and Playwright.
- Portable TypeScript paths, Vitest/Testing Library setup, Playwright Chromium config and
  Prettier scripts are in place.
- `npm audit` remediation and the `typescript-eslint` update reduced the baseline
  43 advisories to 0 without `--force`.
- The production build and all checks passed at the M0 boundary.

### M1 — application shell and foundation pages

M1 commits (in order):

| Commit | Scope |
| --- | --- |
| `bbd326d` | Local vendor risk domain model, storage, selectors and reducers |
| `417ad9b` | Router, responsive shell, navigation, theme, error boundary and brand |
| `a9e82bd` | Security overview page |
| `76e0bdb` | Ranked vendor portfolio page |
| `4ef8e19` | Assessment, reporting, settings and not-found pages |
| `19709fa` | Unit, integration and responsive browser tests |

#### Verification (2026-11-28)

Commands were run from the repository root with the pinned Node 22 toolchain. `dist/` remains
gitignored and was not committed.

| Command | Result |
| --- | --- |
| `npm run typecheck` | **PASS** (exit 0) |
| `npm run lint` | **PASS** (exit 0), 0 errors and 0 warnings |
| `npm test` | **PASS**, 8 files and 30 tests |
| `npm run build` | **PASS**, 1,842 modules transformed, no chunk-size warning |
| `npm run test:e2e` | **PASS**, 12 Chromium tests: routes, refresh, theme persistence, reset flow, sidebar collapse, mobile sheet and 375/768/1024/1440 layout checks |
| `npm audit` | **PASS**, 0 vulnerabilities (0 low, 0 moderate, 0 high, 0 critical) |
| `npm run preview` + `GET /vendors` | **PASS**, `200 text/html` through the SPA fallback |

Final build output:

```text
dist/index.html                     1.37 kB │ gzip:   0.63 kB
dist/assets/index-C6eWY7xJ.css     69.78 kB │ gzip:  12.36 kB
dist/assets/index-BTRWV1tO.js     404.15 kB │ gzip: 128.67 kB
lazy route chunks                    0.64–6.39 kB
✓ built in 1.41s
```

The entry chunk is down from the 781.38 kB / 228.56 kB gzip baseline. Route-level lazy
loading moved the pages into small chunks and Recharts is no longer imported by the initial
shell. CSS grew from 52.06 kB to 69.78 kB because the rebuilt shell adds the responsive
navigation, notices and page layouts. `public/_redirects` is copied to `dist/_redirects`.

#### Product and accessibility checks

- Overview, vendors, assessments, reports, settings and the not-found page render from the
  deterministic seed; there are no dead controls or placeholder links.
- The sidebar is expanded by default, collapses to an icon rail with a header trigger, and
  becomes a dismissible sheet below 768 px. Navigation and profile-menu links close the
  mobile sheet.
- Theme selection supports light, dark and system, persists in `vrc:theme`, and applies
  before paint.
- The skip link, main landmark focus on client-side navigation, visible focus rings,
  labelled icon controls, `aria-current`, text equivalents for risk bars and reduced-motion
  handling are present.
- The demo-data notice is visible on every workspace page; the reset flow requires inline
  confirmation and reports storage failures.

#### Screenshots

- `docs/screenshots/overview-desktop.png`
- `docs/screenshots/overview-desktop-collapsed.png`
- `docs/screenshots/vendors-desktop.png`
- `docs/screenshots/reports-desktop.png`
- `docs/screenshots/settings-desktop.png`
- `docs/screenshots/overview-mobile.png` (375 px)
- `docs/screenshots/overview-mobile-nav.png` (375 px)
- `docs/screenshots/vendors-mobile.png` (375 px)

#### M1 limitations carried forward

- Vendor detail (`/vendors/:id`), create/edit/delete, assessment workflows and CSV export
  remain M2+ work. `/vendors/:id` currently resolves to the not-found page.
- Assessments and reports show a recent slice, not the full filterable/paginated registers.
- Recharts and the legacy chart components are retained for the analytics milestone but are
  not rendered by M1 pages.
- The workspace is single-user and frontend-only; there is no authentication, backend audit
  trail or server-side persistence.


### M2 — overview dashboard

M2 commits (in order):

| Commit | Scope |
| --- | --- |
| `db53ee3` | Regional, capacity and overdue-assessment selectors with unit tests |
| `68ff310` | Five-metric KPI band, regional stacked risk chart, capacity radial and reduced-motion hook |
| `b0f6a71` | Overview browser coverage, dark/empty/breakpoint captures and responsive metric layout |
| `ce4f63d` | Actionable assessment queue correction and follow-up browser assertion |

#### Verification (2026-11-28)

Commands were run from the repository root with the pinned Node 22 toolchain. `dist/` remains
gitignored and was not committed.

| Command | Result |
| --- | --- |
| `npm run typecheck` | **PASS** (exit 0) |
| `npm run lint` | **PASS** (exit 0), 0 errors and 0 warnings |
| `npm test` | **PASS**, 9 files and 36 tests after the queue correction |
| `npm run build` | **PASS**, 1,845 modules transformed, no chunk-size warning |
| `npm run test:e2e -- --grep-invert "debug mobile layout"` | **PASS**, 19 tracked Chromium tests |
| `npm audit` | **PASS**, 0 vulnerabilities (0 low, 0 moderate, 0 high, 0 critical) |
| `npm run preview` + `GET /vendors` | **PASS**, `200 text/html` through the SPA fallback |

Final build output:

```text
dist/index.html                     1.37 kB │ gzip:   0.63 kB
dist/assets/index-DEl-7IaX.css     71.05 kB │ gzip:  12.56 kB
dist/assets/OverviewPage-DujMhQVG.js 9.71 kB │ gzip:  3.20 kB
dist/assets/index-CTaUbPli.js     404.16 kB │ gzip: 128.68 kB
lazy route chunks                    0.64–6.39 kB
✓ built in 1.38s
```

The entry chunk is effectively unchanged from M1 at 404.16 kB / 128.68 kB gzip. The overview
route is a 9.71 kB chunk because the regional and capacity charts use semantic CSS/SVG rather
than importing a charting library. Recharts remains declared for the later analytics milestone
and is tree-shaken from the current build.

#### Product and accessibility checks

- The overview derives five metrics from application state: monitored vendors, high/critical
  count, average simulated rating, overdue scheduled assessments and monitoring capacity.
  Capacity is clamped for the radial and flags portfolios that exceed the configured slots.
- Regional stacked risk includes all four regions, tier totals and elevated counts. Each bar
  width is relative to the largest region, with no fixed array indexing.
- The capacity radial reports used, available and total slots. A full ring shows over-capacity
  at 100% with an explicit warning rather than a value above the limit.
- Charts include text summaries in visually hidden captions and labelled figures; the regional
  rows and tier legend expose every count without relying on colour alone.
- Light and dark themes were captured at 1440 px. Layout checks pass at 375, 768, 1024 and
  1440 px; the five-metric band avoids empty grid cells at every breakpoint.
- `prefers-reduced-motion` removes chart width transitions. The browser test emulates reduced
  motion and checks the rendered class.
- An empty stored portfolio shows a restore instruction, zeroed metrics, a regional empty state
  and a 0% capacity ring instead of stale seed values.

#### Screenshots

- `docs/screenshots/overview-desktop.png` (1440 px, light)
- `docs/screenshots/overview-dark.png` (1440 px, dark)
- `docs/screenshots/overview-768.png` (768 px)
- `docs/screenshots/overview-1024.png` (1024 px)
- `docs/screenshots/overview-mobile.png` (375 px)
- `docs/screenshots/overview-empty.png` (empty portfolio)
- `docs/screenshots/overview-desktop-collapsed.png` (icon rail)
- `docs/screenshots/overview-mobile-nav.png` (mobile navigation sheet)

#### M2 limitations carried forward

- Vendor detail links wait for `/vendors/:id`, which is implemented in M4. The overview links
  to the vendor and assessment registers rather than exposing dead routes.
- The assessment card now prioritises overdue scheduled reviews, then follow-ups. The full
  assessment register and its filters remain M4 work.
- Metric updates after vendor create, edit and delete are covered by the M3 browser tests.

The next section records M3, the vendor directory and local CRUD.

### M3 — vendor directory and CRUD

M3 commits (in order):

| Commit | Scope |
| --- | --- |
| `6222382` | URL-backed search, filters, sorting, pagination, responsive directory and vendor dialogs |
| `d5ac51f` | Keyboard dialog coverage and vendor-specific mobile action labels |
| `c6e1f01` | Multi-word search input preservation and history restoration coverage |

#### Verification (2026-11-28)

Commands were run from the repository root with the pinned Node 22 toolchain. `dist/` remains
gitignored and was not committed.

| Command | Result |
| --- | --- |
| `npm run typecheck` | **PASS** (exit 0) |
| `npm run lint` | **PASS** (exit 0), 0 errors and 0 warnings |
| `npm test` | **PASS**, 13 files and 56 tests |
| `npm run build` | **PASS**, 1,853 modules transformed, no chunk-size warning |
| `npm run test:e2e -- --grep-invert "debug mobile layout"` | **PASS**, 25 tracked Chromium tests |
| `npm audit` | **PASS**, 0 vulnerabilities (0 low, 0 moderate, 0 high, 0 critical) |

Production build output:

```text
dist/index.html                            1.37 kB │ gzip:   0.63 kB
dist/assets/index-mnBZIsUg.css            75.81 kB │ gzip:  13.19 kB
dist/assets/VendorsPage-BEJVgR-Y.js       28.63 kB │ gzip:   8.22 kB
dist/assets/index-CHG7tmo0.js            405.37 kB │ gzip: 129.19 kB
other lazy route chunks                   0.64–9.91 kB
✓ built in 1.31s
```

The directory route is a 28.63 kB / 8.22 kB gzip chunk. The entry chunk grew by 1.21 kB
from M2 because the dialog, form and directory primitives are shared, while the route chunk
keeps vendor-management code out of the initial shell. CSS grew by 4.76 kB for the dialog,
form controls, responsive directory and mobile cards.

#### Product and accessibility checks

- Search covers vendor name, website, category, region, contact name and contact email.
  It is case-insensitive, trims whitespace and caps input at 100 characters.
- Risk, region, status and criticality filters combine with search. Sorting covers name,
  region, criticality, rating, risk and status; every sort has a deterministic default
  direction and the table exposes `aria-sort`.
- Search, filters, sort, direction, page and page size are encoded in the URL (`q`, `risk`,
  `region`, `status`, `criticality`, `sort`, `dir`, `page`, `size`). Invalid values fall back
  to safe defaults, default values are omitted, and reloading or moving through browser
  history restores the directory state.
- Search changes replace the current history entry so every keystroke does not create a new
  page; filter, sort, page-size and pagination changes push history entries.
- The table has a desktop presentation and a stacked card presentation below the `md`
  breakpoint. Cards keep region, criticality, rating, risk and status visible and expose
  vendor-specific edit/delete names.
- Create and edit use one validated dialog. Names are trimmed, whitespace-collapsed and
  limited to 2–80 characters; duplicate names are rejected case-insensitively, excluding the
  vendor being edited. Website URLs must be valid HTTP(S) URLs without embedded credentials.
  Category, region, criticality, data access and status are validated against the domain
  constants; rating is a whole number from 0 to 100; contact email and note length are bounded.
- Editing preserves `createdAt` and updates `updatedAt`. Deleting asks for confirmation,
  names the vendor, reports the linked-assessment count and removes those assessments.
- Dialogs use Radix focus management, labelled fields, inline field errors, a form-level
  alert, an auto-focused first field and keyboard dismissal. The delete dialog focuses the
  non-destructive Cancel action by default.
- Success feedback uses a dismissible status region. Empty, no-results and filter-clear
  states are explicit; the filter summary reports the total and active-filter count.
- Local-storage write failures are caught by the provider, surfaced as a warning and do not
  discard in-memory changes. The failure path is covered by a provider test.

#### Screenshots

- `docs/screenshots/vendors-desktop.png` (1440 px, search/filter/sort/pagination)
- `docs/screenshots/vendors-mobile.png` (375 px, stacked cards)

#### M3 limitations carried forward

- Vendor detail, assessment history and add-assessment flows start in M4; the directory
  deliberately has no detail links yet.
- Search is client-side over the locally stored portfolio. There is no server-side search,
  authentication or shared audit trail.
- The rejected untracked diagnostics (`e2e/debug.spec.ts`, `scripts/` and
  `docs/screenshots/vendors-mobile-viewport.png`) remain outside version control.

The next milestone is M4: vendor detail, assessment history and assessment creation.
No push, merge, deployment or release publication has been performed.

### M4 — vendor detail and assessment workflow

M4 commit:

| Commit | Scope |
| --- | --- |
| `bd558de` | Vendor detail route, assessment workspace, deterministic rating synchronisation, validation, responsive history and browser coverage |

#### Verification (2026-11-28)

Commands were run from the repository root with the pinned Node 22 toolchain. `dist/` remains
gitignored and was not committed.

| Command | Result |
| --- | --- |
| `npm run typecheck` | **PASS** (exit 0) |
| `npm run lint` | **PASS** (exit 0), 0 errors and 0 warnings |
| `npm test` | **PASS**, 18 files and 81 tests |
| `npm run build` | **PASS**, 1,859 modules transformed, no chunk-size warning |
| `npm run test:e2e -- --grep-invert "debug mobile layout"` | **PASS**, 29 tracked Chromium tests |
| `npm audit` | **PASS**, 0 vulnerabilities (0 low, 0 moderate, 0 high, 0 critical) |

Production build output:

```text
dist/index.html                            1.37 kB │ gzip:   0.63 kB
dist/assets/index-C37fSMdo.css            76.97 kB │ gzip:  13.35 kB
dist/assets/VendorDetailPage-BF3yrAmv.js  13.90 kB │ gzip:   3.73 kB
dist/assets/AssessmentsPage-1dfkqG4q.js   13.56 kB │ gzip:   4.36 kB
dist/assets/VendorsPage-URCwEHcS.js       16.70 kB │ gzip:   5.13 kB
dist/assets/index-CiE9Tp5U.js            407.64 kB │ gzip: 129.89 kB
other lazy route chunks                    0.69–9.91 kB
✓ built in 1.42s
```

The vendor detail and assessment workspace remain lazy route chunks. The entry chunk grew by
2.27 kB (0.70 kB gzip) from M3 for the store-aware header and routing, while the vendor
directory chunk fell from 28.63 kB to 16.70 kB because detail and assessment dialogs now
load on demand. CSS grew by 1.16 kB (0.16 kB gzip) for the detail layout, mobile history
cards and filter controls.

#### Product and accessibility checks

- Desktop and mobile vendor names link to `/vendors/:id`. The detail route resolves on direct
  load and refresh, restores the filtered directory on Back, and supports browser
  back/forward history. Unknown or deleted ids render one explicit `Vendor not found` state
  with a single return link.
- The detail page shows identity, website, category, region, criticality, data access, status,
  contact, simulated rating, calculated risk and classification, latest effective review,
  full assessment history, score basis, scheduled follow-ups and created/updated dates.
- Edit vendor and Record assessment actions reuse the validated dialogs. A vendor with
  assessments has its rating field disabled and explains that the latest completed or
  follow-up review sets the rating. The assessment dialog validates vendor, real ISO date,
  assessor length, whole-number rating, findings length and future-date rules.
- The latest non-scheduled assessment is ordered by `assessedAt`, then `createdAt`, then id.
  Creating, editing or deleting the latest review synchronises the vendor rating; deleting it
  falls back to the next effective review, or retains the manual baseline when none remains.
  Scheduled reviews never set the current rating. Seed reviews are aligned to the existing
  vendor ratings so overview metrics and captures remain stable.
- `/assessments` is a full workspace with create, edit and delete, vendor/status filters,
  case-insensitive search, deterministic sorting, pagination and responsive cards. Query
  state is URL-backed (`q`, `status`, `vendor`, `sort`, `dir`, `page`, `size`), search uses
  history replacement and filters use push entries. Invalid values fall back safely.
- Existing vendor ratings, overview metrics, assessment queue and directory rows update
  from the same reducer state. Assessment history and the latest-review panel stay consistent
  after every mutation.
- Mobile assessment history uses cards rather than a clipped table. Desktop detail tables fit
  the content column, and both the detail and assessment routes report zero horizontal
  overflow at 375 px and 390 px.
- Dialogs keep Radix focus management, labelled controls, inline errors and keyboard
  dismissal. Success feedback is a dismissible status region naming the vendor and action.

#### Screenshots

- `docs/screenshots/vendor-detail-desktop.png` (1440 px, profile, history and risk posture)
- `docs/screenshots/vendor-detail-mobile.png` (375 px, stacked history cards)
- `docs/screenshots/assessments-desktop.png` (1440 px, filters, sorting and pagination)
- `docs/screenshots/assessments-mobile.png` (375 px, responsive workspace cards)

#### M4 limitations carried forward

- Reports and settings filters/exports remain M5 work. The current reports and settings
  routes still show the foundation demo content.
- Saved default filters are normalised in storage but are not yet applied across every
  directory surface or editable from Settings.
- Search, ratings and assessment history are local-only. There is no backend, authentication,
  shared audit trail or real security rating.
- The rejected untracked diagnostics (`e2e/debug.spec.ts`, `scripts/capture-m1.mjs` and
  `docs/screenshots/vendors-mobile-viewport.png`) remain outside version control.


### M5 — reports, exports and preferences

M5 commits (in order):

| Commit | Scope |
| --- | --- |
| `f437172` | Filtered reports, current-state metrics and formula-safe vendor/assessment CSV exports |
| `8821992` | Persisted theme, density, page size, capacity and saved directory defaults with reset and storage feedback |
| `4fe2157` | Consistent shell spacing on vendor detail and assessment routes, with refreshed captures |
| `c5386f4` | Reports, settings, export, persistence and mobile browser coverage |

#### Verification (2026-11-28)

Commands were run from the repository root with the pinned Node 22 toolchain. `dist/` remains
gitignored and was not committed.

| Command | Result |
| --- | --- |
| `npm run typecheck` | **PASS** (exit 0) |
| `npm run lint` | **PASS** (exit 0), 0 errors and 0 warnings |
| `npm test` | **PASS**, 21 files and 96 tests |
| `npm run build` | **PASS**, 1,862 modules transformed, no chunk-size warning |
| `npm run test:e2e -- --grep-invert "debug mobile layout"` | **PASS**, 33 tracked Chromium tests |
| `npm audit` | **PASS**, 0 vulnerabilities (0 low, 0 moderate, 0 high, 0 critical) |
| Production preview | **PASS**, direct `/reports`, `/settings`, `/assessments` and `/vendors/ven-001` returned `200 text/html`; browser persistence checks passed with no console errors |

Production build output:

```text
dist/index.html                             1.37 kB │ gzip:   0.63 kB
dist/assets/index-DO6_B52J.css             78.26 kB │ gzip:  13.58 kB
dist/assets/ReportsPage-B-q1nYx9.js        15.38 kB │ gzip:   4.73 kB
dist/assets/SettingsPage-wUcFT_PY.js       12.46 kB │ gzip:   3.68 kB
dist/assets/VendorDetailPage-DKidzK4T.js   13.93 kB │ gzip:   3.74 kB
dist/assets/AssessmentsPage-t1bHMSz6.js    13.58 kB │ gzip:   4.36 kB
dist/assets/VendorsPage-CfpQvhVI.js        16.92 kB │ gzip:   5.21 kB
dist/assets/index-D20BNhiv.js             407.85 kB │ gzip: 129.94 kB
other lazy route chunks                      0.17–9.91 kB
✓ built in 1.38s
```

The entry chunk grew by 0.21 kB (0.05 kB gzip) from M4 for the settings-aware shell.
CSS grew by 1.29 kB (0.23 kB gzip) for compact table density, the settings controls and the
mobile regional exposure cards. Reports and settings remain lazy route chunks, so their
filtering, export and preference code stays out of the initial shell.

#### Product and accessibility checks

- Reports derive every metric from current reducer state: vendors in scope, high/critical
  count, assessment records, open follow-ups and average simulated rating. Region,
  criticality, risk tier, assessment outcome and inclusive period filters combine; invalid
  or reversed dates show an inline alert and disable both exports.
- Risk distribution, regional exposure, recent calendar-month activity, status counts and
  critical vendors all update with the filtered scope. Regional exposure uses a table at
  desktop widths and compact labelled cards below `sm`, avoiding a clipped table at 375 px.
- Vendor exports contain only matching vendor records; assessment exports contain only
  assessments linked to the filtered vendors and matching outcome/period. Filenames include
  the current ISO date, exports include a UTF-8 BOM and CRLF line endings, and feedback names
  the exported row count.
- CSV serialisation neutralises formula prefixes (`=`, `+`, `-`, `@`) after leading spaces,
  tabs or carriage returns. Tests cover quotes, commas, Unicode, multiline text, tabs,
  carriage returns, empty cells and formula-like values.
- Settings persist theme, table density, page size, monitoring capacity and default vendor
  region/criticality plus assessment outcome under the versioned preferences key. Changes
  survive reloads and apply to the vendor and assessment directories.
- Explicit `region=all` and `criticality=all` URL values override saved defaults; clearing
  directory filters returns to the saved defaults and leaves zero active filters. The
  directory omits default values from the URL and writes explicit `all` only when needed.
- Compact density is applied through `data-density` on the document root and reduces table
  cell padding; comfortable density removes the override. The existing reduced-motion block
  continues to disable transitions when the system preference is set.
- Reset requires inline confirmation, restores the deterministic seed, resets preferences
  and returns the theme to `system`. The success status names both data and preferences.
- Preference, data and theme write failures surface an alert on Settings instead of failing
  silently, while in-memory changes remain usable for the session. There are no fake account,
  billing or authentication surfaces.

#### Production preview checks

- Direct frozen-build requests returned `200 text/html` for `/reports`, `/settings`,
  `/assessments` and `/vendors/ven-001` through the SPA fallback.
- With dark theme, compact density, Europe default region, 25-row pages and capacity 40
  saved through the UI, a reload retained every value and the `data-density` attribute.
- `/vendors` applied Europe and returned 8 rows; `/assessments` used the 25-row preference and
  rendered 25 rows; `/vendors/ven-001` survived a direct reload with its `68 / 100` rating.
  The browser reported no page or console errors.

#### Screenshots

- `docs/screenshots/reports-desktop.png` (1440 px, filters, metrics, regional and critical views)
- `docs/screenshots/reports-mobile.png` (375 px, stacked filters, metrics and regional cards)
- `docs/screenshots/settings-desktop.png` (1440 px, appearance, preferences and data controls)
- `docs/screenshots/settings-mobile.png` (375 px, stacked settings sections)
- Refreshed `vendor-detail-*` and `assessments-*` captures use the corrected single shell spacing.

#### M5 limitations carried forward

- At M5, report filters were session state rather than URL state; reloading `/reports`
  returned to the full portfolio. M6 moved report filters to the URL. Vendor and assessment
  directory filters were already URL-backed.
- CSV files are generated locally from the current browser state. There is no scheduled
  report, export history, server-side audit trail or shared dataset.
- Preferences are per browser profile. There is no account, cross-device sync, backend or
  telemetry.
- The rejected untracked diagnostics (`e2e/debug.spec.ts`, `scripts/capture-m1.mjs` and
  `docs/screenshots/vendors-mobile-viewport.png`) remain outside version control.

M6 — release hardening and final verification follows below. No push, merge, deployment or
release publication has been performed.


### M6 — release hardening and final verification

M6 is limited to release hardening: dependency cleanup, workflow verification, data and URL
integrity, accessibility automation, cross-browser and responsive checks, performance
measurement, documentation and final gates. No product redesign, push, merge, deployment,
tag, package publication or release was performed.

#### Repository and dependency hygiene

- Removed the unused `recharts` dependency and its transitive packages. The existing
  overview charts use local SVG/CSS components and were not changed.
- Removed the unused shadcn chart and skeleton primitives, the unused sidebar skeleton
  component and dead constants. No replacement component library was introduced.
- Added `@axe-core/playwright` as the only new direct development dependency for automated
  WCAG checks.
- Added focused browser test selection and excluded the untracked debug capture spec from
  the tracked suite. The rejected diagnostics (`e2e/debug.spec.ts`,
  `scripts/capture-m1.mjs`, `docs/screenshots/vendors-mobile-viewport.png`) remain
  untracked and unchanged.
- Pinned `.nvmrc` and package engines to Node 22.23.5 LTS (`>=22.23.5 <23`) and npm
  10.9.9 or newer. A fresh `npm ci` installed 322 packages from the committed lockfile.
- CI now installs Chromium, Firefox and WebKit, keeps a 30-minute timeout and runs the
  same type, unit, build, audit and browser gates. `npm audit` reports zero
  vulnerabilities across all severities.

#### Reports and URL state

Report filters were moved from session state to URL query parameters. Region, criticality,
risk tier, assessment outcome and the optional period are written only when active. The
implementation:

- restores valid filters after reload and direct navigation;
- supports browser back and forward;
- replaces invalid enum values and impossible calendar dates with their safe defaults;
- preserves reversed but individually valid dates so the period validation message is shown
  and both CSV exports stay disabled; and
- keeps unrelated report state out of the URL when a filter is cleared; and
- composes consecutive updates made in the same browser task through a shared URL-state
  hook, so selecting a filter and typing immediately cannot overwrite one another. A
  regression test covers this ordering, and a Firefox stress run passed 8/8 repetitions.

The export filenames now use the local calendar date rather than a UTC slice.

#### Data integrity and security

Validation was centralised and strengthened:

- Email validation is shared by the form and persisted-data reader. It rejects control
  characters, query/fragment delimiters, overlong values and malformed domains.
- Persisted vendor and assessment IDs must match a safe identifier pattern. Invalid IDs,
  duplicate IDs, orphaned assessments, invalid dates, non-integer or out-of-range ratings,
  unsafe URLs, malformed emails and empty contact names are omitted with a visible warning.
- Vendor and assessment deletions keep referential integrity; deleting a vendor removes its
  linked assessments.
- CSV output neutralises formula prefixes after leading whitespace, tabs, carriage returns
  and BOM characters, and preserves BOM/CRLF, Unicode, quotes, commas and multiline cells.
- CSV downloads attach the generated download anchor to the document before clicking and
  defer blob-URL revocation until after the click. This fixed a real Firefox-only download
  failure; a focused regression test verifies the anchor, download event and cleanup order.
- External links accept only HTTP(S), reject embedded credentials and use
  `noopener noreferrer`. User content is rendered as text; the application contains no
  `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function` or `document.write`.

The client-side storage boundary remains explicit: a user who can edit `localStorage` can
change their own workspace, and the application provides no server-side confidentiality,
integrity or audit trail.

#### Accessibility

Axe automation covers seven principal routes in both light and dark themes with WCAG 2.0,
2.1 and 2.2 A/AA tags. Fourteen route/theme checks pass.

Real defects found and fixed during M6:

- risk-score text failed contrast because of an opacity modifier; the modifier was removed;
- the sidebar brand and user menu accessible names did not contain their visible text; names
  and text spacing were aligned;
- the layout produced a nested `<main>` landmark because the sidebar inset wrapper was also a
  `main`; it now renders a neutral container and the single content `main` remains the skip
  target; and
- development Strict Mode could steal focus on the initial route; route focus now moves only
  after an actual pathname change.

Tracked browser checks also cover the skip link, single `main` landmark, one `h1` per route,
validation alerts and `aria-invalid`, table captions, chart names, keyboard dialog focus,
dialog names and reduced-motion chart transitions.

#### Browser, responsive and visual verification

All three tracked engines pass 50 of 50 tests. The suites cover the seven route/theme axe
checks, all M1–M5 workflows, report URL history and validation, skip navigation, text
alternatives, responsive widths and console/page-error checks. Browser results:

| Engine | Result |
| --- | --- |
| Chromium | **PASS**, 50/50 tracked tests |
| Firefox | **PASS**, 50/50 tracked tests |
| WebKit | **PASS**, 50/50 tracked tests |

The combined `npm run test:e2e` run passes **150/150** tests. WebKit follows the macOS default
where Tab skips links, so the skip-link test uses Option+Tab for that engine while Chromium
and Firefox use Tab; the skip target and focus move remain identical. Firefox launches with
`MOZ_DISABLE_CONTENT_SANDBOX=1` in this macOS harness because the wrapper blocks Firefox's own
content-sandbox setup; this is an environment workaround, not an application change.

All principal routes were checked at 375, 768, 1024 and 1440 pixels for horizontal overflow,
console errors, page errors and heading visibility. The existing 375 px mobile card and
navigation checks remain green. Screenshots were regenerated from the final production build.

#### Production build and loading

The final build transformed 1,863 modules and produced:

```text
dist/index.html                                     1.37 kB │ gzip:   0.63 kB
dist/assets/index-C0v2Gl7F.css                     74.83 kB │ gzip:  13.02 kB
dist/assets/use-stable-search-params-pYxtmoAx.js    0.41 kB │ gzip:   0.27 kB
dist/assets/index-DEEz6vEp.js                     408.25 kB │ gzip: 130.11 kB
dist/assets/VendorsPage-CkE7jpBI.js                16.97 kB │ gzip:   5.24 kB
dist/assets/ReportsPage-CjVkKC6u.js                16.20 kB │ gzip:   5.04 kB
dist/assets/VendorDetailPage-DYWwFz7e.js           13.89 kB │ gzip:   3.72 kB
dist/assets/AssessmentsPage-BX3w8zp9.js            13.60 kB │ gzip:   4.37 kB
dist/assets/SettingsPage-rnoDvF2U.js               12.46 kB │ gzip:   3.68 kB
dist/assets/OverviewPage-Kq6LrNSE.js                9.99 kB │ gzip:   3.28 kB
```

Relative to M5, the entry chunk moved from 407.85 kB (129.94 kB gzip) to 408.25 kB
(130.11 kB gzip), a 0.40 kB increase. CSS fell from 78.26 kB (13.58 kB gzip) to 74.83 kB
(13.02 kB gzip). The main route modules remain lazy chunks; the only new shared chunk is the
0.41 kB URL-state hook, and no new runtime UI library was added.

A local production preview was exercised with a fresh browser context. Seven route loads
produced no external requests and no console or page errors. On the initial overview load,
the local preview recorded 3 ms TTFB, 35 ms DOMContentLoaded and 76 ms first contentful
paint, with 365 DOM nodes, eight resources and 152.8 kB transferred (500.4 kB decoded).
These figures are a single unthrottled local measurement, not a field-performance claim.
Direct requests to `/vendors/ven-001`, `/reports` with filters,
`/missing-page` and refreshes all resolved through the SPA fallback; report and directory
filters survived reload.

#### Final gates

| Gate | Result |
| --- | --- |
| Fresh `npm ci` | **PASS**, 322 packages |
| `npm run typecheck` | **PASS** |
| `npm run lint` | **PASS**, 0 errors and 0 warnings |
| `npm test` | **PASS**, 24 files and 109 tests |
| `npm run build` | **PASS**, 1,863 modules |
| Chromium tracked suite | **PASS**, 50 tests |
| Firefox tracked suite | **PASS**, 50 tests |
| WebKit tracked suite | **PASS**, 50 tests |
| Combined browser suite | **PASS**, 150 tests with 2 workers |
| `npm audit` | **PASS**, 0 vulnerabilities |
| Production preview smoke | **PASS**, no external requests or runtime errors |
| Direct-route refresh | **PASS**, all seven routes returned HTTP 200 |
| Cloudflare fallback | **PASS**, `/* /index.html 200` copied to `dist/_redirects` |

#### Screenshots

The README uses seven curated final-build screenshots: overview desktop, overview dark,
overview mobile, vendor directory, vendor profile, reports and settings. Additional tracked
captures cover mobile navigation, empty and responsive overview states, assessment register
and mobile detail/report layouts. The mobile navigation capture was retaken after its entry
animation settled so the open sheet, not the underlying page, is shown.

#### M6 limitations and release posture

- There is no backend, authentication, authorization, shared audit trail, telemetry or
  server-side integrity. The application remains a local demonstration.
- Browser storage can be cleared by the user or the browser, and data is not synchronized
  between profiles or devices.
- Automated accessibility checks do not replace manual screen-reader and content review.
- The repository remains unlicensed; no license file was added.
- The local macOS harness needs `MOZ_DISABLE_CONTENT_SANDBOX=1` for Firefox because its own
  content sandbox is blocked by the wrapper; WebKit uses Option+Tab to reach links under the
  macOS default keyboard setting. CI installs standard Playwright engines.
- No push, merge, deployment, tag, package publication or GitHub release has been performed.

