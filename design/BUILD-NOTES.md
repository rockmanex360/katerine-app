# KAT-65 build notes

All 12 checklist steps of BUILD-PLAN §6 are done, with every §0 default (D1–D16) applied. Nothing is committed.

## Changes per step

1. **Backend (B1–B4)**
   - `POST /api/auth/check-email` returns `{exists}`: new `check-email.dto.ts`, controller, service, +1 spec.
   - `User.phone String?`: schema, migration `20261227090000_user_phone`, `CreateUserDto.phone` (`@MaxLength(20)`), written by `register`.
   - `PricingService`: the discount applies to the whole subtotal, add-ons included (this started as meals-only and was changed in review). The spec asserts the add-on part is discounted.
   - Seed data: 4 `DRINK` add-ons in `sample-data.json`. Protein tags on 37 mains in `menu.json`, per §4.3 as written. `m7`, `m11` and `m14` are tagged Chicken per the plan even though the dishes are ambiguous. `Veg` is untouched. `m15` has no protein tag.
2. **Foundations**
   - `--radius-panel`, `Panel`, the `search` icon, format helpers (`formatDayShort`, `formatDayMonth`, `formatWeekday`, `formatDateRange`, `formatDiscount`).
   - `RegisterRequest.phone`, `checkEmail()`, and `SavedAddresses` now exports its default city/lat/lng/postal constants.
3. **Store and pricing**
   - `orderStore` is rewritten: zustand `persist`, sessionStorage, `skipHydration`.
   - `lib/pricing.ts` is rewritten: `tracks`, `effectivePicks`, `mirrorSource`, `remaining`, `estimate`, `trackTotal`, `toCreateOrderRequests`.
   - Deleted 15 files: the old order and checkout pages and components, `DateChip`, `presetCopy`.
4. **Shell**
   - `Stepper`, `SummaryCard`, `OptionRow`, `DishCard`.
   - `(steps)/layout.tsx` holds the hydration gate and the step guard. The Account step is locked (not a link) once signed in.
   - Header: "Sign in" in ink, wordmark weight 700.
5. **Plan**, 6. **Meals** (including the mirrored 2b view and the Same-as-Person-1 switch), 7. **Add-ons**, 8. **Account**, 9. **Delivery**, 10. **Review & pay**, 11. **Success**: all built as specified.

## Deviations from the plan

- **Discount percent in the draft.** The draft stores `discountPercent` (set by `setPreset`) instead of re-fetching presets on every page. The `start` of a plan is still validated server-side.
- **Draft reset on the success page.** `reset()` runs on mount of `/order/success`, not on Pay. Resetting on Pay made the step guard bounce the user to Plan mid-navigation.
- **Add-ons row hidden when 0.** The Review "Add-ons" summary row is hidden when the add-ons total is 0. The discount row is also hidden when 0.
- **Pay retry.** Review keeps the created orders in a ref, so a retry after a failed payment doesn't create duplicate orders. The ref is lost on a reload, which leaves the orders PENDING in My orders.
- **No "change email" link on Account stage 2/3.** The plan only said "recommend". Nothing outside the design's copy was added. A reload resets the stage.
- **Address form copy.** Fields are "Label" and "Address", and the button is "Add address". This copy is improvised, as the plan allows for undesigned states.
- **Lint workaround.** The Plan page initialises the schedule with an inline promise chain rather than the shared `build()`, to satisfy `react-hooks/set-state-in-effect`.

## Bug found and fixed during the smoke run

The pre-selected delivery window carried its `note` field into the store, and the API rejected it (`deliveryWindow.property note should not exist`). It now stores only `{start, end}`.

## Verification

- **API**
  - `npm run build` passes. `npx jest`: 26 suites, 266 tests, all pass.
  - `npx prisma migrate deploy` applied `20261227090000_user_phone`. `npm run seed` ran.
- **Web**
  - `npm run build` passes clean. `npm run lint` passes with no warnings.
- **API smoke (curl, :3000)**
  - `check-email` returns `false` for an unknown email and `true` after register.
  - Register accepts `phone`.
  - `/api/addons` returns 7 rows, 4 of them `DRINK`.
  - `/api/menu?category=MAIN` returns 40 mains with protein tags and image URLs.
- **Web smoke (built app on :3100, then killed)**
  - `/order`, `/meals`, `/add-ons`, `/account`, `/delivery`, `/review`, `/success` all return 200.
  - SSR HTML only shows "Loading…", because of the hydration gate. The h1 copy was verified in a real browser instead.
  - Playwright-core in `/tmp`, so not in the repo. Full flow: new user, 2 people, add-on, register with phone, add address, Pay, success, auto-redirect to My orders.
  - A deep link with no draft redirects to `/order`. No console errors in any run.
