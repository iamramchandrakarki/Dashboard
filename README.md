# Vendor Risk Console

A browser-based vendor risk workspace for security and procurement teams. It turns a
vendor inventory into a prioritized review queue, tracks assessment history, shows
regional exposure and produces filtered CSV extracts.

> **Demonstration data only.** Vendor ratings and assessment results are simulated.
> They are not real security assessments and must not be used for procurement,
> compliance or risk decisions.

![Security overview](docs/screenshots/overview-desktop.png)

## The problem

Vendor risk work is often split across spreadsheets, inboxes and a document store.
That makes it hard to answer basic questions:

- Which vendors matter most, and why?
- Which reviews are overdue or due next?
- What changed after the last assessment?
- Which regions or data-access categories carry the most exposure?
- Can a reviewer produce a consistent extract without rebuilding the spreadsheet?

This project is a working front-end for that workflow. It keeps one typed vendor
record, one assessment history and one risk model, then presents them through a
directory, review queue, reports and exports.

## Features

- **Risk overview** with portfolio totals, priority vendors, an assessment queue and
  a regional risk chart generated from the stored portfolio.
- **Vendor directory** with URL-backed search, filters, sorting and pagination; the
  same state survives reloads and browser back/forward navigation.
- **Vendor profiles** with ownership, data access, criticality, simulated rating,
  risk posture, scheduled follow-ups and assessment history.
- **Vendor management** with create, edit and delete workflows, validation,
  duplicate-name checks and a consequence-aware delete confirmation.
- **Assessment register** with date, assessor, simulated rating, outcome and
  findings; vendor ratings follow the latest effective review.
- **Reports** with region, criticality, risk, outcome and period filters. Filters
  are encoded in the URL, so a filtered report can be linked, reloaded and exported.
- **CSV exports** for vendors and assessments, scoped to the current report filters.
- **Settings** for light/dark/system appearance, density, page size, default
  directory filters and monitoring capacity.
- **Local data controls** with versioned storage, corruption quarantine, a reset
  confirmation and storage-failure feedback.
- **Responsive navigation** with a desktop icon rail and a mobile navigation sheet.
- **Accessibility support** including skip navigation, keyboard dialogs, visible
  focus, live feedback, reduced-motion handling and labelled charts.

## Screenshots

### Vendor directory

![Vendor directory with filters and risk table](docs/screenshots/vendors-desktop.png)

### Vendor profile

![Vendor profile with risk posture and assessment history](docs/screenshots/vendor-detail-desktop.png)

### Reports

![Reports with URL-backed filters and regional exposure](docs/screenshots/reports-desktop.png)

### Settings

![Settings with appearance and local data controls](docs/screenshots/settings-desktop.png)

### Dark theme

![Security overview in dark theme](docs/screenshots/overview-dark.png)

### Mobile

![Mobile security overview](docs/screenshots/overview-mobile.png)

## Architecture

The application is a static React single-page app. There is no backend, no
authentication service and no telemetry endpoint.

```text
src/app/         route table, layout, loading and error boundaries
src/components/  shared presentation and accessible UI primitives
src/data/        typed vendor and assessment seed data
src/features/    route-level screens: overview, vendors, assessments, reports, settings
src/lib/         risk scoring, dates, CSV, URL and storage helpers
src/store/       context, reducer, selectors and persistence
e2e/             browser acceptance, responsive and accessibility tests
```

State moves through a small reducer instead of component-local mutation. Pure
selectors derive risk tiers, queue ordering, counts and report scopes. Route modules
are loaded on demand. The interface writes to versioned `localStorage` keys and
validates persisted records on read, dropping invalid, duplicate or orphaned data.

Charts are lightweight SVG/CSS components rather than a charting dependency, which
keeps the initial JavaScript payload small and gives each figure a text alternative.

## Stack

- React 19 and TypeScript 5.9
- Vite 7 and React Router 7
- Tailwind CSS 4 with Radix UI and shadcn/ui-style primitives
- Vitest and Testing Library for unit and integration tests
- Playwright with axe-core for browser and accessibility automation
- ESLint and Prettier for static checks and formatting

