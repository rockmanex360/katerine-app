# KAT-65 review: Order flow v2

Reviewer: Opus 5.5. Scope: the uncommitted working tree on `KAT-65-order-flow-v2` (tracked diff plus every new file under
`katerine-web/` and `katerine-api/`), checked against `FIGMA-SPEC.md`, `BUILD-PLAN.md` and `BUILD-NOTES.md`.
I only read code and ran greps. I didn't build, test or run anything.

## Verdict: APPROVE WITH FIXES

Every step in the BUILD-PLAN §6 checklist is in the code:
- the route group with its layout, the stepper, the step guard and the hydration gate
- the sessionStorage-persisted store
- `toCreateOrderRequests` and the meals-only estimate
- the mirrored view and the `role="switch"` toggle
- add-ons, the email-first account step with phone, delivery, review and pay, and the success page
- B1–B4 on the backend

All 15 deleted files are gone and nothing still imports or links to them (grepped). Copy matches `COPY-EXPECTED.json`. Every
static string is verbatim, including U+00B7, U+2019, U+2013 and U+2212. Every string that isn't found is either dynamic or
sample data, as BUILD-NOTES says. The design follows the spec closely, and the deviations are the ones the plan accepted.

Fix #1 before merging: it can send a delivery to the wrong address. Fix #2–#5 in the same pass. They're all small.

| Severity | Count |
|---|---|
| BLOCKER | 1 |
| SHOULD-FIX | 4 |
| NIT | 6 |

---

## Findings

### 1. BLOCKER: a newly added address is replaced by the default address straight away
`katerine-web/app/order/(steps)/delivery/page.tsx:50-55`, `:90-91`

`saveAddress` calls `setAddress(created.id)` and then bumps `reload`. `useApi` keeps the old `data` while it refetches
(`lib/useApi.ts`: it never resets the state when its deps change). So the pre-select effect runs against the **old** list, doesn't
find `created.id`, and calls `setAddress(default)`. When the fresh list arrives, the default address is still selected. A user
who already has addresses adds "Office", sees "Home" selected, and the order goes to Home unless they spot it on Review.
The executor's Playwright run used a brand-new user with no addresses, so it never hit this path.

**Fix:** take `retry` from `useApi(getMyAddresses)` and call it instead of `setReload`. `retry` clears `data` to null, so the effect
returns early until the new list (which includes `created.id`) loads. Then delete the `reload` state.

### 2. SHOULD-FIX: after a partial payment failure, retrying can create a duplicate, already-paid order
`katerine-web/app/order/(steps)/review/page.tsx:46-47`, `:64-89`, `:181-185`

Take a mixed lunch and dinner order. Order 1 is created and paid (CONFIRMED). Paying order 2 fails, and the error shows
**"Back to plan"**. Clicking it, or any navigation or reload, unmounts the page and drops `created` and `paid`. The next Pay then
creates **both** orders again, so the user ends up with two lunch orders, and an unpaid PENDING order is left behind. The ref only
covers retrying without leaving the page. BUILD-NOTES "Pay retry" mentions the reload case but not this one.

**Fix (any one of these is enough while payment is a stub):**
- (a) Store `{ [period]: { orderId, paid } }` in the persisted draft and skip periods that are already paid on the next Pay.
  Cancel unpaid ones when meals, people, dates, the address or the windows change. `reset()` clears it.
- (b) Or, the minimum: show "Back to plan" only when nothing is paid, and cancel unpaid created orders in an unmount cleanup.

### 3. SHOULD-FIX: the plan length and the schedule can disagree, and the server charges the wrong discount
`katerine-web/app/order/(steps)/page.tsx:43-52`, `:95-99`

`setPreset(next.id, next.discountPercent)` runs **before** `previewSchedule` resolves, and nothing drops stale responses. There are
two ways in:
- `previewSchedule` fails, which leaves the new preset with the old dates.
- The user clicks 5 → 10 → 5 quickly and the responses come back out of order.

Either way `presetId` says 10 days at 10% while `dates` holds 5 days. "Choose meals" stays enabled. The server
(`katerine-api/src/orders/orders.service.ts:69-94`) never checks `deliverySlots.length` against `preset.workingDays`, so it
accepts a 5-day order at the 10-day discount.

**Fix:**
- In `build()`, call `setPreset` together with `setSchedule` only after the request succeeds.
- Ignore stale responses with a request-id ref, the same pattern as `useApi`.
- Follow-up ticket: validate the slot count against the preset on the server.

