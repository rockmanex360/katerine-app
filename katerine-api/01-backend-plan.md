# Backend Build Plan — Catering App (NestJS + Prisma)

> Build epics top to bottom. Each ticket = one PR. Money is always stored as **integer minor units** (Rp45.000 = `4500000`). Never use floats for money.

## Architecture decisions (read first)

- **One unified `Order` model.** Subscription batches, bulk events, and custom orders share one shape: `Order → DeliverySlot[] → MealSelection[] → Addon[]`. The `mode` field and a `preset` only control how slots get *generated*. Do not build separate tables for bulk vs batch.
- **Module-per-feature.** Each domain area (`menu`, `order`, `auth`, `scheduling`) is its own Nest module — its own controller, service, DTOs, and tests. Not a flat layer-based structure.
- **Scheduling and pricing are plain services.** `SchedulingService` and `PricingService` should have zero HTTP/Nest coupling — pure functions on a provider. Keeps them unit-testable, which is where reviewers look.
- **Server owns price.** Never trust FE-sent totals. Recompute on every order create/update.
- Stack: NestJS + Prisma + PostgreSQL. JWT via `@nestjs/jwt` + `@nestjs/passport`. DTOs via `class-validator` + `class-transformer`. Global `ValidationPipe`.

---

## ~~EPIC 0 — Project Setup~~

~~**BE-001 — Scaffold NestJS app**~~
```bash
nest new catering-api
nest g module menu
nest g module addons
nest g module auth
nest g module orders
nest g module scheduling
nest g module admin
```
- Global `ValidationPipe` in `main.ts` (`whitelist: true, forbidNonWhitelisted: true`).
- Global exception filter for consistent error shape.
- Global response interceptor for consistent success shape (see BE-003).
- Done when: `GET /api/health` returns `{ "status": "ok" }`.

~~**BE-002 — Prisma setup**~~
```bash
npm install prisma @prisma/client
npx prisma init
```
Core schema (defines all entities). Define these models in `schema.prisma`:

```prisma
model User {
  id           String    @id @default(cuid())
  email        String    @unique
  name         String
  passwordHash String
  role         Role      @default(CUSTOMER)
  companyId    String?
  company      Company?  @relation(fields: [companyId], references: [id])
  orders       Order[]
  addresses    Address[]
  createdAt    DateTime  @default(now())
}

model Company {
  id        String    @id @default(cuid())
  name      String
  users     User[]
  addresses Address[]
  orders    Order[]
}

model Address {
  id         String   @id @default(cuid())
  label      String
  line1      String
  city       String
  postalCode String
  lat        Float
  lng        Float
  isDefault  Boolean  @default(false)
  companyId  String?
  company    Company? @relation(fields: [companyId], references: [id])
  userId     String?
  user       User?    @relation(fields: [userId], references: [id])
}

model MenuItem {
  id          String   @id @default(cuid())
  name        String
  description String
  category    String
  priceMinor  Int
  imageUrl    String?
  tags        String[]
  isAvailable Boolean  @default(true)
}

model Addon {
  id          String   @id @default(cuid())
  name        String
  priceMinor  Int
  category    String
  isAvailable Boolean  @default(true)
}

model BatchPreset {
  id              String  @id @default(cuid())
  label           String
  workingDays     Int
  discountPercent Float
  minPacksPerSlot Int     @default(1)
  orders          Order[]
}

model Order {
  id                String         @id @default(cuid())
  userId            String
  user              User           @relation(fields: [userId], references: [id])
  companyId         String?
  company           Company?       @relation(fields: [companyId], references: [id])
  mode              OrderMode
  presetId          String?
  preset            BatchPreset?   @relation(fields: [presetId], references: [id])
  deliveryAddressId String
  deliveryStart     String
  deliveryEnd       String
  status            OrderStatus    @default(PENDING_PAYMENT)
  currency          String         @default("IDR")
  subtotalMinor     Int
  discountMinor     Int            @default(0)
  totalMinor        Int
  slots             DeliverySlot[]
  createdAt         DateTime       @default(now())
}

model DeliverySlot {
  id             String          @id @default(cuid())
  orderId        String
  order          Order           @relation(fields: [orderId], references: [id])
  deliveryDate   DateTime
  status         SlotStatus      @default(SCHEDULED)
  isSkipped      Boolean         @default(false)
  mealSelections MealSelection[]
}

model MealSelection {
  id               String       @id @default(cuid())
  slotId           String
  slot             DeliverySlot @relation(fields: [slotId], references: [id])
  personLabel      String?
  quantity         Int          @default(1)
  menuItemId       String
  menuItemPriceMinor Int
  addons           SelectionAddon[]
}

model SelectionAddon {
  id              String        @id @default(cuid())
  mealSelectionId String
  mealSelection   MealSelection @relation(fields: [mealSelectionId], references: [id])
  addonId         String
  priceMinor      Int
}

enum Role         { CUSTOMER ADMIN }
enum OrderMode    { SUBSCRIPTION BULK CUSTOM }
enum OrderStatus  { PENDING_PAYMENT CONFIRMED IN_PROGRESS COMPLETED CANCELLED }
enum SlotStatus   { SCHEDULED SKIPPED OUT_FOR_DELIVERY DELIVERED }
```