## Requirements

Node.js 22.23.5 LTS is the pinned runtime in `.nvmrc`; npm 10.9.9 or newer is
required. The package metadata accepts Node 22 releases at or above 22.23.5.

```bash
nvm use
npm ci
npm run dev
```

Open the URL printed by Vite. Production builds can be checked locally with:

```bash
npm run build
npm run preview
```

`public/_redirects` contains the Cloudflare Pages fallback rule so direct requests
to application routes resolve to `index.html`.

## Usage

1. Open **Vendors** to browse the portfolio. Search, region, criticality, risk,
   status and sort choices are stored in the URL.
2. Open a vendor to review its profile, assessment history and risk posture.
3. Use **Add vendor**, **Edit** and **Delete** to manage records. Delete shows how
   many linked assessments will also be removed.
4. Use **Assessments** to record a review. The latest completed or follow-up review
   updates the vendor's simulated rating.
5. Open **Reports**, choose filters, and share the resulting URL. Use the export
   buttons to download only the vendors or assessments in scope.
6. Use **Settings** to change theme, density, saved defaults and monitoring
   capacity, or to reset the demonstration workspace.

Dates are stored as calendar dates. The interface uses the browser's local calendar
day for new records and overdue checks to avoid a UTC rollover around midnight.

## Data and security

This is a local demonstration, not a multi-user risk platform.

- **Simulated data.** Ratings, risk scores and assessment outcomes are illustrative
  and labelled as such in the interface.
- **Local-only persistence.** Workspace data lives in the browser. It is not
  encrypted by the application, synchronized or backed up. Clearing site data or
  using a different browser starts from the seed dataset.
- **No authentication or authorization.** Anyone with access to the browser profile
  can read and change the local workspace. There is no server-side audit trail.
- **Input validation.** Persisted records are schema-checked. Invalid IDs, duplicate
  records, orphaned assessments, unsafe website schemes, malformed emails, invalid
  dates and out-of-range or fractional ratings are rejected.
- **Output handling.** The application does not render user-provided HTML. External
  links accept only HTTP(S) and open with `noopener noreferrer`; contact actions use
  validated email addresses.
- **CSV safety.** Exported cells neutralize spreadsheet formulas, including values
  beginning with whitespace, `=`, `+`, `-` or `@`, and handle commas, quotes,
  newlines and Unicode.
- **Filter privacy.** Report and directory filters are placed in the URL query
  string. They contain no secrets, but browser history and shared links will retain
  them.

Client-side storage is a trust boundary: a user who can edit `localStorage` can
change their own workspace. Validation prevents malformed or unsafe values from
being rendered, but it cannot provide server-grade integrity or confidentiality.

## Testing

```bash
npm run typecheck   # TypeScript project checks
npm run lint        # ESLint
npm test            # unit and integration tests
npm run test:e2e    # browser acceptance suite
npm audit           # dependency advisories
```

The tracked browser suite covers Chromium, Firefox and WebKit. It includes route
smoke tests, URL-backed directory and report state, create/edit/delete workflows,
validation, empty states, keyboard dialog focus, responsive widths from 375 to
1440 pixels, console-error checks and axe accessibility checks for principal routes
in light and dark themes. The local debug capture spec is excluded from the tracked
suite.

The accessibility checks cover automated WCAG 2.0, 2.1 and 2.2 A/AA rules. Automated
checks do not replace manual keyboard, screen-reader or content review.

## Contributing

This repository is a focused demonstration. Keep changes small and preserve the
existing architecture and data model unless a change clearly requires otherwise.

Before opening a pull request:

1. Run `npm ci` from the committed lockfile.
2. Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`.
3. Run `npm run test:e2e` against the affected routes and browsers.
4. Add or update tests for behavior changes, including URL state, validation and
   accessibility regressions.
5. Do not add real vendor data, credentials, analytics or a backend dependency
   without an explicit design decision.

## License

No license has been granted. The repository is currently **unlicensed**; reuse,
modification and distribution rights are unspecified. Contact the repository owner
before using the code outside this project.
