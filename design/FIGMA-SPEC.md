# Order flow v2: Figma spec

Source: Figma file `zwMNdaXIrZwZdxgZT666hr`, canvas "Order flow v2" (244:2), 9 desktop frames 1440 wide.
Extracted from `design/RAW-*.json` (node tree), `design/COPY-EXPECTED.json` (173 strings) and `design/refs/244-*.png`.
No Figma calls were made for this spec.

**How to read the numbers**
- All px values are at the 1440 desktop frame. In the RAW dump, frame N sits at an x offset on the canvas
  (244:118 is at x=1540, 244:328 at 3080, 244:453 at 4620, 244:610 at 6160, 244:686 at 7700, 244:767 at 9240,
  244:874 at 10780, 244:1040 at 12320). Positions below have that offset taken off.
- Padding is written as top/right/bottom/left.
- `UNKNOWN` means the RAW dump does not hold it. The dump only has: type, name, size, position, fills, strokes
  (colour only), corner radius, auto-layout padding/gap/alignment, and text with font. It has **no stroke weight, no
  effects (shadows/blur), no opacity, no per-corner radii, no counter-axis (wrap) spacing, no vector paths, no
  hidden-layer flag and no prototype/interaction data**. Where a value is inferred from box maths or the PNG,
  it says "inferred".
- Copy in `code` is verbatim. Keep the special characters: `·` U+00B7, `’` U+2019, `–` U+2013 (en dash),
  `−` U+2212 (minus sign, not a hyphen), `…` U+2026.

---

## 0. Design tokens used by the frames

### Colours

| Hex | Used for | Existing token in `globals.css` |
|---|---|---|
| `#faf9f6` | page background, person row background, logo "K" text | `canvas` ✓ |
| `#ffffff` | header, cards, inputs, idle chips, active segment | `surface` ✓ |
| `#e6e3dc` | header bottom border, footer top border, card borders, dividers, idle chip/input/option borders, stepper connectors | `line` ✓ |
| `#232625` | primary text | `ink` ✓ |
| `#3f4643` | idle nav links | `ink-soft` ✓ |
| `#5f6461` | secondary text, idle stepper, placeholders, idle segment text | none; `ink-muted` is `#5e6461` (1 step off, use `ink-muted`) |
| `#5e6461` | footer text | `ink-muted` ✓ |
| `#1e3a2f` | brand: logo tile, active nav, active chip, selected dish border, count badge, switch on, selected option border, done stepper, day labels, text links | `brand` ✓ |
| `#e8efea` | avatar background | `brand-tint` ✓ |
| `#e5ece8` | filled row in the day tray | none; nearest `brand-tint` `#e8efea` |
| `#efede7` | segmented control track | none; nearest `surface-sunken` `#efece6` |
| `#b9b6ae` | upcoming stepper circle border, idle radio border | none; nearest `line-hover` `#bdb8ae` |
| `#b5561b` | primary CTA background | `cta` ✓ |
| Photo placeholder tints | mains: `#efe6db` `#e5e9e1` `#eee3da` `#e3eae5` `#ece2d4` `#eae1d5` `#eee6da` `#e6e8e1`; add-ons: `#efe9d6` `#f1e5d6` `#e3eaec` `#e8eadf` `#f2ead6` `#eeece4` `#eee1de` | close to `placeholder-*` tokens (clay/mist/sand/fog/oat/linen); `#eee3da` = `placeholder-sand` exactly |

Hover, focus, pressed and disabled colours: **UNKNOWN** (no variants in the dump). Use the existing tokens
(`brand-hover`, `cta-hover`, `line-hover`, `surface-hover`, global `:focus-visible` outline).

### Typography

Families: **Plus Jakarta Sans** (display, `font-display`) and **Inter** (body, `font-sans`), both already loaded in `app/layout.tsx`.
Letter-spacing is 0 everywhere except the "Katerine" wordmark (−0.38px = −0.02em).