- **Server totals match the UI.**
  - Mixed lunch+dinner run: two orders, both CONFIRMED.
  - UI: meals Rp 470.000, add-ons Rp 60.000, discount −Rp 23.500, total Rp 506.500.
  - Server: subtotal 53.000.000 minor, discount 2.350.000 minor, total 50.650.000 minor. These are the same amounts, summed across both orders.
- **Copy check** (design start date 2027-01-04): 173 expected strings, 156 found.
  - Present on the route: all Plan, Meals, Add-ons, Account, Delivery, Review and Success strings, including the placeholders.
  - Intentionally or structurally missing:
    - `Continue with Google` (D6).
    - `Mon, 4 Jan 2027` (native date input, browser-owned format).
    - `Grilled Chicken & Greens` (the API name is "Grilled Chicken, Quinoa & Greens").
    - `Office`, `Menara Arka…` and the `Home · …, Jakarta Selatan` strings (sample addresses).
    - The totals `Rp 156.000`, `Rp 255.000`, `Rp 469.000`, `Rp 529.000`, `Rp 505.550`, `−Rp 23.450` and `Pick 2 more` / `3 of 5 meals` (depend on the sample picks).
    - `No account for sari@example.com yet.` (the email is dynamic).

## Unknown or left out

- Hover, focus, disabled and off-switch colours are not in the design. Existing tokens were used.
- Mobile and tablet layouts are simple stacking, as the plan says.
- Google sign-in, real payments, add-on photos, auth rate limiting: out of scope (§9).
- The 4 new drinks have no photos (tinted placeholders).
- A client estimate can differ from the server by under one minor unit when two orders each floor their discount.
- Plan tab labels use the preset's `workingDays`, so they follow the seed data.

## Review fixes

Second pass for `REVIEW-KAT65.md`. All 11 items are applied.

1. **Address auto-select:** the delivery page takes `retry` from `useApi(getMyAddresses)` and calls it after `createAddress`, so `data` is cleared and the pre-select effect waits for the list that contains the new address. The `reload` state is removed.
2. **Partial payment:** option (a). The draft now has `placed[period] = { orderId, sig, paid }` (persisted in sessionStorage, cleared by `reset()`). Pay skips paid periods, reuses an unpaid order when its request is unchanged, and cancels and recreates it when the `sig` (JSON of the request) differs. This replaces the old `useRef` pair and the cancel-on-create-failure step. Orders created before a later failure are kept and reused on the next try. Deviation: a period that was already paid is never recreated, even if the user then changed the plan.
3. **Plan length vs schedule:** `build()` takes the preset and calls `setPreset` + `setSchedule` together after `previewSchedule` succeeds. A `buildId` ref drops stale responses and stale errors. The server now validates the slot count against the preset's day count and `minPacksPerSlot`.
4. **Back from Delivery:** Add-ons pushes `/order/delivery` when signed in, else `/order/account`. Account uses `router.replace` after login or register.
5. **Wrong email:** `Use a different email` (improvised copy) shows when `stage !== "email"`. It resets the stage and clears the password and the error.
6. **Stale draft:** the Plan early return also needs `startDate >= minDate`, so an outdated draft is rebuilt from `minDate`.
7. **Pricing (B3):** no code change. Existing orders keep their stored totals until a slot is skipped or edited. The recalculation uses the current rules (discount on the whole subtotal, add-ons included), so the total can differ from the stored one. Say in the PR description that the discount covers the whole subtotal including add-ons, and don't claim stored totals are frozen.
8. **Success page:** `reset()` runs only once the order has loaded. The redirect timer is unchanged.
9. **a11y:** Plan rows have `role="group"` with `aria-label={label}`, and the Remove button has `aria-label="Remove <label>"`. Account puts `autoFocus` on the first field of each stage (Email, Full name, Password for existing users).
10. **DishCard:** padding is now `p-1.5`.
11. **Dead code removed:** `datesBetween` and `formatSkippedRange` in `lib/format.ts`, and the `checkout` gate message in `app/auth/page.tsx`.

Verification: API `npm run build` OK and `npx jest` 266/266; web `npm run build` and `npm run lint` clean. No browser run: Playwright isn't installed in the repo.

### Add-on minus button (Irvan request 2026-12-26)

- `DishCard` takes an optional `onRemove`. When `count > 0 && onRemove`, it shows a 7x7 round minus button (`aria-label`/`title` "Remove <name>") to the left of the plus.
- `Icon` gets a `minus` path (`M5 12h14`), the same stroke style as `plus`.
- `/order/add-ons`: `onRemove` is passed only for selected add-ons. The plus only toggles ON, so it never removes silently. `addLabel` is always "Add <name>".
- The Meals picker doesn't pass `onRemove`, so it renders as before. Store logic is untouched.
- Verification: web `npm run build` and `npm run lint` both clean. No browser run, and no servers were started.

## Payment pending page and persistent session (Irvan request 2026-12-26)