### 4. SHOULD-FIX: signed-in users can't get back from Delivery with the Back button
`katerine-web/app/order/(steps)/add-ons/page.tsx:84`, `:92`; `katerine-web/app/order/(steps)/account/page.tsx:50`

Add-ons always calls `router.push("/order/account")`, and the layout then calls `replace("/order/delivery")`. That leaves a
`/order/account` entry in the history. Pressing Back on Delivery lands on Account, which sends the user straight back to Delivery,
so they can't get back to Add-ons. Account's own `push` after login leaves the same extra entry.

**Fix:**
- Add-ons: `router.push(user ? "/order/delivery" : "/order/account")`.
- Account: `router.replace("/order/delivery")`.

### 5. SHOULD-FIX: no way to fix a mistyped email on Account
`katerine-web/app/order/(steps)/account/page.tsx:59-68`

Once the user is on the "new" or "existing" stage, the email can't be changed. A typo means registering the wrong address or
reloading the page. The spec (§7) and the plan both recommend a link here, and BUILD-NOTES lists it as skipped.

**Fix:** when `stage !== "email"`, add a text button, e.g. `Use a different email` (improvised copy, like D8). It sets `stage` back
to `"email"` and clears `password` and `error`.

### 6. NIT: a saved draft keeps a start date that has since passed
`katerine-web/app/order/(steps)/page.tsx:58`

A draft kept in sessionStorage is never checked against today's `minDate`. If the tab stays open past the 18:00 cutoff, the user
only finds out at Pay, as a 400. **Fix:** add `&& startDate >= minDate` to the early return, so an outdated draft is rebuilt from
`minDate` with the same preset.

### 7. NIT: B3 changes existing orders when they are repriced
`katerine-api/src/orders/pricing.service.ts:18-36` (also used by `orders.service.ts:270`)

The plan says "existing orders keep their stored totals". That is only true until a slot on an existing order is skipped or
edited: the recalculation then uses the meals-only base, and the total moves by the add-on part of the discount. That's acceptable,
but say it in the PR description and don't claim the totals are frozen.

### 8. NIT: the success page clears the draft no matter what
`katerine-web/app/order/success/page.tsx:20-21`

`reset()` runs even when `orderId` is missing or wrong. Opening `/order/success` by accident (from history or a bookmark) wipes a
draft that is still in progress. **Fix:** call `reset()` only once `order` has loaded. For mixed orders it also shows only the first
order, which is acceptable.

### 9. NIT: accessibility gaps on Plan and Account
- `katerine-web/app/order/(steps)/page.tsx:123-143`: every row reads as "Lunch", "Dinner", "Remove" with no person attached.
  **Fix:** give each row `role="group" aria-label={p.label}`, and give the button `aria-label={\`Remove ${p.label}\`}`.
- `katerine-web/app/order/(steps)/account/page.tsx:81-113`: when the stage changes, the email field disappears and focus is lost.
  **Fix:** put `autoFocus` on the first field of the new stage (Full name, or Password).

### 10. NIT: dish card padding is smaller than the spec
`katerine-web/components/order/DishCard.tsx:28`

The spec (§1.5) says the dish card has 6px padding. `p-1` is 4px. **Fix:** use `p-1.5`.

### 11. NIT: dead code left behind by the deletions
- `katerine-web/lib/format.ts:111` `datesBetween` and `:122` `formatSkippedRange`: their only users were `SlotList` and
  `WeekendSeparator`, which are both deleted.
- `katerine-web/app/auth/page.tsx:17`: the `checkout` gate message. Nothing sends `reason=checkout` any more.

**Fix:** delete all three.

---

### Checked and fine (no action)
- **Hydration gate:** `skipHydration` with `rehydrate()` in the layout. The success page sits outside the group, and resetting there
  before hydration is safe.
- **Step guard:** checks the windows for every period in use. Unknown paths fall back to step 0, and signed-in users can't open
  Account.
- **Order requests:** `toCreateOrderRequests` uses the period order (Lunch, then Dinner), so add-ons go only on each person's first
  meal of the day. Mirrored picks are read when the request is built, not copied.
- **Discount:** the client floors the discount once over all meals, while the server floors it per order. The two can differ by less
  than 1 minor unit, which the formatted rupiah hides. BUILD-NOTES already notes this.
- **Address coordinates:** new addresses use the `SavedAddresses` defaults, as planned.
- **Auth:** the session stays in memory, and after a reload the user is sent back to Account, as the plan accepts.
- **B1 `check-email`:** reveals nothing that `register`'s 409 doesn't already. The lack of rate limiting is out of scope and needs
  its own ticket.