| Role | Family | Size / line-height | Weight | Colour |
|---|---|---|---|---|
| Page title (H1) | Plus Jakarta Sans | 30 / 37.8 | 800 | `#232625` |
| Auth / success card title | Plus Jakarta Sans | 24 / 30.2 | 800 | `#232625` |
| Card title (H2) | Plus Jakarta Sans | 19 / 23.9 | 700 | `#232625` |
| Wordmark "Katerine" | Plus Jakarta Sans | 19 / 29.45, ls −0.38 | 700 | `#232625` |
| Logo "K" | Plus Jakarta Sans | 16 / 24.8 | 800 | `#faf9f6` |
| Page subtitle | Inter | 15 / 18.2 | 400 | `#5f6461` |
| Nav link | Inter | 14.5 / 22.5 | 500 idle, 600 active | `#3f4643` idle, `#1e3a2f` active |
| Button label | Inter | 14 / 16.9 | 600 | white on CTA, `#232625` on secondary |
| Input value / placeholder | Inter | 14 / 16.9 | 400 | `#232625` value, `#5f6461` placeholder |
| Option title, person name | Inter | 14 / 16.9 | 600 | `#232625` |
| Sign in / first name | Inter | 14 / 21.7 | 600 | `#232625` |
| Summary row label / value | Inter | 13.5 / 16.3 | 400 / 600 | `#5f6461` / `#232625` |
| Total row label | Inter | 15 / 18.2 | 700 | `#232625` |
| Total row value | Inter | 16 / 19.4 | 700 | `#232625` |
| Dish name | Inter | 13.5 / 16.3 | 600 | `#232625` |
| Dish price | Inter | 13 / 15.7 | 400 | `#5f6461` |
| Chip / segment / stepper label | Inter | 13 / 15.7 | 600 (700 for current step) | see states |
| Text link ("Add address", "Edit meals", "Change") | Inter | 13 / 15.7 | 600 | `#1e3a2f` |
| Field label | Inter | 12.5 / 15.1 | 600 | `#232625` |
| Option subtitle | Inter | 12.5 / 15.1 | 400 | `#5f6461` |
| Tray day label | Inter | 12 / 14.5 | 700 | `#1e3a2f` |
| Fine print | Inter | 12 / 14.5 | 400 | `#5f6461` |
| Stepper number | Inter | 11 / 13.3 | 700 | see states |
| Avatar initials | Inter | 12.5 / 19.4 | 700 | `#1e3a2f` |
| Footer | Inter | 13 / 20.1 | 400 | `#5e6461` |

### Radii, borders and shadows

| Element | Radius | Border |
|---|---|---|
| Card | **14** | 1px `#e6e3dc` (weight inferred from the PNG) |
| Segmented track | 10 | none |
| Segment (active) | 8 | `#e6e3dc` (weight UNKNOWN, looks 1px) |
| Input, Starts field, option row, person row, tray row | 10 | `#e6e3dc` (person row and filled tray rows have no border) |
| Dish photo | 10 | none |
| Dish card | 14 | selected: `#1e3a2f`, **2px** (inferred: 204 card − 2×6 padding − 188 photo = 4, so 2px a side); idle: none |
| Pill buttons, chips, search, add button, badge, switch, stepper circle | 999 (pill) | as noted per element |
| Logo tile | 9 | none |
| Avatar | 17 (circle, 34px) | none |

Shadows: **UNKNOWN**. The dump carries no effects and the PNGs show no visible shadow on cards, segments or buttons.
Build without shadows.

### Icons

All icons are stroke vectors with no path data in the dump (**path UNKNOWN**). The existing `components/ui/Icon.tsx`
(24 viewBox, 2px stroke) covers what is needed:

| Icon | Box / glyph | Stroke colour | `Icon` name |
|---|---|---|---|
| Plus (Add person, dish add button) | 14 / 8×8 | `#232625` (Add person), `#1e3a2f` (dish) | `plus` |
| Search | 16 / 12×12 | `#5f6461` | **missing**, add `search` path |
| Remove × (tray row) | 12 / 6×6 | `#5f6461` | `close` |
| Check (done step) | 12 / 8×6 | `#ffffff` | `check` |
| Check (success) | 26 / 17×12 | `#ffffff` | `check` |
| Google logo | not in the dump (button is text only) | n/a | none |

---

## 1. Shell (shared by every frame)

Page: background `#faf9f6`, vertical stack: Header (66) → Main → Footer (65).

### 1.1 Header (1440 × 66)

- Background `#ffffff`, bottom border `#e6e3dc` (1px, inferred: 65 inner + 1).
- Inner row: height 65, padding 0/24/0/24, gap 28, items centred vertically.
- **Logo link** (`Link - Katerine home`): padding 14/0, gap 10.
  - Tile 32×32, radius 9, fill `#1e3a2f`, text `K` (Plus Jakarta Sans 800 16, `#faf9f6`), centred.
  - Wordmark `Katerine` (Plus Jakarta Sans 700 19 / 29.45, ls −0.38, `#232625`).
- **Nav** (`Navigation - Main`): gap 26; each link is full height (padding 21/0), text Inter 14.5 / 22.5.
  - `Menu`, `Order builder`, `My orders`. Idle: 500 `#3f4643`. Active (`Order builder` on every frame here): 600 `#1e3a2f`.
  - Active underline: shown in the PNG as a ~2px `#1e3a2f` bar along the bottom edge, as wide as the label.
    Not in the dump (**UNKNOWN** how it is drawn). The current `Header.tsx` already draws it with an inset shadow.
