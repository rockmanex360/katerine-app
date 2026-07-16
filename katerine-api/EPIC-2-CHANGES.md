# EPIC 2 — Catalog (Menu + Addons + Presets)

Implements BE-201, BE-202, BE-203, BE-204 from `01-backend-plan.md`. `MenuModule` and `AddonsModule` were empty stubs (`@Module({})`); a `BatchPresetsModule` did not exist at all.

- changes on file `src/menu/dto/menu-query.dto.ts` used for validating/transforming the `?category=&available=` query params on `GET /api/menu` because DTOs are the shape-validation boundary (per plan's architecture decisions), and `available` arrives as the string `"true"/"false"` over HTTP so it needs an explicit `@Transform` to become a real boolean before filtering.

- changes on file `src/menu/menu.service.ts` used for querying `MenuItem` rows (list with optional `category`/`available` filters, and get-by-id) because the DB access and 404 logic (BE-202: throw `NotFoundException` when an id doesn't exist) belongs in the service, not the controller.

- changes on file `src/menu/menu.controller.ts` used for exposing `GET /api/menu` and `GET /api/menu/:id` because the plan specifies both routes on one `MenuController` delegating straight to `MenuService`.

- changes on file `src/menu/menu.module.ts` used for wiring `MenuController`/`MenuService` together (replacing the empty `@Module({})` stub) because Nest won't route anything until the controller/provider are registered on the module.

- changes on file `src/addons/dto/addon-query.dto.ts` used for validating the optional `?category=` filter on `GET /api/addons` because the plan only calls for a category filter here (no `available` flag was specified for addons), so the DTO stays minimal to match BE-203 exactly.

- changes on file `src/addons/addons.service.ts` used for querying `Addon` rows filtered by category because addon listing has no business logic beyond an optional `where` clause.

- changes on file `src/addons/addons.controller.ts` used for exposing `GET /api/addons` because BE-203 only requires a single list endpoint.

- changes on file `src/addons/addons.module.ts` used for wiring `AddonsController`/`AddonsService` together (replacing the empty `@Module({})` stub) for the same reason as `menu.module.ts`.

- changes on file `src/batch-presets/batch-presets.service.ts` used for a plain `findMany()` over `BatchPreset` because BE-204 has no filters — presets are returned as-is, and Prisma's default (no `include`) already omits the `orders` relation, so the response naturally matches the plan's `{ id, label, workingDays, discountPercent, minPacksPerSlot }` shape.

- changes on file `src/batch-presets/batch-presets.controller.ts` used for exposing `GET /api/batch-presets` because BE-204 is a single unfiltered list endpoint.

- changes on file `src/batch-presets/batch-presets.module.ts` used for wiring the new controller/service because no module for batch presets existed before this ticket — the plan's "module-per-feature" rule means it needs its own module rather than living inside `MenuModule`.

- changes on file `src/app.module.ts` used for registering `BatchPresetsModule` in the root `imports` array because a module that isn't imported into `AppModule` never gets its routes mounted, even if the files exist.

## Not touched
`PrismaModule` is `@Global()`, so none of the new services import it directly (same pattern already used by `TestimonialsModule`).

## Verified
- `npx tsc --noEmit` passes clean.
- Not yet verified against a live DB — Docker daemon was down locally, so `GET /api/menu`, `/api/menu/:id`, `/api/addons`, `/api/batch-presets` haven't been curled end-to-end yet.
