# Order flow v2: build plan

Companion to `design/FIGMA-SPEC.md`. Planning only. Nothing in `katerine-web/` or `katerine-api/` has been changed.

Every decision below has a **default** so the executor can run without waiting. Items marked **[USER]** are the
ones the user should confirm or override before (or right after) the executor pass. The list is in §9.

---

## 0. Decisions at a glance

| # | Decision | Default | Why |
|---|---|---|---|
| D1 | Route structure | Nested routes under `/order` in a route group, one page per step | Each step gets a URL; back button and "Edit meals"/"Change" links just work; one layout owns the stepper and guard |
| D2 | Mixed lunch + dinner | Supported by creating **one order per meal period** (max 2) at pay time. No backend change | `Order.mealPeriod` and the delivery window are per order. Splitting is the only no-schema option |
| D3 | Discount base | **Meals only** (design: "5-day discount (meals)", 5% × 469.000 = 23.450) → small backend change in `PricingService` **[USER]** | The server is the source of truth for totals. The client estimate must match it |
| D4 | Add-on catalogue | Seed 4 drink `Addon` rows (category `DRINK`) to match the design; group "Drinks" = `DRINK`, "Sides" = everything else | The API has only Extra Egg / Extra Rice / Dessert Cup. Data-only change, no schema |
| D5 | Meal category chips | Add protein tags (`Chicken`, `Beef`, `Seafood`, `Salad`) to the 40 mains in `prisma/seed-data/menu.json`; `Vegetarian` = existing `Veg` tag **[USER]** to sign off the mapping in §4.3 | No protein field exists; tags are already `String[]` and mains don't render tags anywhere, so it's data-only |
| D6 | Google sign-in | **Hide** the button and divider | No OAuth backend at all |
| D7 | Email-first account step | Add `POST /api/auth/check-email` → `{ exists }` | "No account for X yet." needs a lookup. Register already leaks existence via 409, so nothing new is exposed |
| D8 | Existing-account branch (not designed) | Same card, title "Welcome back", email shown, Password field, CTA "Sign in and continue" (improvised copy) **[USER]** | Design has no frame for it |
| D9 | WhatsApp number | Add nullable `User.phone` + optional `phone` in register DTO **[USER]** | Can't show a field and silently drop it. Couriers need a phone |
| D10 | Draft persistence | `orderStore` uses zustand `persist` with **sessionStorage** | Copy says "Your meal picks are saved."; today a reload wipes 10–40 picks |
| D11 | Order creation timing | Create order(s) **on "Pay"**, not on page load | Today `/checkout` creates a PENDING order on every visit, so going back and forth leaves orphan orders |
| D12 | Payment method radios | UI only, not sent (pay is a stub) | No field anywhere. Wire it with the real gateway |
| D13 | Bulk Event preset, skip-a-day | Dropped from the builder (presets filtered to `minPacksPerSlot === 1`); skipping stays in My orders | Not in the design |
| D14 | Photos | Real dish photos on Meals cards; tinted placeholders for add-ons (no images in the `Addon` model) | See §5 |
| D15 | Footer disclaimer "Photos are AI-generated for this demo." | **Keep** (design omits it) **[USER]** | Real AI photos now appear in the flow |
| D16 | Card radius 14 vs token 18 | Add `--radius-panel: 14px`; new flow uses it; existing pages untouched | Changing `--radius-card` would restyle landing/menu |

---

## 1. Route structure and frame mapping

```
app/order/
  (steps)/
    layout.tsx          ← Container + Stepper + hydration gate + step guard
    page.tsx            → /order            1 · Plan
    meals/page.tsx      → /order/meals      2 · Meals, 2b (same page, per-track state)
    add-ons/page.tsx    → /order/add-ons    3 · Add-ons
    account/page.tsx    → /order/account    4 · Account, 4b (same page, local state)
    delivery/page.tsx   → /order/delivery   5 · Delivery
    review/page.tsx     → /order/review     6 · Review & pay
  success/page.tsx      → /order/success    7 · Payment success (no stepper, outside the group)
```

Why nested routes rather than `/order?step=`: same amount of code, but each step is its own small file. The stepper
and guard live once in the group layout. Done steps and the "Edit meals"/"Change" links are plain `<Link>`s.
The route group keeps the stepper off the success page without a pathname `if`. `/order` keeps working, so the
landing/menu CTAs (`href="/order"`) need no change.