**Payment pending page**
- New `/order/payment` (`app/order/payment/page.tsx`), outside the `(steps)` group like `/order/success`: no stepper, same shell and Container/Panel tokens. Query: `?orderIds=a,b` (always a comma list, one id for a single period).
- `/order/review` Pay now only creates, reuses or cancels-and-recreates the PENDING_PAYMENT order(s) (same `placed`/`sig` logic) and then pushes to `/order/payment`. It no longer calls `payOrder`. If every period is already paid it goes straight to `/order/success`. The error fallback copy is now "Couldn't place your order. Try again."
- The payment page loads the orders with `getOrder`, shows total (sum of `totalMinor`), the method from the draft (QRIS / Bank transfer / Card), the order reference ids, and a visual 2:00 countdown (mm:ss). Nothing is polled.
- "Complete payment" (with a "Stub: ..." hint) calls `payOrder` for each non-CONFIRMED order in sequence, marks `placed[period].paid`, then goes to `/order/success?orderId=<first>`. Errors show inline and the button is disabled while busy.
- At 0:00 the heading becomes "Payment time is up." with a "Back to review" button; the Complete button is hidden. The orders stay PENDING_PAYMENT, and Pay on Review reuses them.
- No ids or load failure: `router.replace("/order/review")` (which bounces to `/order` when there is no draft). Orders already CONFIRMED (reload after paying): straight to `/order/success`.
- Countdown restarts on reload (visual only, the server has no payment expiry).
- No API change: `POST /orders` returns PENDING_PAYMENT and `POST /orders/:id/pay` moves it to CONFIRMED, which is all this needs.

**Persistent session**
- `store/authStore.ts` uses zustand `persist` (localStorage key `katerine-auth`, only `token` and `user`) with `skipHydration`. `components/layout/AuthHydrator.tsx` (mounted in the root layout) rehydrates after mount so server and client first renders match, then sets `hydrated`. `logout()` clears the state and persist writes it out.
- `useRequireAuth` and the `(steps)` layout wait for `hydrated`, so a reload on `/account/orders` or a protected order step no longer bounces to `/auth`.
- Known ceiling: token in localStorage is readable by XSS; an httpOnly cookie would be the upgrade.
- **Copy deviation from Figma:** the auth footnote "Session is kept in memory, not localStorage." is now "You stay signed in on this device." (it was no longer true).
- Auth inputs now opt out of browser autofill (Irvan request 2026-12-26).

**Verification:** web `npm run build` and `npm run lint` clean (`/order/payment` is in the route list). No browser run and no servers started.

## Later fixes (shipped)

- **Session and 401:** `apiFetch` signs out on a 401 only when the request carried the still-current token, and clears the order draft in the same place (`lib/api/client.ts`), as the Header's Sign out does.
- **Payment retry:** `placed[period] = { orderId, sig, paid }` is reused or cancelled and recreated on retry; paid periods are never recreated.
- **Server validation:** the preset day count and `minPacksPerSlot` are checked server-side.
- **QA round-1 fixes M1, M2, M4 and M6** are shipped.

## Menu macros (KAT-66)

- `MenuItem` gained `caloriesKcal`, `proteinG`, `carbsG`, `fatG` (Int, per portion). Migration `20261228000000_menu_macros` adds them NOT NULL DEFAULT 0 (the Prisma schema carries the same `@default(0)`, so admin create keeps working without them).
- `seed-data/menu.json`: all 75 items carry AI-estimated values; `kcal` = 4p + 4c + 9f rounded to 5 (teas/infused water hand-set to 2–10 kcal). `seed.ts` writes them on upsert. `menu.spec.ts` asserts integers, sane ranges and ±15 % energy consistency (10 kcal floor for near-zero drinks).
- API: the menu endpoints return whole rows, so the four fields appear with no service change. Admin create/update DTOs do **not** accept them yet (admin cannot edit macros).
- Web: `MenuItem` type + one muted 12.5px line on `MenuCard` (hidden when `caloriesKcal` is 0).
- **Verification:** `migrate deploy`, `seed`, `nest build` OK; jest 26 suites / 263 tests pass; `GET /api/menu` → 75 items, 75 with kcal > 0; kcal ranges MAIN 480–740, SIDE 55–240, DRINK 2–335; web build and lint clean.

**Macro pills inside the photo (Irvan request 2026-12-26)**
- The muted macro line under `MenuCard` is gone; macros now sit in the photo as a glass-pill stack at the top-left (`absolute top-2.5 left-2.5`).
- Pills: `${kcal} kcal` (bg-white/85), then `g protein` and `g carbs` (bg-white/70) only when > 0; fat is not shown. No overlay when `caloriesKcal` is 0.
- The photo and its `ImagePlaceholder` fallback now share a `relative` wrapper, so the overlay works for both.
- Pills are `pointer-events-none` and `aria-hidden`; one `sr-only` span carries "650 kcal, 30 g protein, 60 g carbs".
- Only `MenuCard.tsx` changed; filters, order flow and API are untouched.