- **Right side**, pushed to the far right:
  - Signed out (frames 1, 2, 2b, 3, 4, 4b): `Sign in`, Inter 600 14 / 21.7, `#232625`. The dump also holds an `SW`
    avatar at the same spot. The PNG shows only `Sign in`, so the avatar is a hidden layer (hidden flag not in the dump).
  - Signed in (frames 5, 6, 7): row gap 10: avatar 34×34, radius 17, fill `#e8efea`, initials `SW`
    (Inter 700 12.5, `#1e3a2f`), then first name `Sari` (Inter 600 14, `#232625`).
- No "Sign out" control is drawn. **UNKNOWN** where it lives; keep the current one.

### 1.2 Main container

- Padding 36/124/36/124 at 1440 → content width **1192** (= current `Container` default: 1240 max − 2×24).
- Vertical stack, gap **20**: Stepper → Heading block → Columns.
- Heading block: vertical stack, gap 6: H1 + optional subtitle.
- **Columns**: horizontal, gap **28**: Left **866** (vertical stack, gap 16) and Right **298** (vertical stack, gap 14).
  Frames 4, 4b and 7 instead centre a single card (440 or 480 wide) in the 1192 row.

### 1.3 Stepper (frames 1 to 6; not on 7)

- Horizontal, gap 12, height 22. Pattern: `Step` · connector · `Step` · …
- Step: row gap 8 → circle 22×22 (radius 999, content centred) + label (Inter 13 / 15.7).
- Connector: 32×1 rectangle `#e6e3dc`, centred vertically. Gaps of 12 on each side give a 56px span between steps.
- Labels in order: `Plan`, `Meals`, `Add-ons`, `Account`, `Delivery`, `Review & pay`; numbers `1` to `6`.

| State | Circle | Content | Label |
|---|---|---|---|
| Upcoming | no fill, stroke `#b9b6ae` | number, Inter 700 11, `#5f6461` | 600, `#5f6461` |
| Current | no fill, stroke `#1e3a2f` | number, Inter 700 11, `#1e3a2f` | **700**, `#232625` |
| Done | fill `#1e3a2f`, stroke `#1e3a2f` | check icon 12, white stroke | 600, `#232625` |

- Stroke weight: **UNKNOWN** (PNG reads as 1px).
- Clickable done steps: **UNKNOWN** (no prototype data). Recommendation in BUILD-PLAN.
- States per frame: 1 = Plan current; 2/2b = Plan done, Meals current; 3 = Add-ons current; 4/4b = Account current;
  5 = Delivery current; 6 = Review & pay current.

### 1.4 Footer (1440 × 65)

- Top border `#e6e3dc` (1px). No fill (page background shows through).
- Inner container 1288 wide, centred, padding 22/24/22/24, gap 24, `space-between`.
- Left `Katerine · Jakarta Selatan`, right `hello@katerine.id`; both Inter 400 13 / 20.1 `#5e6461`.
- The current footer has a third item, "Photos are AI-generated for this demo.". It is not in the design (see BUILD-PLAN decisions).

### 1.5 Shared building blocks

**Card**: fill `#ffffff`, border `#e6e3dc`, radius 14, padding 20 (auth cards 28, success card 32), vertical gap 14 (exceptions noted).

