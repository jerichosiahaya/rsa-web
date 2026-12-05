# RSA – Reminder Servis Application

Service reminder and booking app for a car dealership. It tracks customers, their
cars and service dates, shows which cars are due or overdue, manages service
bookings, records completed services and exports reports.

A single Next.js application (a monolith) on MySQL/MariaDB, with a
Material Design 3 interface (light and dark, responsive down to phones).

## Quick start

```sh
npm install
cp .env.example .env.local          # fill in DATABASE_URL and SESSION_SECRET
npm run db:migrate                  # create / upgrade the schema
npm run user:create -- --username admin --name "Admin" --role admin
npm run dev
```

`user:create` prints a generated password, or uses `RSA_NEW_PASSWORD` when it is set.

Requirements: Node 22+, MySQL 8.0.13+ or MariaDB 10.6+ (utf8mb4 default charset).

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

Layering rules:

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

## UI (Material Design 3)

The UI implements Material 3 directly in CSS and React server components; it
does not use a UI component library, so pages stay server-rendered and ship
almost no JavaScript.

- **Color:** `src/styles/m3-theme.css` is generated from one seed color with
  Google's `@material/material-color-utilities` (tonal-spot scheme, light and
  dark via `prefers-color-scheme`). To rebrand, run `npm run theme -- --seed "#RRGGBB"`.
- **Components:** `src/styles/m3.css` holds tokens (type scale, shape,
  elevation, motion, state layers) and component styles. The React wrappers
  live in `src/components`:
  - `Button`, `IconButton`, `Fab`
  - `TextField`, `SelectField`, `TextAreaField`
  - `Card`, `Chip`, `DueChip`, `DetailItem`
  - `Tabs`, `SearchBar`, `Pagination`
  - `AppShell` (navigation rail, or a navigation bar on compact screens) and `TopAppBar`
  - `ActionForm`, which adds the confirm dialog, error banner, success snackbar and linear progress.
  - `DialogForm` (a form in a dialog), `PasswordField` (with "Tampilkan password"), `Notice` (success banner after a redirect)
- **Icons:** Material Symbols (outlined). Only the icons listed in
  `scripts/generate-icons.ts` are bundled. Add a name there and run `npm run icons`.
- **Typography:** Roboto, self-hosted via `@fontsource/roboto`.
- **Compact screens:** tables marked `.table.stack` turn into labeled cards
  below 840px. Give secondary cells a `data-label` attribute. Below 600px the
  stats go 2-up, tabs become wrapping pills, and the FAB moves under the title.

### Accessibility and older users

Most staff use the app on phones and many are older, so the UI is tuned for
readability over density:

- Body text is at least 16px, and no text is smaller than 14px. Buttons are at
  least 48px tall (44px inside tables).
- Actions always have a visible text label: row actions, back, pagination,
  search and WhatsApp are not icon-only.
- Field labels always sit on the border, and required fields are marked `*`.
- Dates read as "5 Jun 2027" (booking dates include the weekday), never as
  ambiguous numbers.
- Every save confirms it worked. Redirecting actions add `?notice=<code>`,
  which shows a success banner (codes are whitelisted in
  `src/components/Notice.tsx`). Errors scroll into view and take focus.
- The due-date search uses preset chips ("Kemarin", "Hari ini", "Besok", …)
  instead of asking for a number of days.
- Destructive actions ask for confirmation, and motion respects
  `prefers-reduced-motion`.

The audit (axe-core with WCAG 2.1 AA and best-practice rules, plus overflow
checks at 320, 375, 768, 1024 and 1440px, in light and dark mode) reports no
violations on any page.

## Database schema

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

## Migrating from the PHP version

The old PHP app used `pelanggan`, `mobil`, `detail_servis` and `riwayat`
(dumps in `db/legacy/`). Import them into a migrated, empty database:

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
| `npm run db:import-legacy` | Import data from the PHP schema |
| `npm run user:create` | Create a user (e.g. the first admin) |
| `npm run theme` | Regenerate the M3 color tokens from a seed color |
| `npm run icons` | Regenerate the bundled Material Symbols |

## Operations

- `GET /api/health` checks the database (returns 503 when unreachable). Use it for load balancers and uptime checks.
- Login attempts are rate-limited per IP and username, in memory. If the app ever runs as several instances, move the limiter to a shared store (see `src/server/auth/rate-limit.ts`).
- For local HTTP testing of a production build, set `INSECURE_COOKIES=true`. Never set it in production.
