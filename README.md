# EatLays

**Skip the Queue. Get Campus Essentials in a Minute.**

EatLays is a unified campus commerce prototype built with React 19, Vite 8, Express 5, Socket.IO 4, and MongoDB/Mongoose 9. It brings together two integrated operational modules under one shared authentication, RBAC, and simulated payment platform:

1. **Skip the Queue** — Campus restaurant and canteen pre-ordering across Campus Café and Apartment Food Courts with live vendor kitchen queues and 4-digit counter pickup PINs.
2. **Minute Man** — Hostel-room convenience & grocery delivery across 26 campus residences (`BH-1`–`BH-13`, `GH-1`–`GH-12`, and `UNI-APT-1`), backed by 5 zonal fulfilment hubs, atomic inventory reservation, peer student delivery partners, OTP handover confirmation, integer-paise financial ledgers, and real-time Socket.IO status updates.

---

## Project Status

**EatLays is a full-stack integrated campus prototype.**  
All core ordering, inventory, vendor management, partner delivery, financial reconciliation, privacy compliance, and simulated demo payments (`DEMO_UPI`, `DEMO_CARD`, `CASH_ON_PICKUP`, `CASH_ON_DELIVERY` / `PAY_AFTER_DELIVERY`) are wired end-to-end. Live financial settlement and production payment gateways remain disabled by default (`MINUTEMAN_LIVE_PAYMENTS_ENABLED=false`).

---

## Core Modules & Features

### 1. Skip the Queue (Campus Canteen Pre-Ordering)
- **Active Prototype Outlets:** 7 active, database-persisted outlets across Campus Café (`NesCafe`, `Kitchen Ette`, `Chai Sutta Bar`, `Protein House`, `Nand Juice`, `Belgian Waffle`) and Apartment Food Courts (`Oven Express`) with persisted menus (`isShowcaseOnly: false`, `isOrderable: true`), plus clear non-orderable handling for unprovisioned/showcase entries.
- **Student Workflow:** Browse outlets, filter live menus, manage tray (`CartContext`), choose `TAKEAWAY` or `DINE_IN`, pay via `DEMO_UPI`, `DEMO_CARD`, or `CASH_ON_PICKUP`, and track pickup counter PIN & live kitchen stages.
- **Multi-Outlet Vendor Dashboard:** Real-time dashboard (`VendorDashboard.jsx`) wired directly to backend APIs (`/api/shops/vendor/my-shops`, `/api/orders/vendor`, `/api/menu`, `/api/shops/:id`):
  - Switch between owned outlets seamlessly.
  - Manage incoming order Kanban tickets (`PENDING` → `ACCEPTED` → `PREPARING` → `READY` → `COMPLETED` / `REJECTED`) with atomic transition guards (`409` race conflict protection) and unpaid digital-order handover blocks.
  - Create, edit, toggle stock availability, and delete persisted menu items, plus toggle outlet open/closed state and preparation times.

### 2. Minute Man (Hostel Doorstep Essentials & Grocery Delivery)
- **26 Campus Residences & 5 Fulfilment Hubs:** Supports all 13 Boys Hostels (`BH-1`–`BH-13`), 12 Girls Hostels (`GH-1`–`GH-12`), and University Apartments (`UNI-APT-1`) mapped across `LOC-CENTRAL`, `LOC-SOUTH`, `LOC-NORTH-GIRLS`, `LOC-EAST-GIRLS`, and `LOC-APARTMENTS`.
- **28-SKU Packaged Essentials Catalogue:** Snacks, Instant Noodles, Beverages & Energy Drinks, Daily Essentials, Breakfast & Spreads, Personal Care, and Hostel Essentials — stored and computed strictly in **integer paise** (`sellingPrice`, `purchaseCost`).
- **Atomic Stock Reservation & Expiry Worker:** Reserves inventory atomically per hub upon order placement and automatically restores expired reservations via `reservationExpiryWorker`.
- **Peer Delivery Partner Flow:** Student delivery partners apply for onboarding, get approved (`DELIVERY_PARTNER`), receive smart order allocations, verify handover using the student's 4-digit delivery OTP, and accrue `1500` paise (`₹15.00`) per delivery.
- **Master Admin Financial Console:** Dedicated read-only financial oversight views for Prepaid Payments, Offline Collections, Partner Earnings, Refunds, Settlement Batches, and Channel Reconciliation.