Executor: read `node_modules/next/dist/docs/01-app/01-getting-started/03-layouts-and-pages.md` and
`04-linking-and-navigating.md` first (AGENTS.md: Next 16 differs from training data). `useSearchParams` on the
success page needs a `<Suspense>` boundary (same pattern as the current confirmation page).

| Figma frame | Route | Build | Replace / delete |
|---|---|---|---|
| Shell (header, stepper, footer) | all | `components/order/Stepper.tsx`, `app/order/(steps)/layout.tsx` | `Header.tsx`: "Log in" → `Sign in` in `text-ink`, wordmark `font-bold` (700). Footer: no change (D15) |
| 1 · Plan | `/order` | `app/order/(steps)/page.tsx` (Length segmented, native date input, person rows, summary) | delete `app/order/page.tsx`, `components/order/StartDateCard.tsx`, `PersonRow.tsx`, `BulkCard.tsx`, `lib/presetCopy.ts` |
| 2 · Meals / 2b | `/order/meals` | `app/order/(steps)/meals/page.tsx` (tabs, switch, search, chips, grid, day tray / mirrored list), `components/order/DishCard.tsx` | delete `SlotList.tsx`, `SlotCard.tsx`, `SkippedSlotCard.tsx`, `WeekendSeparator.tsx`, `components/ui/DateChip.tsx` (orphan) |
| 3 · Add-ons | `/order/add-ons` | `app/order/(steps)/add-ons/page.tsx` (reuses `DishCard`) | none |
| 4 · Account / 4b | `/order/account` | `app/order/(steps)/account/page.tsx` (email → check → register or login) | `/auth` stays for the header "Sign in" |
| 5 · Delivery | `/order/delivery` | `app/order/(steps)/delivery/page.tsx`, `components/order/OptionRow.tsx` | delete `components/order/OrderSummary.tsx` (old window/address picker) |
| 6 · Review & pay | `/order/review` | `app/order/(steps)/review/page.tsx` | delete `app/checkout/page.tsx`, `components/checkout/ReviewCard.tsx`, `TotalsCard.tsx` |
| 7 · Success | `/order/success?orderId=` | `app/order/success/page.tsx` | delete `app/checkout/confirmation/page.tsx` |
| shared | | `components/order/SummaryCard.tsx` (title, rows, divider, total, children slot for CTA) | |

No other file imports the deleted ones (checked: only `app/order` and `app/checkout` import `components/order/*`,
`components/checkout/*` and `lib/pricing.ts`; `DateChip` and `presetCopy` have no other users). The executor should
still `grep` before each delete.

### Step guard (in the group layout, one place)

```
reachable =
  !planValid            → 0 (Plan)        planValid = dates.length > 0 && people.every(p => p.periods.length > 0)
  !allTracksFull        → 1 (Meals)
  !user                 → 3 (Account)     (Add-ons is optional, always reachable once meals are full)
  !address || !windows  → 4 (Delivery)
  else                  → 5 (Review)
```
If the current step index > `reachable`, `router.replace(STEPS[reachable].href)`. On `/order/account` with a user
present → replace with `/order/delivery`. The stepper marks steps `< current` as done (clickable links) and `> current` as upcoming.

Auth stays in memory (existing deliberate choice). After a reload the draft survives (D10) but the user is
signed out, so the guard sends them back to Account. That is acceptable.

---

## 2. State plan

### 2.1 Server state (fetched per page with the existing `useApi`, never copied into the store)

| Data | Endpoint | Used on |
|---|---|---|
| Presets | `GET /api/batch-presets` (filter `minPacksPerSlot === 1`) | Plan, summaries (discount %) |
| Company profile | `GET /api/company-profile` (`leadTimeDays`, `cutoffTime`) | Plan subtitle, Review fine print |
| Earliest start | `GET /api/scheduling/earliest-start` (`personal`, `office`) | Plan date `min` |
| Schedule | `POST /api/orders/preview-schedule` `{presetId,startDate}` → `deliveryDates` | Plan (result stored as `dates`) |
| Mains | `GET /api/menu?category=MAIN` (has `imageUrl`, `imageSrcSet`, `tags`) | Meals, Add-ons summary, Delivery, Review |
| Add-ons | `GET /api/addons` | Add-ons, Review |
| Addresses | `GET /api/me/addresses`, `POST /api/me/addresses` | Delivery, Review |
| Me | `GET /api/me` (`companyId` → office lead time) | Plan (when signed in) |