- Run `npx prisma migrate dev --name init`.
- Create `prisma/seed.ts` loading from `sample-data.json`. Run via `npm run seed`.
- Create a `PrismaModule` exporting `PrismaService` (extends `PrismaClient`). Import into every feature module that needs DB.
- **Follow-up migration (EPIC 3):** `Address.companyId` was loosened to optional and `Address.userId` was added so individual (no-company) customers can save addresses too, not just company accounts — see BE-305. Run `npx prisma migrate dev --name address-dual-ownership` once Postgres is up.

~~**BE-003 — Standard response + error shape**~~
Two Nest primitives. Define once, apply globally.

```typescript
// response.interceptor.ts — wraps every success
{ "success": true, "data": <controller return value> }

// http-exception.filter.ts — wraps every thrown HttpException
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [] } }
```
Register both in `main.ts` with `app.useGlobalInterceptors(...)` and `app.useGlobalFilters(...)`.

---

## ~~EPIC 1 — Public / Marketing~~

~~**BE-101 — Company profile endpoint**~~
Module: `CompanyProfileModule`
`GET /api/company-profile` — public, no auth.
- Seed one row into a `CompanyProfile` table (or a JSON config file for simplicity).
- Response: benefits, pricing, address, contact, operatingDays, leadTimeHours.
- Wire to FE → landing page hero + benefits + pricing + address.

~~**BE-102 — Testimonials endpoint**~~
`GET /api/testimonials` — public.
- Returns `isPublished: true` rows only.
- Response item: `{ id, authorName, authorRole, rating, text, avatarUrl }`
- Wire to FE → testimonial carousel.

---

## ~~EPIC 2 — Catalog (Menu + Addons + Presets)~~

~~**BE-201 — List menu items**~~
`GET /api/menu?category=MAIN&available=true`
```typescript
// MenuController
@Get()
findAll(@Query() query: MenuQueryDto) { ... }

// MenuQueryDto
export class MenuQueryDto {
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsBoolean() @Transform(({ value }) => value === 'true') available?: boolean;
}
```
Response item: `{ id, name, description, category, priceMinor, imageUrl, tags, isAvailable }`

~~**BE-202 — Get single menu item**~~
`GET /api/menu/:id` — returns one item or throws `NotFoundException`.

~~**BE-203 — List addons**~~
`GET /api/addons?category=TOPPING`
Response item: `{ id, name, priceMinor, category, isAvailable }`