### 3. Unified Demo Payment Sandbox (`DEMO PAYMENT — NO REAL MONEY WILL BE CHARGED`)
- **Shared Adapter & UI (`UnifiedDemoPaymentModal.jsx` + `/api/payments/demo/*`):** Supports `DEMO_UPI`, `DEMO_CARD`, `CASH_ON_PICKUP` (Skip the Queue), and `CASH_ON_DELIVERY` / `PAY_AFTER_DELIVERY` / `PREPAID` (Minute Man).
- **Safe Simulation Controls:** Allows testing **Simulate Payment Success**, **Simulate Payment Failure**, and **Retry Demo Payment** without ever collecting real card numbers, CVVs, or UPI PINs, and strictly refuses simulated success outcomes in `NODE_ENV=production` or when `MINUTEMAN_LIVE_PAYMENTS_ENABLED=true`.

### 4. Authentication, Resilience & Privacy
- **5 Canonical Roles:** `STUDENT` (plus `TEACHER`/`VISITOR` campus access), `VENDOR`, `DELIVERY_PARTNER`, `ADMIN`, and `MASTER_ADMIN`.
- **Graceful Degradation & Health Check:** `connectDB()` handles connection outages without crashing the Express process, returning HTTP `503` cleanly on DB-backed endpoints and exposing credential-redacted database health telemetry at `GET /api/health`.
- **DPDP Privacy & Consent Controls:** Tracks initial Terms & Privacy notice acknowledgements, marketing preferences, consent history, JSON user data exports, and erasure requests.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, Tailwind CSS, React Router 7, Framer Motion, Lucide React, Socket.IO Client, React Hot Toast |
| **Backend** | Node.js, Express 5, Mongoose 9, Socket.IO 4, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Multer |
| **Database** | MongoDB (isolated local database for development/seeding; replica set support for transactional settlement workflows) |
| **Tooling & Quality** | `oxlint`, Concurrently, custom Node HTTP + isolated Mongoose E2E & regression test suites |

---

## System Architecture

```mermaid
graph TD
    Users["Students / Vendors / Delivery Partners / Admins"]
    Frontend["React 19 + Vite 8 Client"]
    API["Express 5 REST API + Socket.IO"]
    SkipQueue["Skip the Queue Module<br/>(Shops, Menus, Counter Orders)"]
    MinuteMan["Minute Man Module<br/>(28-SKU Catalog, Atomic Stock, Partner OTP, Ledger)"]
    DemoPay["Unified Demo Payment Adapter<br/>(DEMO_UPI / DEMO_CARD / Cash)"]
    DB[("MongoDB")]

    Users -->|UI + Real-Time Updates| Frontend
    Frontend -->|REST + WebSockets| API
    API --> SkipQueue
    API --> MinuteMan
    API --> DemoPay
    SkipQueue --> DB
    MinuteMan --> DB
    DemoPay --> DB
```

---

## Security & Integrity Highlights

- **JWT & Session Invalidation:** Protects routes via Bearer JWT verification plus live database checks against `tokenVersion` and `isActive`.
- **Privilege Escalation Prevention:** Public registration is restricted strictly to campus consumer accounts (`STUDENT`, `TEACHER`, `VISITOR`); `ADMIN`, `MASTER_ADMIN`, `VENDOR`, and `DELIVERY_PARTNER` elevation is controlled via admin/seed workflows.
- **Vendor Ownership Isolation:** All vendor shop, menu, and order queries/mutations derive authorization exclusively from persisted `Shop.vendorId === req.user._id`.
- **Server-Authoritative Pricing & Payment State:** Client-supplied item prices, totals, discounts, and `PAID` flags are ignored on order creation and payment endpoints.
- **Seed Write Guard (`seedGuard.js`):** All development seeders abort automatically if `MONGO_URI` targets `mongodb+srv://`, any `mongodb.net` host, or protected databases such as `noqueue` or `production`.

---

## API Overview

| Domain | Key Endpoints |
| --- | --- |
| **System Health** | `GET /api/health` |
| **Auth & Profile** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `/api/profile/*`, `/api/privacy/*` |
| **Skip the Queue** | `GET /api/shops`, `GET /api/shops/vendor/my-shops`, `PUT /api/shops/:id`, `GET /api/shops/:shopId/menu`, `POST/PUT/DELETE /api/menu/*` |
| **Food Orders** | `GET /api/orders/config`, `POST /api/orders`, `POST /api/orders/:id/demo-payment`, `GET /api/orders/my-orders`, `GET /api/orders/vendor`, `PUT /api/orders/:id/status` |
| **Unified Demo Payments** | `GET /api/payments/demo/config`, `POST /api/payments/demo/process` |
| **Minute Man** | `GET /api/minuteman/hostels`, `GET /api/minuteman/my-destination`, `GET /api/minuteman/products`, `POST /api/minuteman/cart/validate`, `POST /api/minuteman/orders`, `/api/minuteman/payments/*`, `/api/minuteman/partner/*`, `/api/minuteman/admin/*` |

