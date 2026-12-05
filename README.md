# RSA – Reminder Servis Application

Service reminder and booking app for a car dealership: tracks customers, their
cars and service dates, shows which cars are due or overdue, manages service
bookings, records completed services and exports reports.

Rewritten from plain PHP to **Next.js (App Router) + TypeScript**. The UI is
intentionally minimal; a redesign is planned.

## Stack

- Next.js 16 (App Router, Server Components, Server Actions)
- MySQL / MariaDB via [Drizzle ORM](https://orm.drizzle.team) + `mysql2`. Every query is parameterised.
- `zod` for input validation, `jose` for signed session cookies
- `vitest` for unit tests

## Setup

1. Install dependencies: `npm install`
2. Create a database and import the existing data:
   ```sh
   mysql -e "CREATE DATABASE rsa"
   mysql rsa < db/db.sql
   mysql rsa < db/migrations/001_pelanggan_auto_increment.sql
   ```
   Use a dedicated database user with access to that database only, not `root`.
3. Copy `.env.example` to `.env.local` and fill it in. Generate `SESSION_SECRET`
   with `openssl rand -base64 32`.
4. Run it: `npm run dev` (development) or `npm run build && npm start`.

Log in with `ADMIN_USERNAME` / `ADMIN_PASSWORD`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | Type-check |
| `npm test` | Unit tests |

## Structure

```
src/
  proxy.ts                 Redirects anonymous users to /login
  app/
    page.tsx               Dashboard: incoming / overdue reminders, search by due days
    login/                 Login
    customers/new/         Register customer + car
    cars/[noRangka]/       Car detail, edit customer & car, periodic service plan
      edit/                Edit service dates
      booking/             Create or reschedule a booking
      service/             Record a completed service (closes the open booking)
      history/             Service history
    bookings/              Bookings: incoming / overdue / done / search
    reporting/             Completed-service report, print, CSV export (export/route.ts)
  components/              Small shared UI pieces
  lib/
    db/                    Drizzle schema mapped onto the legacy tables
    actions.ts             All mutations (server actions, each checks the session)
    queries.ts             All reads
    auth.ts, session-token.ts
    dates.ts, validation.ts, csv.ts, whatsapp.ts (+ *.test.ts)
db/                        Legacy SQL dumps and migrations
diagram/                   ERD and flowcharts
```

## Data model

Unchanged from the PHP version so existing data works as-is:

- `pelanggan`: customers
- `mobil`: cars, keyed by chassis number `noRangka`; `id` → `pelanggan.id`
- `detail_servis`: current service state per car (last/next service, km)
- `riwayat`: bookings and service history. `status` 1 = walk-in, 2 = booked; `done` 0/1.

## Changes from the PHP version

- **Security:** SQL injection fixed (parameterised queries everywhere). Every
  page, action and export now requires login (only `index.php` was protected
  before, and its `login.php` was missing). Output is escaped by React. The
  `excel.php` echo endpoint is replaced with a server-generated CSV that guards
  against spreadsheet formulas. Credentials now come from environment variables.
- **Correctness:** registering a car is a single transaction, and the new
  customer's id comes from the insert, not a lookup by name. Recording a service
  updates the booking by its id, not by matching date and status. The
  edit-customer form now works (it posted to a missing `detail_edit_proses.php`).
  "Today" uses the business timezone (`APP_TIMEZONE`). Kilometer readings must
  increase.
- **Simplified flows:** "Submit" for booked and walk-in services is merged into
  one *Servis selesai* page. Booking and rescheduling share one page.