**Segmented control**: track fill `#efede7`, radius 10, padding 4, gap 4, height 42.
Segment padding 8/16, radius 8, text Inter 600 13. Active: fill `#ffffff`, border `#e6e3dc`, text `#232625`, 34 tall.
Idle: no fill, text `#5f6461`, 32 tall (the 2px gap is the active segment's border).

**Chip** (Lunch/Dinner, category filters): height 34, padding 8/14, radius 999, Inter 600 13.
Idle: fill `#ffffff`, border `#e6e3dc`, text `#232625`. Active: fill and border `#1e3a2f`, text `#ffffff`.

**Primary button** (`Button / …`, CTA): fill `#b5561b`, radius 999, padding 12/22, gap 8, height 41, label Inter 600 14 white,
centred; full width of its column (256 in the summary card, 382 in auth cards, 414 on success).

**Secondary button**: fill `#ffffff`, border `#e6e3dc`, radius 999, padding 12/22, height 43, label Inter 600 14 `#232625`.

**Disabled button** (`Pick 2 more` in frame 2): drawn with the secondary structure. The PNG shows a lighter label and
border, so opacity is about 0.5. Opacity is **UNKNOWN** in the dump.

**Text input**: height 43, fill `#ffffff`, border `#e6e3dc`, radius 10, padding 12/14, Inter 400 14.
Label above it: Inter 600 12.5 `#232625`, stack gap 6.

**Option row (radio card)**: 824×66, radius 10, padding 14/16, gap 14, horizontal.
Radio circle 16×16 fill `#ffffff`; text stack gap 4: title (Inter 600 14 `#232625`) + subtitle (Inter 400 12.5 `#5f6461`).
Selected: row border `#1e3a2f`, radio border `#1e3a2f`, plus a filled inner dot. The dot is visible in the PNG
(~8px `#1e3a2f`) but not in the dump (**size UNKNOWN**). Idle: row border `#e6e3dc`, radio border `#b9b6ae`. Options stack with gap 14.

**Summary card** (right column): Card 298 wide. Title (card title style), then rows (256 wide, `space-between`, gap 12,
label 13.5/400 `#5f6461`, value 13.5/600 `#232625`) with 14 between rows, then a 1px `#e6e3dc` divider,
a total row (15/700 label, 16/700 value), then the CTA.

**Dish card** (`Dish / …`), used in Meals and Add-ons:
- 204 wide, radius 14, padding 6, vertical gap 8.
- Photo block 192×128 (188×128 when selected), radius 10, padding 10, `space-between` row. The count badge sits
  top-right: 26×26 circle `#1e3a2f`, number Inter 700 13 white, centred. Shown only when count ≥ 1.
- Name: Inter 600 13.5 `#232625`, one line, full width.
- Bottom row 28 tall, `space-between`: price (Inter 400 13 `#5f6461`) + add button (28×28 circle, fill `#ffffff`,
  border `#e6e3dc`, plus icon 14 `#1e3a2f`).
- Selected (count ≥ 1): fill `#ffffff`, border `#1e3a2f` 2px; card becomes 204 tall vs 200 idle.
  To avoid layout shift, reserve the border (e.g. a transparent 2px border when idle).
- Idle: no fill, no border.
- Grid: 4 per row in the 866 column, column gap 16. The row gap is **UNKNOWN** (wrap spacing not in the dump);
  from positions it is ~18 (row 1 at y 393 + 204 tall → row 2 at y 615).

---

## 2. Frame 1 · Plan (244:3), 1440 × 710

Stepper: Plan current, rest upcoming.

### Copy
- H1 `Build your plan`
- Subtitle `Weekends are skipped. First delivery is 2 days ahead or later.`
- Card 1: label `Length`, segments `5 days · 5% off` (active), `10 days · 10% off`, `20 days · 15% off`; label `Starts`, field value `Mon, 4 Jan 2027`
- Card 2: title `Who is eating, and when?`; rows `Person 1` (chips `Lunch`, `Dinner` active) and `Person 2` (chips `Lunch`, `Dinner` active, text button `Remove`); button `Add person`
- Summary: title `5-day plan`; rows `People` / `2`, `Meals per day` / `2`; divider; `Total meals` / `10`; CTA `Choose meals`

### Layout
- Heading block at y 144; columns at y 226.
- **Left column** (866, gap 16):
  - **Card 1** (866×107, padding 20, gap 18): one row, gap 28:
    - `Length` stack (419 wide, gap 8): label + segmented control (419×42; segments 126 / 138 / 139 wide).
    - `Starts` stack (220 wide, gap 6): label + field 220×43 (radius 10, border `#e6e3dc`, padding 12/14, value Inter 400 14 `#232625`).
      Rendered as a plain box with no calendar icon (**icon UNKNOWN / none**).
  - **Card 2** (866×260, padding 20, gap 14):
    - Title (card title style).
    - Person row: 824×58, fill `#faf9f6`, radius 10, padding 12/16, gap 12, horizontal. Name (Inter 600 14) fills the
      width; chips `Lunch` (69 wide) and `Dinner` (72 wide) are each a toggle; `Remove` (Inter 600 12.5 `#5f6461`)
      follows the chips on rows after the first. Person 1 has no Remove.
    - `Add person`: pill 123×36, border `#e6e3dc`, no fill, padding 9/14, gap 6, plus icon 14 + label Inter 600 13 `#232625`.
- **Right column**: summary card 298×229 (see 1.5). Values right-aligned; the `Total meals` value is 16/700.

### Behaviour (derived; no prototype data)
- Each person can have Lunch, Dinner or both (two independent chips). The PNG shows Dinner only for both.
  Whether a person may have zero periods is **UNKNOWN**; treat it as invalid (disable the CTA).
- `People` = person count. `Meals per day` = sum of selected periods across people. `Total meals` = meals per day × plan days.
- Length options come from the plan presets ("N days · P% off").
- `Starts`: earliest allowed date is lead-time days ahead; weekend dates roll to Monday (matches the subtitle).
- Summary title `5-day plan` = "{days}-day plan".

### Responsive (improvised; design is 1440 only)
- Below `lg`: stack columns (summary under the cards, CTA full width). Card 1 row wraps (Length above Starts).
  Person row wraps the chips under the name below `sm`.

---

## 3. Frame 2 · Meals (Person 1) (244:118), 1440 × 916

Stepper: Plan done, Meals current.

### Copy
- H1 `Pick 5 dinners`
- Subtitle `Your first pick goes to Monday. Pick a dish twice if you like.`
- Segments `Person 1 · Dinner` (active), `Person 2 · Dinner`
- Search placeholder `Search 40 mains`; button `Choose for me`
- Chips `All` (active), `Chicken`, `Beef`, `Seafood`, `Vegetarian`, `Salad`
- Dishes (name / price): `Nasi Ayam Bakar` `Rp 45.000` (count 1), `Salmon Teriyaki Don` `Rp 65.000` (count 1),
  `Ayam Kung Pao` `Rp 46.000` (count 1), `Grilled Chicken & Greens` `Rp 55.000`, `Chicken Katsu Curry` `Rp 47.000`,
  `Beef Rendang Bowl` `Rp 52.000`, `Gado-Gado Protein Bowl` `Rp 42.000`, `Nasi Hainan Ayam` `Rp 45.000`
- Tray: title `3 of 5 meals`; rows `Mon 4` `Nasi Ayam Bakar`, `Tue 5` `Salmon Teriyaki Don`, `Wed 6` `Ayam Kung Pao`,
  `Thu 7` `Pick a meal`, `Fri 8` `Pick a meal`; total `Meals` `Rp 156.000`
- Button under the tray `Pick 2 more` (disabled look)

### Layout
- **Left column** (866, gap 16):
  1. Row (`space-between`, 42 tall): segmented control (292 wide; segments 140 + 140) on the left. The right side is empty
     in this frame; the "Same as Person 1" switch goes here on other people's tabs (frame 2b).
  2. Row (gap 12, 43 tall):
     - Search field: pill 709×41, fill `#ffffff`, border `#e6e3dc`, padding 11/14, gap 10, search icon 16 `#5f6461`,
       placeholder Inter 400 14 `#5f6461`. It fills the remaining width.
     - `Choose for me`: secondary button 145×43.
  3. Chip row (gap 8, 34 tall): `All` active, the rest idle (chip spec in 1.5).
  4. Dish grid (4 columns × 204, gap 16; rows ~18 apart). The frame shows 8 dishes (2 rows); the full list is the
     40 mains (vertical scroll; pagination **UNKNOWN**).
- **Right column** (298, gap 14):
  - **Day tray** card 298×325, padding 20, **gap 10**:
    - Title `3 of 5 meals` (card title style).
    - Filled row: 256×33, fill `#e5ece8`, radius 10, padding 9/10, gap 10: day label (44 wide, Inter 700 12 `#1e3a2f`),
      dish name (160 wide, Inter 600 12.5 `#232625`, truncate), remove icon 12 (`#5f6461`) at the right.
    - Empty row: 256×35, no fill, border `#e6e3dc`, radius 10, padding 9/10: day label + `Pick a meal` (Inter 400 12.5 `#5f6461`).
    - Divider, then total row `Meals` / `Rp 156.000` (sum of this person's picked dish prices).
  - `Pick 2 more`: secondary-style button 298×43, outside the card, disabled look.

### Behaviour (derived)
- The tabs are one per (person × meal period) "track", labelled "Person N · Lunch/Dinner".
- H1 `Pick {days} {dinners|lunches}` for the active track's period.
- Subtitle `Monday` = weekday name of the first delivery date.
- Dish add button (+): put the dish into the first empty day of the active track. The badge shows how many times the
  dish is in this track (a dish can repeat). When the track is full, + is disabled (**UNKNOWN** in the design).
- Tray remove (×): clears that day.
- Clicking a tray row to target a specific day: **UNKNOWN** (not designed; skip).
- `Choose for me`: fill the empty days of the active track at random from the current (filtered) list.
- Search filters by dish name (client side). The placeholder count `40` = number of mains.
- `Pick N more` = days still empty, counted across all tracks that are not mirrored. It turns into the primary
  `Next: add-ons` once every track is full (see frame 2b).

### Responsive (improvised)
- Grid: 4 columns at `lg`, 3 at `md`, 2 below. Search + `Choose for me` wrap to two rows below `sm`.
  The tray stacks under the grid; a sticky bottom CTA on mobile is optional.

---

## 4. Frame 2b · Meals (Same as Person 1) (244:328), 1440 × 656

Stepper: same as frame 2.

### Copy
- H1 `Person 2’s dinners` (U+2019 apostrophe)
- Subtitle `Turn the switch off to pick different meals.`
- Segments `Person 1 · Dinner`, `Person 2 · Dinner` (active)
- Switch label `Same as Person 1`
- Mirrored list: `Mon 4 Jan` `Nasi Ayam Bakar` `Rp 45.000`; `Tue 5 Jan` `Salmon Teriyaki Don` `Rp 65.000`;
  `Wed 6 Jan` `Ayam Kung Pao` `Rp 46.000`; `Thu 7 Jan` `Beef Rendang Bowl` `Rp 52.000`; `Fri 8 Jan` `Chicken Katsu Curry` `Rp 47.000`
- Summary: title `5 of 5 meals`; `Person 1` `Rp 255.000`; `Person 2` `Rp 255.000`; divider; `Meals` `Rp 510.000`; CTA `Next: add-ons`

### Layout
- **Left column** (gap 16):
  1. Row `space-between`: segmented control (292; segments 138 + 142) | right group (gap 10): label
     (Inter 600 13.5 `#232625`) + **switch** 42×24, radius 999, fill `#1e3a2f`, padding 2, knob 20×20 `#ffffff`
     aligned right (on). Off-state colours: **UNKNOWN** (suggest track `#d9d5cc` = `line-strong`, knob left).
  2. Card 866×271, padding 20, **no gap**: five rows 824×45, padding 14/0, gap 16, with a 1px `#e6e3dc` divider between rows (none after the last):
     date (90 wide, Inter 700 13 `#1e3a2f`, format `Mon 4 Jan`) | dish name (fills, Inter 600 14 `#232625`) |
     price (Inter 400 14 `#5f6461`, right).
- **Right column**: summary card 298×229 with a row per person (that person's meal total for this period) and the CTA inside.

### Behaviour (derived)
- The switch shows on every track except Person 1's, and only when Person 1 has the same meal period.
- On: this track mirrors Person 1's picks (read-only list, no grid, no search). Off: show frame 2's picker for this person.
- H1 `{Person label}’s {dinners|lunches}`.
- Default state for a new person: on (the frame shows it on). **UNKNOWN** whether turning it off should start
  from a copy of Person 1's picks or from empty. Recommendation: copy.
- Summary title `{picked} of {days} meals` for the active track (mirrored = full).
- When every track is full: primary CTA `Next: add-ons` inside the card. Otherwise frame 2's tray + `Pick N more`.

---

## 5. Frame 3 · Add-ons (optional) (244:453), 1440 × 885

Stepper: Plan, Meals done; Add-ons current.

### Copy
- H1 `Add drinks or sides`
- Subtitle `Added to every delivery day. You can skip this.`
- Segments `Person 1` (active), `Person 2`
- Section `Drinks`: `Iced Lemon Tea` `Rp 12.000` (count 1), `Fresh Orange Juice` `Rp 18.000`, `Mineral Water` `Rp 6.000`, `Iced Jasmine Tea` `Rp 10.000`
- Section `Sides`: `Extra Egg` `Rp 6.000`, `Extra Rice` `Rp 8.000`, `Dessert Cup` `Rp 10.000`
- Summary: title `Your plan`; `10 meals` `Rp 469.000`; `Add-ons` `Rp 60.000`; divider; `Subtotal` `Rp 529.000`; CTA `Continue`; secondary `Skip add-ons`

### Layout
- **Left column** (gap 16): segmented control (188; segments 88 + 88) → `Drinks` (card title style, as a section heading)
  → dish grid (4 × 204, gap 16) → `Sides` → grid.
- Add-on cards use the dish card exactly (photo placeholder, badge, name, price, + button).
- **Right column**: summary card 298×286, gap 14: rows, divider, Subtotal, `Continue` (primary, 41), `Skip add-ons` (secondary, 43), both inside the card.

### Behaviour (derived)
- One tab per person (not per track). An add-on picked for a person is added on every delivery day.
  Check: `Iced Lemon Tea` Rp 12.000 × 5 days = `Rp 60.000`.
- Quantity: the badge shows `1`. Whether + can go above 1 is **UNKNOWN**. Recommendation: toggle (0/1),
  + adds and clicking again removes.
- `Skip add-ons`: **UNKNOWN** whether it clears picks. Recommendation: clear all add-on picks and go to the next step.
- `10 meals` = total meals; `Rp 469.000` = sum of meal prices; `Add-ons` = Σ add-on price × days; `Subtotal` = sum.

---

## 6. Frame 4 · Account (244:610), 1440 × 569

Stepper: Plan, Meals, Add-ons done; Account current. No H1 block: the stepper is followed directly (gap 20) by the card.

### Copy
- Title `Continue to checkout`
- Text `Your meal picks are saved.`
- Button `Continue with Google`
- Label `Email`, placeholder `you@example.com`
- CTA `Continue with email`

### Layout
- Card 440×324 centred in the 1192 row (x 500 to 940), padding **28**, gap 14:
  title (Plus Jakarta Sans 800 24 / 30.2) → text (Inter 400 14 `#5f6461`) → `Continue with Google` (secondary, 382×43,
  **text only: no Google logo in the dump**) → divider 382×1 `#e6e3dc` (no "or" label) → Email field stack (gap 6) →
  `Continue with email` (primary, 382×41).

### Behaviour (derived)
- Email-first: the CTA checks whether the email has an account. No account → frame 4b. Account exists → a
  password step that is **not designed (UNKNOWN)**.
- Signed-in users skip this step.
- Google: see BUILD-PLAN (no backend).

---

## 7. Frame 4b · New member (244:686), 1440 × 653

Stepper as frame 4.

### Copy
- Title `Create your account`
- Text `No account for sari@example.com yet.` (the email is the one typed in frame 4)
- `Full name` (shown value `Sari Wulandari`), `WhatsApp number` (shown value `+62 812 0000 0000`), `Password` (placeholder `At least 8 characters`)
- CTA `Create account and continue`

### Layout
- Card 440×408 centred, padding 28, gap 14: title → text → three field stacks (382 wide, gap 6, input 43 tall) → CTA (primary, 382×41).
- `Sari Wulandari` and `+62 812 0000 0000` are drawn in `#232625` (filled value) while `At least 8 characters` is
  `#5f6461` (placeholder). They are sample values. Use them as placeholders (muted colour).
- No "back"/"change email" link (**UNKNOWN**; recommend a small text link).

---

## 8. Frame 5 · Delivery (244:767), 1440 × 801

Stepper: steps 1 to 4 done; Delivery current. Header is signed in (`SW` `Sari`).

### Copy
- H1 `Where and when?` (no subtitle; columns start at y 202)
- Card `Deliver to`: option `Home` / `Jl. Tanjung Barat Raya 12, Jakarta Selatan` (selected); option `Office` / `Menara Arka, Jl. TB Simatupang Kav. 8, Floor 12`; text link `Add address`
- Card `Dinner window`: option `17:00–17:30` / `Most popular` (selected); option `17:30–18:00` / `Later`
- Summary: title `5-day dinner plan`; `Mon 4 – Fri 8 Jan` / `10 meals`; `Delivery` / `Free`; divider; `Subtotal` / `Rp 529.000`; CTA `Review order`

### Layout
- **Left column** (gap 16):
  - `Deliver to` card 866×256 (padding 20, gap 14): title → option rows (824×66) → `Add address` (Inter 600 13 `#1e3a2f`).
  - `Dinner window` card 866×226: title → two option rows.
- **Right column**: summary card 298×229.

### Behaviour (derived)
- Address options = the user's saved addresses (title = label, subtitle = line 1). `Add address` opens an inline form (form **UNKNOWN**, not designed).
- Window card title is per meal period: `Dinner window`. A lunch version is **not designed** (UNKNOWN copy and times).
- Summary title `{days}-day {dinner|lunch} plan`; the date range is first – last delivery date
  (`Mon 4 – Fri 8 Jan`, en dash with spaces). `Free` delivery is static.

---

## 9. Frame 6 · Review & pay (244:874), 1440 × 1170

Stepper: steps 1 to 5 done; Review & pay current. Header signed in.

### Copy
- H1 `Review & pay`
- Card `What you ordered`: header `Day` | `Person 1` | `Person 2`; rows:
  `Mon 4` `Nasi Ayam Bakar` `Gado-Gado Protein Bowl`; `Tue 5` `Salmon Teriyaki Don` `Soto Ayam Lamongan`;
  `Wed 6` `Ayam Kung Pao` `Nasi Hainan Ayam`; `Thu 7` `Beef Rendang Bowl` `Spaghetti Bolognese`;
  `Fri 8` `Chicken Katsu Curry` `Nasi Goreng Kampung`; add-on row `Every day, Person 1` | `Iced Lemon Tea`; link `Edit meals`
- Card `Deliver to`: `Home · Jl. Tanjung Barat Raya 12, Jakarta Selatan`; `Dinner, 17:00–17:30`; link `Change`
- Card `Pay with`: `QRIS` / `Any bank or e-wallet app` (selected); `Bank transfer` / `BCA, Mandiri, BNI or BRI virtual account`; `Card` / `Visa or Mastercard`
- Summary: title `5-day dinner plan`; `10 meals` `Rp 469.000`; `Add-ons` `Rp 60.000`; `5-day discount (meals)` `−Rp 23.450` (U+2212);
  `Delivery` `Free`; divider; `Total` `Rp 505.550`; CTA `Pay Rp 505.550`; fine print `Skip or swap until 18:00 the day before.`

### Layout
- **Left column** (gap 16):
  - `What you ordered` card 866×396 (padding 20, gap 14). Table rows 824 wide, gap 16:
    `Day` column 90 wide (Inter 700 13 `#1e3a2f`); person columns share the rest equally (351 each for 2 people).
    Header cells Inter 700 13 `#232625`; body cells Inter 400 13 `#232625`; day cells Inter 700 13 `#1e3a2f` (format `Mon 4`).
    1px `#e6e3dc` divider between every row, including after the header and after the last day.
    Add-on row: `space-between`, label Inter 400 13.5 `#5f6461`, value Inter 600 13.5 `#232625`. One row per person with add-ons.
    Several add-ons in one row: **UNKNOWN** format (suggest a comma-joined list).
    `Edit meals` text link last.
  - `Deliver to` card 866×133, **gap 6**: title → address line (Inter 400 14 `#232625`, "{label} · {line1}") →
    window line (Inter 400 13 `#5f6461`, "{Dinner|Lunch}, {start}–{end}") → `Change` link.
  - `Pay with` card 866×306: title + 3 option rows (option spec in 1.5).
- **Right column**: summary card 298×318: 4 rows, divider, Total, CTA, then fine print (Inter 400 12 `#5f6461`) **inside** the card under the CTA.

### Behaviour (derived)
- **Discount applies to meals only**: 5% × 469.000 = 23.450 → total 469.000 + 60.000 − 23.450 = 505.550.
  The row label is `{days}-day discount (meals)`; it is hidden when the discount is 0 (**UNKNOWN**).
- CTA label `Pay {total}`. The fine print uses the kitchen cutoff time (`18:00`) in 24h format.
- `Edit meals` → Meals step; `Change` → Delivery step.
- Payment method choice: the selected option drives nothing in the dump (stub, frame 7 title says "stub").

---

## 10. Frame 7 · Payment success (stub) (244:1040), 1440 × 485

No stepper. Header signed in.

### Copy
- Title `Payment received`
- `First dinner: Mon 4 Jan, 17:00–17:30`
- `Taking you to My orders…` (U+2026)
- CTA `Go to My orders`

### Layout
- Main padding top 36; card 480×282 centred (x 480 to 960), padding **32**, gap 14, content centred:
  icon circle 56×56 `#1e3a2f` with check icon 26 white → title (Plus Jakarta Sans 800 24 / 30.2) → line 1 (Inter 400 14 `#5f6461`) →
  line 2 (Inter 400 13 `#5f6461`) → CTA (primary, full card width 414×41).

### Behaviour (derived)
- `First {dinner|lunch}: {Mon 4 Jan}, {start}–{end}` from the first delivery of the created order.
- Auto-redirect to My orders. Delay **UNKNOWN** (suggest 4 s); the button navigates immediately.

---

## 11. Gaps and inconsistencies inside the design

| # | Item | Note |
|---|---|---|
| 1 | Sample totals disagree | Frame 2b shows meals `Rp 510.000`; frames 3, 5 and 6 show `Rp 469.000` for the same 10 meals. |
| 2 | Person 2 picks disagree | Frame 2b mirrors Person 1; frame 6 lists different dishes for Person 2. Sample data. |
| 3 | Dish names | `Grilled Chicken & Greens` in the design; the API has "Grilled Chicken, Quinoa & Greens". Use API names. |
| 4 | Not designed | Existing-account password step, lunch window copy, add-address form, switch off state, track-full state, empty/loading/error states, mixed lunch+dinner versions of titles/summary/review. |
| 5 | Missing visual data | Stroke weights, shadows, opacity (disabled), radio inner dot, nav underline, wrap gap, icon paths, hover/focus. |
| 6 | Responsive | Desktop 1440 only. Everything below that is improvised. |