---

## Quick Start (Isolated Local Prototype)

### Prerequisites
- Node.js 20+ and npm
- Local MongoDB instance (e.g., `mongodb://127.0.0.1:27017/eatlays_dev`)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/ShivanshCode18/Eatlays.git
cd Eatlays
npm install
npm --prefix client install
npm --prefix server install
```

### 2. Configure Local Environment
Copy `.env.example` to `.env` (never commit `.env`):
```bash
cp .env.example .env
```
Set `MONGO_URI=mongodb://127.0.0.1:27017/eatlays_dev`, a local `JWT_SECRET`, and a local dev password (`EATLAYS_DEMO_PASSWORD`, >= 8 chars). See [DEMO_SETUP_GUIDE.md](DEMO_SETUP_GUIDE.md) for the complete list of provisioned demo accounts (`student@demo.com`, `vendor.nescafe@eatlays.local`, `partner@demo.com`, `admin@demo.com`, `masteradmin@demo.com`) and optional `VITE_DEMO_PASSWORD` client quick-fill config.

### 3. Run Idempotent Demo Seeders
```bash
npm run seed:all
```
Or run individually:
```bash
npm run seed:demo-accounts   # All 5 roles + BH-1 student residence + approved Delivery Partner
npm run seed:skip-queue      # 24 outlets (7 active orderable + 5 vendor owners + persisted menus)
npm run seed:minuteman       # 5 hubs, 26 hostels, 28 integer-paise grocery & essentials SKUs
```

### 4. Start Frontend & Backend
```bash
npm start
```
- **Frontend (Vite):** `http://localhost:5173`
- **Backend API (Express):** `http://localhost:5000`
- **Health Diagnostics:** `GET http://localhost:5000/api/health`

---

## Automated Verification Suites

The repository includes standalone verification suites runnable with isolated test doubles (no shared database required):

- `node test_integrated_prototype_e2e.js` — Integrated HTTP E2E suite (auth resilience, `/api/health`, 5-role login, Skip the Queue 7 outlets, multi-outlet vendor CRUD/isolation, unified demo payment failure->retry->success, Minute Man 28-SKU integer-paise catalog & atomic reservation)
- `node test_phase1_auth_rbac.js` — Authentication fail-closed checks & RBAC matrix
- `node test_phase1_privacy.js` — DPDP consent, data export & erasure verification
- `node test_phase2_skip_queue_security.js` — Skip the Queue payment, ownership & vendor isolation security
- `node test_phase2_2_acceptance_remediation.js` — Atomic order transition concurrency (`409`) & capability fail-closed checks
- `node test_phase3_1_seed_foundation.js` — `MenuItem` partial unique index & idempotent seeder guarantees

Frontend linting and production build:
```bash
npm --prefix client run lint
npm --prefix client run build
```

---

## Screenshots

### EatLays Landing Page (Skip the Queue Hero & Quick Demo Access)
![Landing Page](docs/screenshots/landing.png)

### Minute Man Hostel Coverage & Featured Campus Outlets
![Minute Man Overview & Campus Dining](docs/screenshots/how-it-works.png)

### Unified 5-Role Sign In (Student, Vendor, Partner, Admin, Master Admin)
![Login](docs/screenshots/login.png)

### Campus Identity & Registration
![Registration](docs/screenshots/register.png)

### Skip the Queue — Campus Food Outlets & Live Queue Tracker
![Campus Food Outlets](docs/screenshots/shops.png)

### Minute Man — Hostel Room Essentials & Live Hub Stock
![Minute Man Grocery Store](docs/screenshots/minuteman.png)

### Unified Simulated Demo Payment Gateway (`DEMO_UPI` / `DEMO_CARD`)
![Unified Demo Payment Modal](docs/screenshots/demo-payment.png)

### Live Pickup Counter PIN & Order Status Tracking
![Order Tracking](docs/screenshots/order-tracking.png)

### Live Multi-Outlet Vendor Operations Dashboard
![Vendor Dashboard](docs/screenshots/vendor-dashboard.png)

---

## Future Roadmap

- Live production UPI / Razorpay webhook settlement activation (gated by `MINUTEMAN_LIVE_PAYMENTS_ENABLED`)
- Web push notifications for pickup counter readiness and doorstep arrival
- Predictive kitchen preparation-time estimation during peak lecture breaks
