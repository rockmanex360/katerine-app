# Katerine API

A catering ordering platform. Customers browse a menu, pick a subscription
plan or bulk event, generate delivery schedules across working days, and
place orders through a web app. This is the backend — a NestJS application
on PostgreSQL via Prisma.

Still in development. Payment is a stub, admin CRUD is minimal.

---

## Architecture

### Module-per-feature

Each domain area lives in its own Nest module — controller, service, DTOs,
and tests. Not a flat layer structure. The modules are:

| Module | What it owns |
|---|---|
| **auth** | Register, login, JWT, current user, saved addresses |
| **menu** | Menu item catalog, public list/detail |
| **addons** | Per-meal extras (toppings, desserts, drinks) |
| **weekly-menu** | The dishes the kitchen publishes for each week, with one pick per day and meal that new plans use |
| **batch-presets** | Subscription packages (5/10/20 days with tiered discounts) |
| **scheduling** | Working day generation, lead time and day locks |
| **orders** | Create, list, edit, cancel orders; pricing and validation |
| **company-profile** | Landing page info (public endpoint) |
| **testimonials** | Customer reviews with publish toggle |
| **prisma** | Shared `PrismaService`, registered `@Global()` |
| **common** | Global response interceptor + exception filter |

### Dual-controller pattern

Most features split public and admin endpoints into separate controllers:

- `MenuController` — `GET /api/menu` (unauthenticated)
- `AdminMenuController` — `POST/PATCH/DELETE /api/admin/menu` (JWT + ADMIN role)

Same service class behind both. Admin routes are guarded with
`@UseGuards(JwtAuthGuard, RolesGuard)` and `@Roles('ADMIN')`.

### Two architectural decisions

**1. Money is integer minor units.** Rp45.000 is stored as `4500000`. No
floats anywhere. This applies to `MenuItem.priceMinor`, `Addon.priceMinor`,
`Order.subtotalMinor`, `totalMinor`, and the snapshot prices on
`MealSelection.menuItemPriceMinor` + `SelectionAddon.priceMinor` — prices
are captured at order time so catalog updates don't rewrite history.

**2. One unified Order model.** Subscriptions, bulk events, and custom
orders share a single shape:

```
Order → DeliverySlot[] → MealSelection[] → SelectionAddon[]
```

The `mode` field (`SUBSCRIPTION | BULK | CUSTOM`) and an optional `preset`
only control how delivery slots get generated. Three separate tables would
be the wrong kind of flexibility.

---

## Data model

**11 tables.** Core relationships:

```
User / Company / Address — auth and billing scope
Address has dual ownership: scoped to companyId (company accounts)
  or userId (individual customers).

BatchPreset → Order — subscription config
Order → DeliverySlot → MealSelection → SelectionAddon
MenuItem and Addon are referenced by id at order time (prices are
  snapshotted into MealSelection/SelectionAddon)

CompanyProfile — singleton row for landing page
Testimonial — published reviews
Holiday — dates excluded from delivery generation
```

Foreign keys use `ON DELETE RESTRICT` by default; relationships to Company
and BatchPreset use `ON DELETE SET NULL` (deleting a company shouldn't
cascade-delete its users or orders).

---

## Key patterns

### Guard composition

Two guards, composable per route:

- **`JwtAuthGuard`** extends Passport's `AuthGuard('jwt')`. Extracts Bearer
  token, verifies signature, attaches `{ id, role, companyId }` to
  `req.user`. The JWT payload includes `companyId` so downstream guards
  don't need a DB round-trip.

- **`RolesGuard`** reads `@Roles()` metadata via `Reflector` and checks
  `req.user.role`. If no roles are set on the handler, it allows all — so
  you can pair it with `JwtAuthGuard` without also locking down the route.

A `@CurrentUser()` parameter decorator exposes `req.user` to handlers.

### Pure services

`WorkingDayGeneratorService` and `PricingService` have zero HTTP or Nest
coupling — they inject nothing, import no framework decorators, and take plain
inputs. They are trivially
unit-testable by design. The scheduling engine and pricing logic are the
parts a reviewer scrutinises, so they are kept framework-agnostic.