### 2.2 Client draft: `store/orderStore.ts` (full rewrite, zustand + `persist`, sessionStorage)

```ts
type Period = "LUNCH" | "DINNER";
type TrackKey = `${string}:${Period}`;            // `${personId}:${period}`

interface Person { id: string; label: string; periods: Period[] }   // label "Person 1"…

interface OrderDraft {
  presetId: string | null;
  startDate: string | null;          // yyyy-mm-dd, weekend snapped to Monday
  dates: string[];                   // from preview-schedule; length = plan days
  people: Person[];                  // default: [Person 1 with ["DINNER"]]? → see note
  picks: Record<TrackKey, (string | null)[]>;   // menuItemId per date index, length = dates.length
  sameAsFirst: Record<TrackKey, boolean>;       // only meaningful for non-first people
  addons: Record<string, string[]>;             // personId → addon ids, applied every delivery day
  deliveryAddressId: string | null;
  windows: Partial<Record<Period, DeliveryWindow>>;
  paymentMethod: "QRIS" | "BANK" | "CARD";      // UI only (D12)
}
```

Actions (each a few lines): `setPreset`, `setSchedule(startDate, dates)` (resizes every `picks` array, keeping
existing picks by index), `addPerson`, `removePerson`, `togglePeriod(personId, period)`, `addPick(track, menuItemId)`
(fills the first `null`), `clearPick(track, index)`, `fillRandom(track, pool)`, `setSameAsFirst(track, on)`,
`toggleAddon(personId, addonId)`, `clearAddons`, `setAddress`, `setWindow(period, w)`, `setPaymentMethod`, `reset`.

Default people: the design shows Person 1 and Person 2, both Dinner. Start with **one person, Dinner**
(`Add person` makes the second). The design's 2-person state is just a sample.

**Derived values** (pure functions in `lib/pricing.ts`, not stored):
- `tracks(people)`: one per (person, period), Person order then LUNCH before DINNER. Tab label `${label} · ${Lunch|Dinner}`.
- `firstPerson = people[0]`.
- `isMirrored(track)` = not Person 1, Person 1 has the same period, and `sameAsFirst[track] !== false` (default **on**, as in frame 2b).
- `effectivePicks(track)` = `isMirrored ? picks[firstPersonTrack] : picks[track]`. Read-time mirroring, no copy,
  so editing Person 1 updates every mirrored person.
- Switch **off** → copy Person 1's current picks into `picks[track]` as a starting point, then `sameAsFirst[track] = false`.
  Switch **on** → `sameAsFirst[track] = true` (own picks kept but ignored).
- `remaining` = Σ over non-mirrored tracks of empty days → "Pick N more".
- `estimate(draft, menuById, addonById, discountPercent)` → `{ mealCount, mealsMinor, addonsMinor, discountMinor, totalMinor }`
  where `discountMinor = floor(mealsMinor × pct / 100)` (D3) and `addonsMinor = Σ_person Σ_addon price × dates.length`.

**Add-ons per delivery day**: stored once per person (`addons[personId]`). At request time they are attached to
that person's **first** meal selection of each day (LUNCH if they have it, else DINNER). So "every delivery day"
means one per day, not one per meal. `SelectionAddon` stays per selection, as today.

### 2.3 Draft → API (`toCreateOrderRequests(draft)` in `lib/pricing.ts`)

For each period P that any person has (max 2), build one existing `CreateOrderRequest`:
```
{ mode: "SUBSCRIPTION", mealPeriod: P, presetId, deliveryAddressId, deliveryWindow: windows[P],
  deliverySlots: dates.map((d, i) => ({ deliveryDate: d,
    mealSelections: people.filter(has P).map(p => ({
      personLabel: p.label, quantity: 1, menuItemId: effectivePicks(p:P)[i],
      addonIds: firstPeriodOf(p) === P ? addons[p.id] ?? [] : [] })) })) }
```
Pay flow on the Review CTA: create all orders → if any create fails, `PATCH /orders/:id/cancel` the ones already
created and show the error → else `POST /orders/:id/pay` each → `reset()` → `router.push('/order/success?orderId=' + first.id)`.
(`ponytail:` comment: two sequential requests, no transaction across orders. Upgrade path is a multi-period order on
the server if partial failures ever show up.)

