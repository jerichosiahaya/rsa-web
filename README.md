<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/wordmark-dark.svg">
    <img src="docs/brand/wordmark.svg" alt="RSA – Reminder Servis Application" width="360">
  </picture>
</p>

<p align="center">
  <b>Never miss a customer's service date.</b><br>
  Service reminders, bookings and service history for a car dealership: one simple app for the whole service desk.
</p>

<p align="center">
  <a href="../../actions/workflows/ci.yml"><img alt="CI" src="../../actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white">
  <img alt="MySQL / MariaDB" src="https://img.shields.io/badge/MySQL%20%2F%20MariaDB-8.0%2B%20%2F%2010.6%2B-4479a1?logo=mysql&logoColor=white">
  <img alt="Material 3" src="https://img.shields.io/badge/Material%20Design-3-1F5FAD?logo=materialdesign&logoColor=white">
  <img alt="WCAG 2.1 AA" src="https://img.shields.io/badge/a11y-WCAG%202.1%20AA-2e7d32">
</p>

<p align="center">
  <img src="docs/screenshots/dashboard.png" alt="RSA dashboard on desktop" width="72%">
  &nbsp;
  <img src="docs/screenshots/phone-dashboard.png" alt="RSA dashboard on a phone" width="22%">
</p>

---

**Contents:** [Features](#features) · [Quick start](#quick-start) · [Configuration](#configuration) ·
[Tech stack](#tech-stack) · [Architecture](#architecture) · [Database](#database) ·
[Design &amp; accessibility](#design--accessibility) · [Brand](#brand) · [Demo data](#demo-data) ·
[Migrating from PHP](#migrating-from-the-php-version) · [Scripts](#scripts) ·
[Testing](#testing) · [Operations](#operations)

## Features

| Feature | What it does |
|---|---|
| 🔔 **Reminders** | The dashboard shows what is due today, in the next 7 days and overdue, and has a one-tap search by due date ("Hari ini", "Besok", "Seminggu lagi"…). |
| 💬 **WhatsApp** | Sends the customer a pre-written reminder message in one tap, with the dealer name and plate number filled in. |
| 📅 **Bookings** | Book, reschedule or cancel a service. The database guarantees at most one open booking per car. |
| 🔧 **Service records** | Recording a completed service updates the odometer and suggests the next service date (every 6 months, plus the first service 1 month after purchase). |
| 🚗 **Customers and cars** | Register a customer and car together, edit details, and see the full service and booking history and the 10-step service plan. |
| 📊 **Reports** | Lists services by date range and exports them as CSV that opens directly in Excel. |
| 👥 **Users** | Admin and staff roles. Deactivating a user or resetting a password signs that user out immediately. |
| 📱 **Any screen** | Works on phones, tablets and desktops, in light and dark mode, with large text and labeled buttons for older staff. |

<details>
<summary><b>More screenshots</b></summary>
<br>

| Desktop | |
|---|---|
| ![Vehicle detail](docs/screenshots/vehicle.png) | ![Bookings](docs/screenshots/bookings.png) |
| ![Dark mode](docs/screenshots/dashboard-dark.png) | ![Login](docs/screenshots/login.png) |

| Phone | | |
|---|---|---|
| <img src="docs/screenshots/phone-dashboard.png" width="240" alt="Dashboard"> | <img src="docs/screenshots/phone-due-search.png" width="240" alt="Due-date search"> | <img src="docs/screenshots/phone-bookings-dark.png" width="240" alt="Bookings, dark mode"> |

</details>

## Quick start

Requirements: **Node 22+** and **MySQL 8.0.13+** or **MariaDB 10.6+** (with utf8mb4 as the default charset).

```sh
npm install
cp .env.example .env.local          # set DATABASE_URL and SESSION_SECRET
npm run db:migrate                  # create or upgrade the schema
npm run user:create -- --username admin --name "Admin" --role admin
npm run dev                         # http://localhost:3000
```

`user:create` prints a generated password, or uses `RSA_NEW_PASSWORD` when it is set.

Want something to click around in? Skip `user:create` and load the demo data instead:

```sh
npm run db:seed                     # then sign in as admin / demo-password
```

For production: `npm run build`, then run `npm run db:migrate` on every deploy, then `npm start`.

## Configuration

Set these in `.env.local` (see `.env.example`):

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | `mysql://user:pass@host:3306/rsa`. Use a dedicated least-privilege user. |
| `SESSION_SECRET` | ✅ | Signs session cookies. Generate with `openssl rand -base64 32`. |
| `DATABASE_POOL_SIZE` | | Connection pool size (default `10`). |
| `APP_TIMEZONE` | | Business time zone that decides "today" (default `Asia/Jayapura`). |
| `DEALER_NAME` | | Dealer name used in WhatsApp messages. |
| `LEGACY_DATABASE_URL` | | Only for `db:import-legacy`. |
| `TEST_DATABASE_URL` | | Only for `test:integration`. **This database is wiped.** |
| `INSECURE_COOKIES` | | `true` allows cookies over plain HTTP, for local tests of a production build. Never set it in production. |

## Tech stack

| Layer | Choice |
|---|---|
| App | [Next.js 16](https://nextjs.org) App Router, React 19 server components and server actions: one deployable monolith |
| Data | MySQL / MariaDB via [Drizzle ORM](https://orm.drizzle.team) and the `mysql2` driver, with SQL migrations committed in `drizzle/` |
| Validation | [zod](https://zod.dev) schemas shared by every service |
| Auth | scrypt password hashes, signed JWT session cookies ([jose](https://github.com/panva/jose)), per-IP and per-user login rate limiting |
| UI | Material Design 3 written directly in CSS (no UI library), Roboto, Material Symbols |
| Tests | Vitest unit tests, and integration tests against a real database in CI |

## Architecture

```
src/
  app/                  Next.js routes: pages render data, forms call server actions
  components/           Shared UI pieces
  lib/                  Pure helpers usable on client and server (dates, phone, csv, pagination…)
  server/
    db/schema.ts        The database schema (single source of truth)
    db/client.ts        Connection pool + Drizzle instance
    services/           Business logic and queries — the core of the backend
    actions/            Server actions: auth → FormData → service → revalidate/redirect
    auth/               Password hashing, session tokens, current user, rate limiting
    validation.ts       Shared zod field schemas
    errors.ts           AppError (user-facing) vs unexpected errors
  proxy.ts              Redirects anonymous requests to /login
drizzle/                Generated SQL migrations (committed)
scripts/                migrate, create-user, import-legacy
tests/integration/      Service tests against a real database
```

- **Services** (`src/server/services`) hold every business rule and query.
  Each function takes a database handle (`db` or a transaction) and an `Actor`
  (the signed-in user), validates its own input with zod, and throws `AppError`
  for anything the user should see. Services don't depend on Next.js, so the
  CLI scripts and tests use them directly.
- **Actions and pages** stay thin: authenticate (`requireUser` / `requireAdmin`),
  pass the input to a service, then revalidate and redirect. `run()` turns an
  `AppError` into form state and logs anything unexpected.
- **Auth:** users live in the `users` table with scrypt password hashes. Sessions
  are signed JWT cookies holding the user id and a `session_version`. Every
  request reloads the user, so deactivating a user, resetting a password or
  changing your own password ends that user's sessions immediately.
  Roles: `admin` (also manages users) and `staff`.
- **Dates:** business dates are `DATE` strings (`YYYY-MM-DD`); "today" uses
  `APP_TIMEZONE`. Timestamps are stored in UTC.

## Database

```mermaid
erDiagram
  customers ||--o{ vehicles : owns
  vehicles ||--o{ bookings : has
  vehicles ||--o{ service_records : has
  bookings |o--o| service_records : "fulfilled by"
  users ||--o{ bookings : created
  users ||--o{ service_records : created

  customers { bigint id PK; varchar name; varchar phone; varchar address }
  vehicles { bigint id PK; bigint customer_id FK; varchar vin UK; varchar plate_number; varchar model; date delivery_date; int odometer_km; date last_service_date; date next_service_date }
  bookings { bigint id PK; bigint vehicle_id FK; varchar contact_name; varchar contact_phone; date scheduled_date; time scheduled_time; enum status; bigint open_vehicle_id UK }
  service_records { bigint id PK; bigint vehicle_id FK; bigint booking_id FK; enum type; date service_date; int odometer_km }
  users { bigint id PK; varchar username UK; varchar password_hash; enum role; bool is_active; int session_version }
```

- Surrogate `BIGINT UNSIGNED` keys everywhere. The VIN is a unique natural key,
  not the primary key, so it can be corrected without touching related rows.
- Every table has `created_at` / `updated_at`. Bookings and service records
  record `created_by_id`.
- Phones are stored as digits with the country code (`6281234567890`) and
  formatted for display.
- `bookings.status` ∈ `scheduled | completed | cancelled`. The stored generated
  column `open_vehicle_id` has a unique index, so the database guarantees at
  most one open booking per vehicle.
- `service_records` holds completed services (`booked` or `walk_in`), linked to
  the booking they fulfilled. `vehicles` keeps a denormalised current state
  (odometer, last/next service) that `recordService` updates in the same
  transaction, with the vehicle row locked.
- Indexes cover every foreign key and each filter or sort used by the lists:
  `vehicles.next_service_date`, `bookings(status, scheduled_date)`,
  `service_records.service_date`, and others.
- Lists are paginated in SQL, and the CSV export streams in batches, so memory
  use doesn't grow with the size of the data.

### Changing the schema

1. Edit `src/server/db/schema.ts`.
2. `npm run db:generate -- --name short_description` writes a SQL migration to `drizzle/`. Review it and commit it.
3. `npm run db:migrate` applies pending migrations; run it on every deploy, before starting the app.

CI fails when the schema has changes without a migration.

## Design &amp; accessibility

The UI implements **Material Design 3** directly in CSS and React server
components. It uses no component library, so pages are server-rendered and
ship almost no JavaScript.

- **Color:** `src/styles/m3-theme.css` is generated from the brand seed color
  `#1F5FAD` with Google's `@material/material-color-utilities` (tonal-spot
  scheme, light and dark via `prefers-color-scheme`). To rebrand, run
  `npm run theme -- --seed "#RRGGBB"`.
- **Components:** `src/styles/m3.css` holds the tokens (type scale, shape,
  elevation, motion, state layers) and component styles. The React wrappers
  live in `src/components`:
  - `Button`, `Fab`, `TextField`, `PasswordField`
  - `Card`, `Chip`, `Tabs`, `SearchBar`, `Pagination`
  - `AppShell`, `TopAppBar`
  - `ActionForm`, which adds the confirm dialog, error banner, snackbar and progress bar
  - `DialogForm`, `Notice`
- **Icons:** only the Material Symbols listed in `scripts/generate-icons.ts`
  are bundled. Add a name there and run `npm run icons`.
- **Layout:** a navigation rail on wide screens and a bottom navigation bar on
  phones. Tables marked `.table.stack` become labeled cards below 840px; give
  secondary cells a `data-label` attribute. Below 600px the stats go 2-up,
  tabs wrap, and the main action moves under the title.

### Built for older users

Most staff use the app on a phone, and many are older, so the UI favours
readability over density:

- **Large text and targets:** body text is at least 16px and no text is smaller
  than 14px. Buttons are at least 48px tall (44px inside tables).
- **Words, not just icons:** row actions, back, pagination, search and
  WhatsApp all show a text label.
- **Clear forms:** labels always stay visible, required fields are marked with
  `*`, and passwords have a "Tampilkan password" checkbox.
- **Unambiguous dates:** "5 Jun 2027", and bookings add the weekday
  ("Jumat, 5 Jun 2027").
- **Always confirms:** a save that redirects adds `?notice=<code>` and shows a
  success banner (the codes are whitelisted in `src/components/Notice.tsx`).
  Errors scroll into view and take focus, and destructive actions ask first.
- **No numbers to type:** the due-date search uses preset chips ("Kemarin",
  "Hari ini", "Besok", …).
- **Reduced motion:** animation respects `prefers-reduced-motion`.

The audit (axe-core with WCAG 2.1 AA and best-practice rules, plus overflow
checks at 320, 375, 768, 1024 and 1440px in light and dark mode) reports no
violations on any page.

## Brand

<img src="docs/brand/logo.svg" width="72" align="left" alt="RSA logo">

The mark is a **service gauge whose needle points at the amber "service due"
marker**: the moment RSA reminds you about. It stays legible down to 16px.
<br clear="left">

| Asset | File |
|---|---|
| Logo mark (app icon) | [`docs/brand/logo.svg`](docs/brand/logo.svg) |
| Wordmark, light and dark backgrounds | [`docs/brand/wordmark.svg`](docs/brand/wordmark.svg), [`docs/brand/wordmark-dark.svg`](docs/brand/wordmark-dark.svg) |
| Favicon and Apple touch icon | `src/app/icon.svg`, `src/app/apple-icon.png` (Next.js serves these automatically) |
| In-app component | `<LogoMark />` in `src/components/Logo.tsx` |

| Color | Hex | Use |
|---|---|---|
| RSA Blue | `#1F5FAD` | Logo tile and the theme seed color |
| Service Amber | `#FFB340` | The "due" marker. Use it sparingly, for attention only. |
| White | `#FFFFFF` | Gauge |

Keep the mark on its blue tile. Don't recolor, stretch or rotate it.

## Demo data

`npm run db:seed` fills an empty database with realistic, made-up data for
development, demos and screenshots:

- **250 customers** (`--customers N`): Papuan and Indonesian names, about 8% companies
  and government offices with fleets, phone numbers, and Jayapura and Sentani addresses.
- **About 350 Toyota cars:** weighted toward the models a Jayapura dealer
  actually sells (Avanza, Innova, Hilux, Fortuner…), with `PA` plates and
  plausible VINs and engine numbers. A few new cars don't have plates yet.
- **A simulated service history for each car:** a first service one month
  after delivery, then about every six months with real-world early or late
  visits. Mileage grows with use, and fleet cars drive more. About one owner in
  six stops coming back, so the overdue list is realistic.
- **Bookings:** completed bookings for about 60% of services (the rest are walk-ins),
  some cancellations, and open bookings for cars due soon. These include a few
  no-shows, bookings made by a driver or contact person, and some for today.
- **Demo users** `admin`, `siti` and `budi` (password `demo-password`, or
  `RSA_DEMO_PASSWORD`). They are created only if they don't exist yet.

Everything is generated around today's date, so the dashboard always has cars
due today, this week and overdue. The cars' current state (odometer, last and
next service) matches their history exactly. The same `--seed` gives the same
data.

Safety: the seeder refuses to run with `NODE_ENV=production` and refuses to touch a
database that already has customers or cars. `--reset` deletes **all**
customers, cars, bookings and service records first (users are kept).

```sh
npm run db:seed -- --reset --customers 1000 --seed 7
```

The README screenshots are taken from this demo data.

## Migrating from the PHP version

The old PHP app used `pelanggan`, `mobil`, `detail_servis` and `riwayat`.
The dumps hold real customer data, so they aren't in the repository. Put the
dump in `db/legacy/` (git ignores it there), then import it into a migrated,
empty database:

```sh
mysql -e "CREATE DATABASE rsa_legacy" && mysql rsa_legacy < db/legacy/db.sql
LEGACY_DATABASE_URL=mysql://user:pass@localhost/rsa_legacy npm run db:import-legacy -- --dry-run
LEGACY_DATABASE_URL=mysql://user:pass@localhost/rsa_legacy npm run db:import-legacy
```

The import runs in one transaction and prints counts plus warnings: invalid
phone numbers, duplicate VINs, and a second open booking for the same car
(imported as cancelled). Customer ids are preserved.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` | Type-check |
| `npm test` | Unit tests |
| `npm run test:integration` | Service tests against `TEST_DATABASE_URL` (**wiped on each run**) |
| `npm run db:generate` | Generate a migration from schema changes |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:studio` | Browse the database (Drizzle Studio) |
| `npm run db:seed` | Load realistic demo data (see [Demo data](#demo-data)) |
| `npm run db:import-legacy` | Import data from the PHP schema |
| `npm run user:create` | Create a user (e.g. the first admin) |
| `npm run theme` | Regenerate the M3 color tokens from a seed color |
| `npm run icons` | Regenerate the bundled Material Symbols |

## Testing

```sh
npm run lint                 # type-check
npm test                     # unit tests (dates, phone numbers, CSV, …)
TEST_DATABASE_URL=mysql://rsa:rsa@localhost:3306/rsa_test npm run test:integration
```

CI (`.github/workflows/ci.yml`) runs the type-check, the unit tests, the
integration tests against MySQL 8.4, a migration drift check and a
production build on every push.

## Operations

- `GET /api/health` checks the database (returns 503 when unreachable). Use it for load balancers and uptime checks.
- Login attempts are rate-limited per IP and username, in memory. If the app ever runs as several instances, move the limiter to a shared store (see `src/server/auth/rate-limit.ts`).
- For local HTTP testing of a production build, set `INSECURE_COOKIES=true`. Never set it in production.
