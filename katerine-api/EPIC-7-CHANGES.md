# EPIC 7 — Change Log

Format: `changes at file [file name] - line [line number]: used for [description] because [reason]`

Implements BE-701, BE-702, BE-703, BE-704 from `01-backend-plan.md`.

## BE-701 — Admin menu CRUD

- changes at file `src/menu/admin-menu.controller.ts` - line 1-40: used for `AdminMenuController` (`POST/PATCH/DELETE /api/admin/menu`) because BE-701 asks for admin CRUD gated by `@Roles('ADMIN')` — kept as a separate controller from the public `MenuController` (which stays unauthenticated) rather than branching one controller on role.
- changes at file `src/menu/menu.service.ts` - line 26-39: used for `create()`/`update()`/`remove()` because the admin controller reuses the same `MenuService` the public routes already use — `update()`/`remove()` call the existing `findOne()` (BE-202) first so a bad id 404s instead of a raw Prisma throw.
- changes at file `src/menu/menu.module.ts` - line 3, 7: used for registering `AdminMenuController` alongside the existing `MenuController` on one module, per the plan's module-per-feature rule.

## BE-702 — Admin addons CRUD

- changes at file `src/addons/admin-addons.controller.ts` - line 1-40: used for `AdminAddonsController` (`POST/PATCH/DELETE /api/admin/addons`) — same shape as BE-701, mirrored onto `AddonsService`.
- changes at file `src/addons/addons.service.ts` - line 19-38: used for `create()`/`update()`/`remove()`/`ensureExists()` because addons had no single-item lookup before this ticket (only `findAll`) — `ensureExists` is the addon-side equivalent of `MenuService.findOne()`, added here since BE-203 never needed it.
- changes at file `src/addons/addons.module.ts` - line 3, 7: used for registering `AdminAddonsController` on the existing `AddonsModule`.

## BE-703 — Admin order dashboard

- changes at file `src/orders/admin-orders.controller.ts` - line 1-26: used for `AdminOrdersController` (`GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status`) because the ticket asks for a list-all + status-override pair, separate from the customer-scoped `OrdersController`.
- changes at file `src/orders/dto/update-order-status.dto.ts` - line 1-7: used for `UpdateOrderStatusDto` (`@IsEnum(OrderStatus)`) because an admin override can move an order to any `OrderStatus`, unlike the narrow `pay()`/`cancel()` transitions already on `OrdersService` — a bare enum field is the whole shape needed.
- changes at file `src/orders/orders.service.ts` - line 264-277: used for `findAllAdmin()` because it's an unscoped `findMany` (no `userId` filter, unlike `findMyOrders()` from BE-504) with the owning user's id/name/email selected per row for the dashboard.
- changes at file `src/orders/orders.service.ts` - line 279-286: used for `updateStatus()` because an admin override intentionally skips the ownership check and the `PENDING_PAYMENT` guard that `pay()`/`cancel()` enforce (BE-507/BE-601) — this is an unconditional admin write, not another customer-facing status transition.
- changes at file `src/orders/orders.module.ts` - line 5, 11: used for registering `AdminOrdersController` on the existing `OrdersModule`.

## BE-704 — Admin profile + testimonials editor

- changes at file `src/company-profile/admin-company-profile.controller.ts` - line 1-21: used for `AdminCompanyProfileController` (`PATCH /api/admin/company-profile`) — no create/delete route because there is exactly one `CompanyProfile` row (seeded in EPIC 0/1); a body-only PATCH against the singleton is the whole editor the ticket needs.
- changes at file `src/company-profile/company-profile.service.ts` - line 15-21: used for `update()` because it resolves the singleton row's id via the existing `get()` (BE-101), then applies `UpdateCompanyProfileDto` through one `prisma.companyProfile.update()`.
- changes at file `src/testimonials/admin-testimonials.controller.ts` - line 1-46: used for `AdminTestimonialsController` (full `GET/POST/PATCH/DELETE /api/admin/testimonials`) because testimonials, unlike the profile, are a genuine collection — the admin list has to surface unpublished rows too, so `findAllAdmin()` carries no `isPublished` filter (unlike the public `findPublished()` from BE-102).
- changes at file `src/testimonials/testimonials.service.ts` - line 25-50: used for `findAllAdmin()`/`create()`/`update()`/`remove()`/`ensureExists()`, added alongside the pre-existing `findPublished()` (BE-102) rather than replacing it.
- changes at file `src/company-profile/company-profile.module.ts` - line 4, 9: used for registering `AdminCompanyProfileController`.
- changes at file `src/testimonials/testimonials.module.ts` - line 3, 7: used for registering `AdminTestimonialsController`.

## Cross-cutting

- All four new admin controllers reuse `JwtAuthGuard` + `RolesGuard` + `@Roles('ADMIN')` as-is from BE-303 — no new guard or decorator logic was needed for this epic.

## Not touched

`src/admin/admin.module.ts` stays the empty `@Module({})` stub scaffolded in BE-001. Admin routes were added to each feature's own module (`MenuModule`, `AddonsModule`, `OrdersModule`, `CompanyProfileModule`, `TestimonialsModule`) instead of centralizing them in `AdminModule`, matching the plan's module-per-feature rule. `AdminModule` remains imported in `app.module.ts` but registers nothing — it's dead weight from EPIC 0, not part of this epic's routing.

## Verification

- `npx tsc --noEmit -p tsconfig.build.json` — clean.
- `npx eslint "src/**/*.ts"` — clean.
- `npx jest` — 9 suites, 34 tests, all passing (unchanged; no new spec files).
- No new spec files: every admin controller/service addition is a thin CRUD pass-through with no branching business logic, same precedent as EPIC 2's catalog endpoints, which also shipped without controller/service specs.
- Not verified: a live end-to-end boot against Postgres. Recommend a manual smoke test with a seeded ADMIN JWT across `admin/menu`, `admin/addons`, `admin/orders`, `admin/company-profile`, and `admin/testimonials` before merging.