`SchedulingService` and `OrdersService` sit above them, composing DB calls
with these pure functions.

### Dual-scope addresses

Addresses are owned by a company or by an individual user — never both.
`AddressesService` has a `scope()` helper that picks the correct FK based
on whether `req.user.companyId` is set. `OrderValidationService` uses the
same logic to confirm the delivery address belongs to the requester, and
returns 404 (not 403) for cross-scope access so it doesn't confirm the
address exists.

### Server-owns-price

On order creation and every slot edit, the server re-fetches menu items and
addons by ID, snapshots their current prices, runs `PricingService` to
compute the total, and persists the result. The frontend never sends a
price — only IDs and quantities.

---

## How orders work

A customer browses the menu, picks a plan (preset with 5/10/20 days, or
bulk with min 20 per slot, or fully custom), and calls
`POST /api/orders/preview-schedule` to see valid delivery dates. The
scheduling engine skips weekends, non-operating days, and holidays, then
enforces the lead time (a start date must be N calendar days after today)
and the lock time.

`GET /api/scheduling/earliest-start` returns the first start date for
personal and for office orders.

`CutoffService` holds these rules. Lead time and cutoff time are
`CompanyProfile` settings (`leadTimeDays`, `cutoffTime`). Times are Jakarta
time (UTC+7). A personal order locks a day at the cutoff time on the day
before. An office order locks it on the previous working day. A change is
accepted while now is before `locksAt`. Every order slot in a response has
`locksAt` and `isEditable`.

Per slot, the customer picks meals and addons, assigns quantities and
optionally person labels. On submit, the server:

1. Loads preset, menu items, and addons from DB.
2. Validates everything — item availability, minimum quantities (bulk mode
   requires ≥20 per slot summed across selections), lead time, locked days,
   address ownership.
3. Runs pricing to compute subtotal, discount (floor-applied), and total.
4. Persists the order with all nested slots, selections, and addons in one
   Prisma `create` — the nested write is already atomic, so no extra
   `$transaction` wrapper around a single call.

After creation, individual delivery slots can be edited or skipped before
their lock time. Each edit triggers re-validation and re-pricing in
a `$transaction` that deletes old selection-addon rows first — the FK is
`ON DELETE RESTRICT`, so deleting a `MealSelection` with addons still
attached would fail — then writes the new selections and updates the total.

Payment is currently a stub — `POST /api/orders/:id/pay` flips the order
from `PENDING_PAYMENT` to `CONFIRMED`. Marked with a `// TODO` pointing at
the Midtrans/Stripe seam. It rejects double-pay or paying a cancelled
order.

---

## API surface

### Public (no auth)

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/company-profile` | Landing page info |
| GET | `/api/testimonials` | Published reviews only |
| GET | `/api/menu` | Menu items (filterable by category / availability) |
| GET | `/api/menu/:id` | Single menu item |
| GET | `/api/addons` | Available addons (filterable by category) |
| GET | `/api/batch-presets` | Subscription packages |
| POST | `/api/orders/preview-schedule` | Preview delivery dates |
| GET | `/api/scheduling/earliest-start` | First start date for personal and office orders |

### Authenticated (JWT required)

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account (returns JWT) |
| POST | `/api/auth/login` | Login (returns JWT) |
| GET | `/api/me` | Current user + company + addresses |
| GET/POST/PATCH/DELETE | `/api/me/addresses[/:id]` | Saved addresses CRUD |
| POST | `/api/orders` | Create order |
| GET | `/api/orders` | List my orders |
| GET | `/api/orders/:id` | Order detail (ownership check) |
| PATCH | `/api/orders/:id/slots/:slotId` | Edit or skip a slot |
| PATCH | `/api/orders/:id/cancel` | Soft-cancel (status → CANCELLED) |
| POST | `/api/orders/:id/pay` | Pay stub (flips to CONFIRMED) |

### Admin (JWT + ADMIN role)

| Method | Path | Description |
|---|---|---|
| POST/PATCH/DELETE | `/api/admin/menu[/:id]` | Menu CRUD |
| POST/PATCH/DELETE | `/api/admin/addons[/:id]` | Addons CRUD |
| GET | `/api/admin/orders` | All orders dashboard |
| PATCH | `/api/admin/orders/:id/status` | Update order status |
| GET/POST/PATCH/DELETE | `/api/admin/testimonials[/:id]` | Testimonial CRUD |
| PATCH | `/api/admin/company-profile` | Update landing page info |

### Response shape

Every response follows one of two forms, applied globally:

```
Success: { "success": true, "data": <payload> }
Error:   { "success": false, "error": { "code": "VALIDATION_ERROR",
           "message": "...", "details": [] } }