---

## 3. API gap analysis per frame

| Frame | Already supported | Missing | Backend change |
|---|---|---|---|
| 1 · Plan | presets (5/10/20 days, 5/10/15%), `preview-schedule` (skips weekends and holidays), `earliest-start`, `leadTimeDays` | Per-person meal period on one order: not possible (`Order.mealPeriod` is single) | **None**: split into 2 orders (D2) |
| 2 · Meals | 40 mains with price, images, tags, cuisine; any main on any day (validation doesn't check the weekly menu) | Protein categories for the chips | **Data only**: protein tags in `menu.json` (D5) |
| 2b · Same as Person 1 | n/a (pure client state) | none | none |
| 3 · Add-ons | `GET /addons` (Extra Egg 6.000, Extra Rice 8.000, Dessert Cup 10.000; matches the design's Sides) | Drinks; add-on images | **Data only**: 4 `DRINK` add-ons in `sample-data.json` (D4). Images: none (placeholders, D14) |
| 4 · Account | `POST /auth/register`, `POST /auth/login`, JWT | Email-exists lookup; Google OAuth | **Small**: `POST /auth/check-email` (D7). Google: out of scope (D6) |
| 4b · New member | register with name/email/password (min 8) | Phone/WhatsApp | **Small**: `User.phone String?` + migration + DTO (D9) |
| 5 · Delivery | `GET/POST /me/addresses` (company or personal scope), free-text delivery window (not validated) | Lunch window copy; real geocoding for new addresses | None. New addresses reuse the Jakarta default lat/lng already used by `SavedAddresses` |
| 6 · Review & pay | `POST /orders` (validates lead time, items, address ownership; prices on the server), `POST /orders/:id/pay` (stub → CONFIRMED), `PATCH /orders/:id/cancel` | Meals-only discount; payment method field | **Small**: `PricingService` discount base (D3). Payment method: none (D12) |
| 7 · Success | `GET /orders/:id` (slots, window, mealPeriod) | none | none |

### 3.1 Minimal backend change list (all in `katerine-api/`)

| ID | Change | Files | Size |
|---|---|---|---|
| B1 | `POST /api/auth/check-email` `{email}` → `{ exists: boolean }` (public, `@IsEmail()` DTO) | `src/auth/dto/check-email.dto.ts` (new), `src/auth/auth.controller.ts`, `src/auth/auth.service.ts`, `src/auth/auth.service.spec.ts` (+1 test) | ~25 lines |
| B2 | `phone String?` on `User`; `@IsOptional() @IsString() @MaxLength(20) phone?` in `CreateUserDto`; `register()` writes it | `prisma/schema.prisma`, `prisma/migrations/<ts>_user_phone/migration.sql` (`ALTER TABLE "User" ADD COLUMN "phone" TEXT;`), `src/auth/dto/create-user-dto.ts`, `src/auth/auth.service.ts` | ~8 lines + migration |
| B3 | Discount on meals only: `discountMinor = floor(mealsSubtotal × pct / 100)` where `mealsSubtotal = Σ menuItemPriceMinor × quantity` over active slots; subtotal and total unchanged otherwise | `src/orders/pricing.service.ts`, `src/orders/pricing.service.spec.ts` (+1 test "discount excludes add-ons") | ~10 lines. Existing orders keep their stored totals; re-seeded demo orders shift by a few rupiah |
| B4 | Seed data: 4 drink add-ons; protein tags on mains | `sample-data.json` (`addon_iced_lemon_tea` 1200000, `addon_orange_juice` 1800000, `addon_mineral_water` 600000, `addon_jasmine_tea` 1000000, all `category: "DRINK"`), `prisma/seed-data/menu.json` (tags per §4.3) | data only; `npm run seed` (upserts update `tags` and `category`) |

No change is needed to orders, scheduling or the addresses modules.

Security note on B1: it confirms whether an email is registered. `POST /auth/register` already does the same (409
"Email already registered"), so no new information is exposed. There is no rate limiting on any auth route
(`@nestjs/throttler` not installed). That is out of scope here, but worth a ticket.

---

## 4. Details the executor needs

### 4.1 Auth reality (checked in code)

- `/auth` page: email + password, Log in / Register toggle, session kept **in memory** (zustand, no persist), so a reload signs out.
- API: `POST /api/auth/register` `{email, password (min 8), name, companyName?}` (409 on duplicate),
  `POST /api/auth/login`, `GET /api/me`. JWT bearer. **No Google OAuth, no magic link, no phone column,
  no email-exists endpoint, no rate limiting.**
- Design elements with no backend today:
  - `Continue with Google`: hide it, and the divider (D6).
  - `WhatsApp number`: needs B2.
  - `No account for … yet.`: needs B1.
  - Existing-account password step: not designed (D8).
- No magic-link copy exists in the design (none of the 173 strings mention it).

### 4.2 Existing tokens and components vs the design (reuse unless noted)

| Item | Design | Existing | Action |
|---|---|---|---|
| Container | 1192 content | `Container` default = 1240 − 48 = 1192 ✓ | reuse, `py-9` |
| Card radius | 14 | `rounded-card` 18 | add `--radius-panel: 14px`; export `Panel` from `components/ui/Card.tsx` (`rounded-panel border border-line bg-surface`) (D16) |
| Segmented | track r10 `#efede7`, seg r8, 13px, active has border, no shadow | `SegmentedControl` r12/r9, 13.5px, active `shadow-raised` | reuse as is (small deviation, accepted). Do not fork |
| Chips | 34 tall, idle text `#232625`, active text white | `PillTab` 36 tall, idle `text-ink-soft`, active `text-canvas` | reuse `PillTab` (near enough) |
| Primary button | 41 tall, px 22, 14px | `Button size="md"` (44, px 20, 14px) | reuse `md`; full width via `w-full` |
| Secondary button | border `#e6e3dc` | `variant="secondary"` uses `line-strong` | reuse (1-step deviation) |
| Disabled button | ~0.5 opacity look | Button disabled = sunken bg, muted text | reuse |
| Input | 43 tall, border `#e6e3dc`, px 14 | `TextInput` 44, `line-strong`, px 12 | reuse |
| Label | 12.5 / 600 / `ink` | `Label` 13 / 600 / `ink-soft` | reuse, pass `className="text-[12.5px] text-ink"` |
| Text colours | `#5f6461`, `#efede7`, `#b9b6ae`, `#e5ece8` | `ink-muted`, `surface-sunken`, `line-hover`, `brand-tint` | use the nearest tokens, no new colours |
| H1 | PJS 800 30 / 37.8, ls 0 | base `h1` 30px, lh 1.15, ls −0.025em | reuse base `h1` (accept) |
| Avatar | 34, brand-tint, brand initials | `Avatar size={34}` ✓ | reuse (Header already does) |
| Photo / placeholder | 192×128 r10 | `Photo` + `ImagePlaceholder` | reuse; placeholder `className="rounded-[10px]"` |
| Icons | plus, ×, check, search | `Icon` has plus/close/check, **no search** | add `search` path to `Icon.tsx` |
| Header | `Sign in` in ink; wordmark 700; no Sign out | "Log in" in brand; wordmark 800; Sign out button | change copy and colour, weight to 700; keep Sign out (design has no logout anywhere) |
| Footer | 2 items | 3 items | keep (D15) |
| Switch | 42×24 pill | none | inline `<button role="switch" aria-checked>` in the Meals page (one use) |
| Radio option | 66-tall card | none | `components/order/OptionRow.tsx` wrapping a visually hidden native `<input type="radio">` (keyboard and a11y for free) |

### 4.3 Proposed protein tags for the 40 mains (D5) **[USER] to sign off**

- `Chicken`: m1, w1, m3, c1, c3, j3, m8, m9, w6, c7, j5, j7, m13, m11, m14, m7
- `Beef`: m2, w2, j2, c2, w4, j4, c6, m10, w8, w3, w9
- `Seafood`: j1, m5, w5, c5, c4, c8, m12
- `Salad`: w1, m4, j6, j7, w7 (Grilled Chicken & Greens, Gado-Gado, Poke, Soba Salad, Chickpea bowl)
- `Vegetarian` chip filters the existing `Veg` tag (m4, m6, w7, j6, m16).
- Untagged except All: m15 Gulai Kambing (goat).

### 4.4 Formatting (add to `lib/format.ts`; reuse `toUtcParts`)

| Helper | Output | Used in |
|---|---|---|
| `formatDayShort(d)` | `Mon 4` | tray, review table |
| `formatDayMonth(d)` | `Mon 4 Jan` | 2b list, success |
| `formatLongDate(d)` | `Mon, 4 Jan 2027` | not needed if the native date input is used (its display is browser-owned) |
| `formatDateRange(a, b)` | `Mon 4 – Fri 8 Jan` (same month), `Mon 28 Dec – Fri 8 Jan` otherwise | Delivery summary |
| `formatWeekday(d)` | `Monday` | Meals subtitle |
| money | `formatCurrency` exists: `Rp 45.000` ✓; discount = `"−" + formatCurrency(x)` with U+2212 | summaries |

The "Starts" field: a native `<input type="date">` styled as the 220×43 field (`min` = earliest start, `onChange` snaps
the weekend to Monday with the existing `snapWeekendToMonday`, then calls `preview-schedule`). Its text format is
browser-owned, so it won't read exactly `Mon, 4 Jan 2027`. Accepted, because a custom date picker isn't worth building.

### 4.5 Delivery windows (constant in the Delivery page)

```
DINNER: 17:00–17:30 "Most popular", 17:30–18:00 "Later"        (design)
LUNCH:  11:00–11:45 "Most popular", 12:00–12:45 "Later"        (current app's lunch windows; copy improvised) [USER]
```
Card title `Dinner window` / `Lunch window`. Pre-select the first option of each period.

---

## 5. Photos decision (D14)

| Place in design | Design shows | Decision |
|---|---|---|
| Meals dish cards (frame 2) | tinted placeholder blocks (8 tints) | **Use real photos**: `Photo` with `item.imageUrl`/`imageSrcSet`, `imgClassName="scale-[1.15]"` (same crop as `MenuCard`), `sizes="(min-width:1024px) 192px, 45vw"`, fallback `ImagePlaceholder` with the existing tone rotation. Keep the badge overlaid top-right (absolute) |
| Add-on cards (frame 3) | tinted placeholders (7 tints) | **Keep placeholders**: `Addon` has no `imagePath`. Later option: add `Addon.imagePath` (the global image interceptor already turns any `imagePath` into `imageUrl`/`imageSrcSet`) and point drinks at the existing drink photos. Not now |
| Day tray, 2b list, review table, success | text only | no photos |
| Kitchen / office-lunch site photos | not used anywhere in these frames | not used |

---

## 6. Implementation checklist (one Sonnet 5.5 executor pass)

Rules for the executor: follow `FIGMA-SPEC.md` for every px/colour/copy; reuse §4.2 components; no new dependencies;
`"use client"` pages using `useApi` like the current ones; run the verification at the end of each step and stop if it fails.
The API dev server runs on :3000, so run the web dev server on another port (e.g. `npm run dev -- -p 3001`).
`next.config.ts` proxies `/api` to `API_URL` (default `http://localhost:3000`).

### Step 1: Backend (B1 to B4)
Files: `katerine-api/src/auth/dto/check-email.dto.ts` (new), `src/auth/auth.controller.ts`, `src/auth/auth.service.ts`,
`src/auth/auth.service.spec.ts`, `src/auth/dto/create-user-dto.ts`, `prisma/schema.prisma`,
`prisma/migrations/<timestamp>_user_phone/migration.sql` (new), `src/orders/pricing.service.ts`,
`src/orders/pricing.service.spec.ts`, `sample-data.json`, `prisma/seed-data/menu.json`.
Verify:
```bash
cd katerine-api
npx prisma migrate dev --name user_phone      # or apply the hand-written migration
npm test -- pricing auth menu                 # pricing spec has the new meals-only discount case
npm run seed
curl -s localhost:3000/api/addons | jq '.data[] | {name, category, priceMinor}'      # 7 rows, 4 DRINK
curl -s 'localhost:3000/api/menu?category=MAIN' | jq '.data | length, (.[0] | {name, tags, imageUrl})'   # 40, protein tag, url
curl -s -X POST localhost:3000/api/auth/check-email -H 'Content-Type: application/json' \
  -d '{"email":"nobody-xyz@example.com"}' | jq '.data'                               # {"exists": false}
```

### Step 2: Web foundations
Files: `katerine-web/app/globals.css` (+`--radius-panel: 14px`), `components/ui/Card.tsx` (+`Panel`),
`components/ui/Icon.tsx` (+`search`), `lib/format.ts` (§4.4 helpers), `lib/types.ts`
(`RegisterRequest.phone?`, `MealPeriod` already exists, `CreateOrderRequest.mealPeriod` already exists),
`lib/api/auth.ts` (+`checkEmail(email)` → `{exists}`, anonymous), `components/account/SavedAddresses.tsx`
(export its default city/lat/lng/postal constants for reuse).

### Step 3: Draft store + pricing
Files: `store/orderStore.ts` (rewrite per §2.2, `persist` + `createJSONStorage(() => sessionStorage)`, `skipHydration: true`),
`lib/pricing.ts` (rewrite: `tracks`, `effectivePicks`, `remaining`, `estimate`, `toCreateOrderRequests`).
Delete: `app/order/page.tsx`, `app/checkout/page.tsx`, `app/checkout/confirmation/page.tsx`,
`components/order/{BulkCard,OrderSummary,PersonRow,SkippedSlotCard,SlotCard,SlotList,StartDateCard,WeekendSeparator}.tsx`,
`components/checkout/{ReviewCard,TotalsCard}.tsx`, `components/ui/DateChip.tsx`, `lib/presetCopy.ts`.

### Step 4: Shell
Files: `components/order/Stepper.tsx` (6 steps, states per spec §1.3, done steps are `<Link>`s, horizontal scroll below `sm`),
`app/order/(steps)/layout.tsx` (`Container` `py-9 flex flex-col gap-5`; call `useOrderStore.persist.rehydrate()` in an
effect and render nothing until hydrated, to avoid a hydration mismatch; step guard §1), `components/order/SummaryCard.tsx`,
`components/order/OptionRow.tsx`, `components/order/DishCard.tsx` (spec §1.5; props: name, price, photo src/srcSet or tone,
count, onAdd, disabled), `components/layout/Header.tsx` (`Sign in`, `text-ink`, wordmark `font-bold`).

### Step 5: Plan (`app/order/(steps)/page.tsx`)
Length = `SegmentedControl` over filtered presets, label `${workingDays} days · ${discountPercent}% off`; Starts = native date;
person rows with two `PillTab` chips; `Remove` from row 2; `Add person`; summary card with CTA `Choose meals`
(disabled until the schedule exists and every person has a period). Subtitle uses `profile.leadTimeDays`.

### Step 6: Meals (`app/order/(steps)/meals/page.tsx`)
Track tabs (`SegmentedControl`); switch on non-first tracks; mirrored → 2b list + per-person summary;
own → search (client filter by name), `Choose for me`, chips (`All` + tags §4.3), `DishCard` grid with real photos, day tray,
`Pick N more` (disabled) / `Next: add-ons` (primary, when `remaining === 0`). Titles per spec §3 and §4.

### Step 7: Add-ons (`app/order/(steps)/add-ons/page.tsx`)
Person tabs; `Drinks` (category `DRINK`) / `Sides` (rest) grids with placeholders; toggle on +; summary `Your plan`
with `Continue` and `Skip add-ons` (clears add-ons). Next: `/order/account` (the guard forwards signed-in users to Delivery).

### Step 8: Account (`app/order/(steps)/account/page.tsx`)
Local state `"email" | "new" | "existing"`. Email → `checkEmail` → `new` (4b: name, WhatsApp → `phone`, password, register)
or `existing` (D8: password, login). On success `setSession` → `/order/delivery`. Google button hidden (D6).

### Step 9: Delivery (`app/order/(steps)/delivery/page.tsx`)
Addresses as `OptionRow`s (default the `isDefault` one); `Add address` → inline label + line1 form → `createAddress`
with the exported defaults → refetch and select it. Open the form by default if there are no addresses.
One window card per period in use (§4.5). Summary `{days}-day {dinner|lunch} plan` (`{days}-day plan` if mixed), CTA `Review order`.

### Step 10: Review & pay (`app/order/(steps)/review/page.tsx`)
Table (columns = tracks, labelled `Person N` when there is a single period, `Person N · Lunch` when mixed), add-on rows,
`Edit meals` → `/order/meals`; deliver-to card with `Change` → `/order/delivery`; `Pay with` options (store only);
summary with meals-only discount row `{days}-day discount (meals)` / `−Rp …`; CTA `Pay {total}`; fine print
`Skip or swap until {cutoffTime} the day before.` (office users: "the working day before", matching `formatEditDeadline`'s
rule). Pay flow per §2.3, with a busy state on the button and an inline error under it.

### Step 11: Success (`app/order/success/page.tsx`)
`Suspense` + `useSearchParams` → `getOrder(orderId)`; first non-skipped slot → `First {dinner|lunch}: {Mon 4 Jan}, {start}–{end}`;
`setTimeout(() => router.push('/account/orders'), 4000)` with cleanup; CTA `Go to My orders`.

### Step 12: Final verification
```bash
cd katerine-web && npm run lint && npm run build          # must pass with no type errors
grep -rn "components/checkout\|/checkout\|StartDateCard\|DateChip\|presetCopy" app components lib store   # expect nothing
```
Manual pass in the browser (web on :3001, API on :3000): new user, 2 people, Dinner, 5 days → pick 5 for Person 1,
Person 2 mirrored → add Iced Lemon Tea for Person 1 → new account with WhatsApp → add address → review shows
`5-day discount (meals)` = 5% of meals only → Pay → success → auto-redirect to My orders. Then confirm the server agrees:
```bash
TOKEN=...   # from the browser session or a curl login
curl -s localhost:3000/api/orders -H "Authorization: Bearer $TOKEN" \
  | jq '.data[0] | {status, mealPeriod, subtotalMinor, discountMinor, totalMinor}'   # CONFIRMED, DINNER, totals = UI
```
Repeat once with Person 2 on Lunch to check that two orders are created and both are CONFIRMED.

---

## 7. File count estimate

| Area | Create | Modify | Delete |
|---|---|---|---|
| katerine-api | 2 (DTO, migration) | 9 | 0 |
| katerine-web routes | 8 | 0 | 3 |
| katerine-web components | 4 (Stepper, DishCard, SummaryCard, OptionRow) | 5 (Card, Icon, Header, SavedAddresses, globals.css) | 11 (8 order, 2 checkout, DateChip) |
| katerine-web lib/store | 0 | 5 (orderStore, pricing, format, types, api/auth) | 1 (presetCopy) |
| **Total** | **14** | **19** | **15** → ~48 file touches |

---

## 8. Top risks

1. **Split orders for mixed lunch/dinner (D2)**: two creates and two pays with no cross-order transaction. Mitigation:
   create both before paying, cancel on create failure. A pay failure after the first succeeds leaves one
   PENDING order (visible in My orders).
2. **Client estimate vs server total**: the "Pay Rp X" label is a client estimate. It only matches if B3 ships with the
   web change. If B3 is rejected, the Review must change to discount the whole subtotal and the copy loses "(meals)".
3. **Hydration with persisted draft (D10)**: sessionStorage state differs from SSR HTML. Must use `skipHydration` +
   `rehydrate()` + a hydrated gate in the layout, or React will log hydration errors and the guard may redirect on stale state.
4. **Office lead time**: Plan uses the personal earliest start until the user signs in (step 4). An office user
   can pick a date the server rejects at Pay. Mitigation: show the server's 400 message on Review with a link back to Plan.
5. **Undesigned states** (existing-account login, lunch windows, add-address form, switch off, empty/error/loading,
   mobile) are improvised. Expect a design review round on these.

---

## 9. Out of scope / needs user decision

**Needs a decision (defaults are applied if no answer):**
- D3 meals-only discount (backend pricing change) vs whole-subtotal discount (copy change).
- D5 protein-tag mapping in §4.3 (or swap the chips for cuisines: Indonesian/Western/Japanese/Chinese).
- D8 copy for the existing-account step ("Welcome back" / "Sign in and continue").
- D9 store the WhatsApp number (migration) vs drop the field.
- D15 keep or remove the footer AI-photo disclaimer.
- §4.5 lunch window times and labels.
- D2: if two orders per checkout is unacceptable, the alternative is one meal period per plan (chips become a
  plan-level choice). That is less code, but it deviates from the per-person chips.

**Out of scope for this pass:**
- Google sign-in (needs an OAuth app, a passport-google strategy, a callback route and account linking: a medium-size backend ticket).
- Real payments (QRIS / VA / card via Midtrans or similar); the payment method is not persisted.
- Add-on photos (`Addon.imagePath` migration).
- Rate limiting on auth routes.
- Choosing a specific day for a pick (clicking a tray row), add-on quantities above 1, per-day add-ons.
- Address geocoding (new addresses use the kitchen-area default coordinates, as `SavedAddresses` does today).
- Mobile and tablet layouts beyond the simple stacking described in the spec.