~~**BE-204 — List batch presets**~~
`GET /api/batch-presets`
Response item: `{ id, label, workingDays, discountPercent, minPacksPerSlot }`

---

## ~~EPIC 3 — Auth~~

~~**BE-301 — Register**~~
`POST /api/auth/register`

```typescript
// CreateUserDto
export class CreateUserDto {
  @IsEmail() email: string;
  @IsString() @MinLength(8) password: string;
  @IsString() name: string;
  @IsOptional() @IsString() companyName?: string;
}
```
- Hash password with bcrypt. Create `User` + optional `Company`. Return JWT.
- Response: `{ token, user: { id, name, email, role } }`
- Implemented with `bcryptjs` (bcrypt-compatible API, already in `package.json`). Duplicate email → `409 ConflictException`. `Company` + `User` creation wrapped in one `$transaction`. JWT payload is `{ sub, role, companyId }` (companyId added so downstream guards don't need a DB round-trip — see BE-303).

~~**BE-302 — Login**~~
`POST /api/auth/login`
- Request: `{ email, password }`. Return JWT or throw `UnauthorizedException`.
- Implemented with a real `LoginDto` class (not an inline type), so the global `ValidationPipe` actually validates it. One generic `UnauthorizedException` on any mismatch — never reveals whether the email or the password was wrong.

~~**BE-303 — Auth guard + roles guard**~~
```typescript
// Two guards replacing Express middleware:
JwtAuthGuard       // reads Bearer token, attaches req.user via Passport strategy
RolesGuard         // reads @Roles('ADMIN') decorator on route
```
- Register `JwtStrategy` in `AuthModule`. Export `JwtAuthGuard` for use in other modules.
- Usage on protected routes:
```typescript
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Delete('/admin/menu/:id')
remove(@Param('id') id: string) { ... }
```
- Implemented via `@nestjs/passport` + `passport-jwt`. `req.user` is `{ id, role, companyId }` (see `CurrentUserPayload`), exposed to handlers through a small `@CurrentUser()` param decorator.

~~**BE-304 — Get current user**~~
`GET /api/me` — `@UseGuards(JwtAuthGuard)` → returns user profile + company + saved addresses.
- `passwordHash` is never included in the response.

~~**BE-305 — Saved addresses CRUD**~~
`GET/POST/PATCH/DELETE /api/me/addresses`
- **Dual-scoped, not company-only:** company users share one address book (`companyId`); individual (no-company) customers get their own (`userId`). Original wording ("scoped to `req.user.companyId`") assumed every user has a company, which contradicts `CreateUserDto.companyName` being optional — see the updated `Address` model in BE-002.
- Cross-scope access (someone else's company, or someone else's personal address) → `404 NotFoundException`, not `403`, so it doesn't confirm the address exists.

---

## ~~EPIC 4 — Scheduling Engine ⭐~~

> This is the portfolio centrepiece. Build as a pure `@Injectable()` provider with **zero HTTP coupling** so it's trivially unit-testable. Do not call Prisma from inside these functions.

~~**BE-401 — WorkingDayGeneratorService**~~
```typescript
@Injectable()
export class WorkingDayGeneratorService {
  generate(startDate: Date, workingDays: number, operatingDays: string[], holidays: Date[]): Date[]
}
```
- Skips weekends + any non-operating day + any date in `holidays[]`.
- 5 working days from a Thursday must roll across the weekend correctly.
- **Unit tests required.** Test: weekend rollover, month boundary, holidays intersection, startDate itself being a holiday.
- All day-boundary math is done in UTC (`src/scheduling/date.util.ts`), not local server time — avoids off-by-one day bugs from timezone/DST that a naive `Date` diff would hit.

~~**BE-402 — LeadTimeValidatorService**~~
```typescript
@Injectable()
export class LeadTimeValidatorService {
  validate(deliveryDate: Date, now: Date, leadTimeHours: number): boolean
  earliestValidDate(now: Date, leadTimeHours: number, operatingDays: string[]): Date
}
```
- Returns `false` (and the earliest valid date) if `deliveryDate` is within `leadTimeHours` of `now`.

~~**BE-403 — Holiday calendar**~~
Simple `Holiday` Prisma model (`{ id, date, description }`). `WorkingDayGeneratorService` receives the list injected at call time — it doesn't query the DB itself. Keeps the service pure.
- Model already existed from the EPIC 0 init migration — no new migration needed.

~~**BE-404 — Schedule preview endpoint**~~
`POST /api/orders/preview-schedule` — public (no auth needed; user might not be logged in yet).
```typescript
// PreviewScheduleDto
export class PreviewScheduleDto {
  @IsString() presetId: string;
  @IsDateString() startDate: string;
}
```
- Loads preset + holidays + company profile (for `leadTimeHours` + `operatingDays`) from DB.
- Calls `WorkingDayGeneratorService.generate()`.
- Response: `{ deliveryDates: ["2026-06-08", "2026-06-09", ...] }`
- Wire to FE → renders editable slot cards before order is created.
- `SchedulingController` lives in `SchedulingModule` (keeps the pure services + their controller together) but is mounted at `orders/preview-schedule` to match this exact public contract. `OrdersModule` imports `SchedulingModule` to reuse `LeadTimeValidatorService` in EPIC 5.

---

## ~~EPIC 5 — Order Composition & Pricing~~

~~**BE-501 — PricingService**~~
```typescript
@Injectable()
export class PricingService {
  calculate(slots: SlotInput[], discountPercent: number): {
    subtotalMinor: number;
    discountMinor: number;
    totalMinor: number;
  }
}

// SlotInput shape:
interface SlotInput {
  isSkipped: boolean;
  mealSelections: { menuItemPriceMinor: number; quantity: number; addons: { priceMinor: number }[] }[];
}
```
- Subtotal = sum across non-skipped slots of (menuItemPrice + sum(addonPrices)) × quantity.
- Discount = floor(subtotal × discountPercent / 100).
- **Unit tested.** No Prisma. No HTTP.

~~**BE-502 — OrderValidationService**~~
Business rules live here, *not* in DTOs (DTOs are for shape; services are for domain logic):
- Bulk mode: every non-skipped slot must have quantity ≥ 20.
- Every non-skipped slot must have ≥ 1 meal selection.
- All `menuItemId` and `addonId` values must exist and be available (one batched DB query).
- Every non-skipped `deliveryDate` must pass `LeadTimeValidatorService.validate()`.
- `deliveryAddressId` must belong to the requester — same dual-scope check as BE-305 (`companyId` for company users, `userId` for individuals), otherwise anyone could pass any address id.
- Throws `BadRequestException` with field-level detail if any rule fails.
- **Scope call (confirmed with reviewer):** validation is built strictly to the rules listed above — it does **not** re-derive `deliveryDate` from `WorkingDayGeneratorService` to confirm slot dates actually came from `/preview-schedule`. A client could submit a lead-time-valid date that isn't on the generated schedule. Flagged with a `ponytail:` comment in `order-validation.service.ts` as the upgrade seam if that gap becomes a real problem.
- "Bulk mode: quantity ≥ 20" is enforced as the **sum of `mealSelections[].quantity` per slot** — `DeliverySlot` itself has no `quantity` field, only per-selection quantities.

~~**BE-503 — Create order**~~
`POST /api/orders` — `@UseGuards(JwtAuthGuard)`

Request DTO:
```typescript
export class CreateOrderDto {
  @IsString() mode: OrderMode;
  @IsOptional() @IsString() presetId?: string;
  @IsString() deliveryAddressId: string;
  @ValidateNested() deliveryWindow: DeliveryWindowDto;  // { start: "11:30", end: "12:30" }
  @ValidateNested({ each: true }) @Type(() => CreateSlotDto) deliverySlots: CreateSlotDto[];
}

export class CreateSlotDto {
  @IsDateString() deliveryDate: string;
  @IsOptional() @IsBoolean() isSkipped?: boolean;
  @ValidateNested({ each: true }) @Type(() => CreateSelectionDto) mealSelections: CreateSelectionDto[];
}

export class CreateSelectionDto {
  @IsOptional() @IsString() personLabel?: string;
  @IsInt() @Min(1) quantity: number;
  @IsString() menuItemId: string;
  @IsArray() @IsString({ each: true }) addonIds: string[];
}
```
Flow in service:
1. Load preset (if provided) → get `discountPercent`.
2. Load menu items + addons by ID in one batched query → snapshot prices.
3. Call `OrderValidationService.validate(...)` → throw on failure.
4. Call `PricingService.calculate(...)`.
5. Persist `Order` + nested `DeliverySlot[]` + `MealSelection[]` + `SelectionAddon[]` in one Prisma transaction.
6. Return full order object.
- `mode` validated with `@IsEnum(OrderMode)` instead of the `@IsString()` shown above — same one-line cost, actually rejects invalid modes instead of just checking it's a string.
- Step 5's "one Prisma transaction" is a single `prisma.order.create()` with nested `create`s — Prisma already runs nested writes atomically, so no extra `$transaction(...)` wrapper was added around one call.

~~**BE-504 — List my orders**~~
`GET /api/orders` — auth. Filter by `req.user.id`. Return summaries + status + next delivery date.

~~**BE-505 — Get order detail**~~
`GET /api/orders/:id` — auth. Ownership check (`order.userId === req.user.id || req.user.role === ADMIN`). Return full nested order.
- Confirmed strict-`userId` ownership (not the BE-305 company-dual-scope pattern) — coworkers under the same company cannot see each other's orders.

~~**BE-506 — Edit/skip a slot**~~
`PATCH /api/orders/:id/slots/:slotId` — auth.
- Ownership check. Lead-time check (can't edit a slot whose cutoff has passed).
- Accepts `{ isSkipped?, mealSelections? }`. Re-runs validation + pricing. Updates DB in a transaction.
- The rewrite transaction deletes `SelectionAddon` rows before `MealSelection` rows — `SelectionAddon`'s FK is `ON DELETE RESTRICT`, so deleting a `MealSelection` with addons still attached would fail.

~~**BE-507 — Cancel order**~~
`PATCH /api/orders/:id/cancel` — auth.
- Soft cancel only (`status → CANCELLED`). Never hard-delete. Keep history.

---

## ~~EPIC 6 — Payments (stub)~~

~~**BE-601 — Payment stub**~~
`POST /api/orders/:id/pay` — auth.
- Flips `PENDING_PAYMENT → CONFIRMED`. No real payment logic.
- Comment in code: `// TODO: replace with Midtrans/Stripe webhook`. This is the seam.
- Rejects with `BadRequestException` if the order isn't currently `PENDING_PAYMENT` (no double-pay / no paying a cancelled order).

---

## EPIC 7 — Admin (optional, but impressive)

**BE-701 — Admin menu CRUD** — `POST/PATCH/DELETE /api/admin/menu` (`@Roles('ADMIN')`).
**BE-702 — Admin addons CRUD.**
**BE-703 — Admin order dashboard** — list all orders; `PATCH /api/admin/orders/:id/status`.
**BE-704 — Admin profile + testimonials editor.**

---

## "Room for upcoming features" seams

- Recurring auto-renew (cron job re-generating the next batch using `@nestjs/schedule`).
- Per-menu daily stock limits (a `stockLimit` field on `MenuItem`, decremented on order confirm).
- Promo/coupon codes (a `Coupon` model; `PricingService` already has a seam via `discountMinor`).
- Delivery driver assignment + live tracking.
- Multi-address split delivery in one order.