```

HTTP status codes map to string codes: `VALIDATION_ERROR` (400),
`UNAUTHORIZED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404),
`INTERNAL_ERROR` (500). Validation errors include a `details` array.

---

## Test coverage

**9 spec files**, focused on the parts that matter:

- `working-day-generator.service.spec.ts` — weekend rollover, month
  boundary, holidays, holiday-on-start-date
- `cutoff.service.spec.ts` — lock time, lead time, earliest start
- `pricing.service.spec.ts` — sum, skip handling, discount floor
- `order-validation.service.spec.ts` — all rule combinations (8 tests)
- `addresses.service.spec.ts` — scoping, create, ownership (6 tests)
- `roles.guard.spec.ts` — no-role-set, match, mismatch
- `auth.service.spec.ts` — register conflict, login unknown, profile leak
- `auth.controller.spec.ts`, `app.controller.spec.ts` — smoke tests

The scheduling and pricing services are pure functions with no mocking
needed — that was the design goal.

---

## Running locally

```bash
cd katerine-api
cp .env.example .env    # configure DATABASE_URL
npm install

# Start PostgreSQL (Docker):
docker compose up -d

# Run migrations and seed:
npx prisma migrate dev
npm run seed

# Upload the photos to the local bucket (see Photos below):
npm run photos:upload

# Start dev server with hot reload:
npm run start:dev
```

The API starts on port 3000. Swagger docs are at `/api/swagger`.

Docker Compose runs Postgres 16 (port 5432, user `katerine`,
password `katerine_dev`, database `katerine_db`) and Azurite (port 10000).

Production deployment targets Neon (serverless PostgreSQL) in
ap-southeast-1.

---

## Photos

Photos are stored in a bucket, not in git or the database. Locally it is Azurite
(service `azurite` in Docker Compose, port 10000), later Azure Blob Storage.

| Variable | Used by | What it is |
|---|---|---|
| `AZURE_STORAGE_CONNECTION_STRING` | upload script | Storage account to upload to |
| `AZURE_STORAGE_CONTAINER` | upload script | Container name, default `images` |
| `IMAGE_BASE_URL` | API | Public URL of the container |

`npm run photos:upload [-- <folder>]` reads the originals from `../images` by
default. `prisma/seed-data/photos.json` maps each file name to a key, and each
photo is uploaded as `<key>-480.webp` and `<key>-960.webp`. A missing or
unlisted file stops the run before anything is uploaded, and unchanged files are
skipped. The script creates the container with public read access for blobs.

`MenuItem.imagePath` holds the key. The API returns `imageUrl` and
`imageSrcSet` with every menu item, and `photos` with the company profile. All
are null without `IMAGE_BASE_URL`. Files are cached for a year, so publish a
changed photo under a new key.

---

## Stack

- **NestJS 11** — modular backend framework
- **Prisma 7** — ORM with `@prisma/adapter-pg`
- **PostgreSQL 16** — via `pg` driver
- **JWT (Passport)** — stateless auth via `passport-jwt`
- **class-validator / class-transformer** — DTO validation
- **bcryptjs** — password hashing
- **Jest** — unit and e2e tests
- **Docker Compose** — local Postgres and Azurite
- **Azure Blob Storage** — photos
- **Neon** — production database

---

## What's next

- Recurring auto-renew — cron job re-generating the next batch of slots
  when a subscription completes its current cycle
- Per-menu daily stock limits — `stockLimit` on `MenuItem`, decremented on
  order confirm
- Promo / coupon codes — `PricingService` already has a seam through
  `discountMinor`
- Real payment gateway — Midtrans or Stripe webhook replacing the pay stub
- Delivery driver assignment and live tracking
- Multi-address split delivery in one order
