# Katerine — Catering Ordering App

**Katerine** is a web application for a catering business. Customers can browse menus, pick subscription plans (5/10/20 days), schedule deliveries, and checkout — all from the website.

---

## 📦 Backend (`katerine-api/`)

Built with **NestJS** + **Prisma** + **PostgreSQL**. This is the API layer — handles all business logic, auth, and data.

### Modules

| Module | What it does |
|--------|-------------|
| **Auth** | Register, login, JWT tokens |
| **Menu** | List/filter menu items by category, get single item detail |
| **Addons** | List extras (egg, dessert, etc.) that can be attached to each meal |
| **Batch Presets** | Subscription packages — 5/10/20 days with per-preset discounts |
| **Company Profile** | Company info, address, contact, operating hours (public endpoint) |
| **Testimonials** | Customer reviews, shown on landing page (public endpoint) |
| **Scheduling** | Scheduling engine — calculates working days, skips weekends/holidays, decides lead time and day locks |
| **Orders** | Create orders, manage delivery slots, edit/skip slots, cancel, view history |
| **Pricing** | Computes order totals server-side (the server owns the price, not the frontend) |
| **Payments** | Payment stub — placeholder for real Midtrans/Stripe integration |
| **Admin** | CRUD menu/addons, view all orders, edit profile & testimonials |
| **Common** | Global response wrapper and error filter — consistent response shape |

### Tech stack

- NestJS 11 — modular architecture
- Prisma — ORM, migrations, type-safe queries
- PostgreSQL — database
- JWT (Passport) — token authentication
- class-validator + class-transformer — input validation
- Jest — testing

---

## 🎨 Frontend (`katerine-web/`)

Built with **Next.js** (App Router), **Tailwind CSS** and **Zustand**. Pages: landing, menu, order builder, sign in, checkout, confirmation, my orders and order detail. The back office is not built yet.

---

## ▶️ Run it locally

You need Node 22 and Docker.

```bash
# 1. API on http://localhost:3000
cd katerine-api
cp .env.example .env
docker compose up -d
npm install
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run photos:upload   # needs the original photos in images/, see below
npm run start:dev

# 2. Web on http://localhost:3001, in a second terminal
cd katerine-web
cp .env.example .env.local
npm install
npm run dev -- -p 3001
```

API docs: http://localhost:3000/api/swagger

### Photos

The food, kitchen and office photos are AI-generated for this portfolio demo. Photos are kept in a storage bucket, never in git. Locally the bucket is Azurite, the Azure Storage emulator, which `docker compose up -d` starts on port 10000. In the cloud it is Azure Blob Storage, and only the environment variables differ.

1. Put the original photos in `images/` at the repository root. The folder is ignored by git, and its file names must match `katerine-api/prisma/seed-data/photos.json`.
2. Copy the `AZURE_STORAGE_*` and `IMAGE_BASE_URL` lines from `.env.example` to `katerine-api/.env` if your `.env` predates them.
3. In `katerine-api/`, run `npm run photos:upload`. Add `-- <folder>` to upload from somewhere else. A rerun uploads only what changed.

Without the upload, or without `IMAGE_BASE_URL`, the site shows its placeholders.

---

## 🗺️ The Full Flow: From Browsing to Delivery

Here's how the whole app works end-to-end:

### 1. Browse & pick a plan

A customer lands on the website, browses the menu (filtered by category), and sees available subscription plans:

- **Subscription** — pick 5, 10, or 20 working days. The more days, the bigger the discount.
- **Bulk order** — order a large quantity (min. 20 packs) for a single date. Great for office events.
- **Custom** — no preset, just pick any dates and meals directly.

### 2. Schedule deliveries

After picking a plan, the customer chooses a start date. The system automatically generates valid delivery dates — skipping weekends, holidays, and respecting the lead time (a start date must be at least N days after today, and not already locked). The earliest start comes from `GET /api/scheduling/earliest-start`.

Each generated date becomes a **delivery slot**. The customer can skip individual slots if they don't need a meal that day.

### 3. Pick meals per slot

For each delivery slot, the customer decides what to eat. In subscription mode, they can assign different meals to different people (with names/labels) and attach addons (extra egg, dessert, drink, etc.). In bulk mode, it's one menu item with a quantity.

An estimated total is shown as they build the order — but the final price is always calculated by the server.

### 4. Checkout & pay

The customer reviews everything, picks a delivery address (saved in their account), and confirms the order. The server validates everything (minimum quantities, item availability, lead time and locked days), calculates the real total, and creates the order with status `PENDING_PAYMENT`.

The customer then pays. Currently this is a stub — just a button that flips the status to `CONFIRMED`. A real payment gateway (Midtrans or Stripe) would replace this.

### 5. Deliveries roll out

Each delivery slot has its own date. When a delivery day arrives, the admin can update the slot status: `SCHEDULED → OUT_FOR_DELIVERY → DELIVERED`. The customer can see which slots are still upcoming.

### 6. Modify future slots

Until the day locks, the customer can edit a future delivery slot — skip it, change the meal selection, or update addons. The server re-validates and re-calculates the price.

A personal order locks a day at the cutoff time (18:00 by default) on the evening before. An office order locks it on the previous working day. All times are Jakarta time. The server tells the client which slots are still editable.

### 7. Track & reorder

The customer can view their order history, see current order status, and cancel upcoming orders if needed.

---

## 🗺️ Backend API Quick Reference

| Purpose | Endpoint |
|---|---|
| Landing page info | `GET /api/company-profile` |
| Testimonials | `GET /api/testimonials` |
| Menu list | `GET /api/menu` |
| Subscription plans | `GET /api/batch-presets` |
| Preview delivery dates | `POST /api/orders/preview-schedule` |
| Available addons | `GET /api/addons` |
| Create order | `POST /api/orders` |
| Pay (stub) | `POST /api/orders/:id/pay` |
| My orders | `GET /api/orders` |
| Order detail | `GET /api/orders/:id` |
| Edit/skip a slot | `PATCH /api/orders/:id/slots/:slotId` |
| Cancel order | `PATCH /api/orders/:id/cancel` |

---

Built with NestJS + Next.js. Not production-ready — still in development.
