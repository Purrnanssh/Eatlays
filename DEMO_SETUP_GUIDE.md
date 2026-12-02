# EatLays — Local Prototype Setup & Seeding Guide

This guide explains how to run the integrated **EatLays** campus prototype (`Skip the Queue` + `Minute Man` + `Unified Demo Payments`) against an **isolated local MongoDB database** without touching shared remote clusters.

---

## 1. Prerequisites

- Node.js 20+ and npm
- Local MongoDB instance (e.g., `mongod` on `mongodb://127.0.0.1:27017/eatlays_dev` or local Docker MongoDB container)

> [!CAUTION]
> All prototype seed scripts enforce `seedGuard.js`. They refuse to run if `MONGO_URI` points to `mongodb+srv://`, any `mongodb.net` host, or databases named `noqueue`, `prod`, or `production`.

---

## 2. Environment Configuration

Copy `.env.example` into your local `.env` and configure local-only values:

```env
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/eatlays_dev
JWT_SECRET=replace_with_a_long_random_local_secret
PORT=5000

SKIP_QUEUE_DEMO_SEED_ENABLED=true
SKIP_QUEUE_ALLOWED_SEED_DBS=eatlays_dev,eatlays_test,eatlays_skip_queue_dev,eatlays_phase3_dev
EATLAYS_DEMO_PASSWORD=YourLocalDevPassword123!

SKIP_QUEUE_DEMO_PAYMENTS_ENABLED=true
MINUTEMAN_PAYMENT_MODE=mock
MINUTEMAN_PAYMENT_ENABLED=true
MINUTEMAN_LIVE_PAYMENTS_ENABLED=false
```

Optional client dev autofill convenience (`client/.env`, never commit):

```env
VITE_DEMO_PASSWORD=YourLocalDevPassword123!
```

---

## 3. Idempotent Seeding Commands

Run the full isolated seed sequence from `d:\EazyEats`:

```bash
npm run seed:all
```

Or run each module individually:

1. **Provision All 5 Role Accounts (`STUDENT`, `VENDOR`, `DELIVERY_PARTNER`, `ADMIN`, `MASTER_ADMIN`):**
   ```bash
   npm run seed:demo-accounts
   ```
2. **Seed Skip the Queue Food Courts, 7 Active Outlets, Vendor Ownership & Menus:**
   ```bash
   npm run seed:skip-queue
   ```
3. **Seed Minute Man 5 Hubs, 26 Hostels/Blocks & 28 Packaged Products (Integer Paise):**
   ```bash
   npm run seed:minuteman
   ```

Re-running any seed command is **idempotent**: it preserves existing users, manual menu/shop changes, and active Minute Man inventory levels while repairing or adding missing catalog entries.

---

## 4. Provisioned Demo Account Identifiers

All seeded passwords come exclusively from your local `EATLAYS_DEMO_PASSWORD` / `EATLAYS_DEMO_PASSWORDS_JSON` environment variables:

| Role | Email | Notes |
| --- | --- | --- |
| Student | `student@demo.com` | Linked to Boys Hostel 1 (`BH-1`), `Block A`, Room `204` |
| Vendor (NesCafe Campus & Kitchen Ette) | `vendor.nescafe@eatlays.local` | Primary Skip the Queue demo vendor |
| Vendor (Chai Sutta Bar & Belgian Waffle) | `vendor.chaisutta@eatlays.local` | Multi-outlet vendor example |
| Vendor (Protein House) | `vendor.proteinhouse@eatlays.local` | Single-outlet vendor |
| Vendor (Nand Juice) | `vendor.nandjuice@eatlays.local` | Single-outlet vendor |
| Vendor (Oven Express) | `vendor.ovenexpress@eatlays.local` | Single-outlet vendor |
| Delivery Partner | `partner@demo.com` | Approved active `MinuteManPartner` linked to `BH-1` / `LOC-CENTRAL` |
| Admin | `admin@demo.com` | Platform & campus admin console |
| Master Admin | `masteradmin@demo.com` | Master governance account |

---

## 5. Running the Application & Health Check

Start both backend and Vite frontend concurrently:

```bash
npm start
```

Verify API & DB health:

- Health check endpoint: `GET http://localhost:5000/api/health`
  - Returns HTTP `200` when MongoDB is connected (`readyState === 1`)
  - Returns HTTP `503` with redacted database diagnostics (`host`, `dbName`, `status`) if MongoDB is unavailable (the API server remains running without crashing).
- Unified Demo Payment capabilities: `GET http://localhost:5000/api/payments/demo/config`

---

## 6. Resetting Local Demo Data Safely

If you want to clear local dev collections **without touching Atlas**, ensure you are connected strictly to `mongodb://127.0.0.1:27017/eatlays_dev`, drop only that local database via `mongosh eatlays_dev --eval "db.dropDatabase()"`, and re-run `npm run seed:all`.
