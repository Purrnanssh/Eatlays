# EatLays — Capstone Project-I (CSE339) Report Verification Checklist

**Audit Date:** December 8, 2026  
**Repository Audited:** `/Users/purrnansshlal/code/Eatlays` (HEAD commit `11234b9`)  
**Audited Deliverables:**
- Deliverable 1: `EatLays_Capstone_Project_I_Report_CSE339.docx`
- Deliverable 2: `EatLays_Capstone_Project_I_Report_CSE339.pdf`
- Deliverable 3: `diagrams/*.mmd` (9 editable Mermaid source files + rendered high-DPI PNGs)
- Deliverable 4: `EatLays_Report_Verification_Checklist.md` (this document)
- Embedded Live Evidence: `screenshots/*.png` (11 freshly captured, host-verified live UI screenshots)

---

## 1. Fourteen-Point Quality Control Review (Master Prompt Section 13)

| # | Quality Criterion | Status | Verification Evidence |
|---|---|---|---|
| 1 | Follows exact LPU CSE339 university chapter structure (Ch. 1–4 + prescribed subsections) | PASS | Retains exact hierarchy: Front Matter → Ch. 1 (1.1, 1.2, 1.3, 1.3.1) → Ch. 2 (2.1, 2.2, 2.3, 2.4) → Ch. 3 (3.1, 3.1.1, 3.1.2, 3.2) → Ch. 4 → References → Appendix A. No unauthorized Implementation/Results/Future Scope chapters added. |
| 2 | Every described feature exists in source code or has explicit partial/planned status | PASS | All 36 functional requirements (FR-01–FR-36) carry explicit implementation status (`Implemented & Verified`, `Implemented (Backend Complete; Partial Frontend UI)`, `Implemented (Prototype / Sandbox)`, or `Partially Implemented`). |
| 3 | System architecture diagram matches actual repository | PASS | Figure 3.1 (`02_system_architecture.mmd`) maps exact verified React 19/Vite 8/Tailwind 3.4 frontend, Vercel `/api/*` proxy, Express 5 + Socket.IO 4 backend, `authMiddleware.js`, domain services, 29 MongoDB collections, and `GatewayFactory`. |
| 4 | ER diagrams match actual Mongoose schemas | PASS | Figures 3.3, 3.4, and 3.5 (`03a`, `03b`, `03c`) model all 29 genuine Mongoose schemas (7 root + 22 Minute Man) with exact field names, primary keys, unique/partial indexes, and cardinalities. Zero invented collections. |
| 5 | DFDs (Levels 0, 1, 2) are logically consistent | PASS | Figures 3.6, 3.7, and 3.8 (`04`, `05`, `06`) maintain consistent external entities, process numbering (0.0 → 1.0–9.0 → 5.1–8.3), and data store conservation (D1–D6). |
| 6 | Database fields, types, indexes, and relationships are accurate | PASS | Table 3.2 documents all 29 collections verified directly from `server/src/models/*.js` and `server/src/models/minuteman/*.js`, explicitly identifying MongoDB as document-oriented and detailing embedded snapshots vs. ObjectId references. |
| 7 | Financial calculations and weekly settlement policies are accurate | PASS | Verified exact integer-paise representation (`Rs. 1 = 100 paise`, `1500 paise = Rs. 15.00` partner earning, `1000 paise` default delivery fee, `30000 paise` PAD cap), 6 isolated ledgers, Monday `00:00:00` – Sunday `23:59:59` `Asia/Kolkata` window, admin approval, manual payouts, and immutable batch hooks. |
| 8 | Payment gateway limitations are clearly explained | PASS | Explicitly documents `MINUTEMAN_LIVE_PAYMENTS_ENABLED=false` and `MINUTEMAN_PAYMENT_MODE=mock`; distinguishes simulated demo payments (`DEMO_UPI`, `DEMO_CARD`), Pay-After-Delivery offline collection, and disabled live Razorpay integration. |
| 9 | Testing results are supported by direct evidence and not artificially combined | PASS | Table 2.7 separates historical milestone test suites (verified in git commit `57e07e9`) from live isolated executions run on December 8, 2026, transparently reporting both passes and the 3 static-check regressions caused by later UI/routing commits. |
| 10 | Milestones are presented chronologically and grounded in Git history | PASS | Chapter 4 Table 4.1 and Figure 4.1 (`07_gantt_schedule.mmd`) align with verified Git commit dates (Sep 19, Nov 13, Dec 3, Dec 4, Dec 6, 2026) and clearly label estimated academic planning/finalization windows. |
| 11 | Incomplete features and audit defects are honestly identified | PASS | Explicitly documented in Section 1.3, Table 2.1–2.5, Section 4.2, and Section 6 below. |
| 12 | Formal academic English, formatting, and typography verified | PASS | Times New Roman throughout (16pt Chapter, 14pt Section, 13pt Subsection, 12pt Body, 1.5 line spacing, justified body paragraphs, A4 margins, Roman front-matter numbering, Arabic main-body numbering, zero emojis, zero conversational filler). |
| 13 | All figures, tables, and sections are numbered consistently | PASS | Continuous chapter-based numbering across all 20 figures (Figures 1.1–1.7, 2.1–2.4, 3.1–3.8, 4.1) and 13 tables (Tables 1.1, 2.1–2.7, 3.1–3.2, 4.1–4.2, A.1–A.2), cross-referenced in prose and indexed in TOC/LOF/LOT. |
| 14 | References are authentic with genuine URLs | PASS | 15 verified technical documentation links and canonical software engineering textbooks (Pressman, Sommerville, Kleppmann); zero fabricated journal papers or authors. |

---

## 2. Information Verified Directly from Current Source Code

- **Technology Stack Versions (`package.json`, `client/package.json`, `server/package.json`):** React `19.2.8`, Vite `8.2.2`, Tailwind CSS `3.4.19`, React Router DOM `7.18.3`, Framer Motion `13.2.0`, Lucide React `1.39.0`, Axios `1.20.0`, Socket.IO `4.8.4` (client & server), Express `5.2.1`, Mongoose `9.9.4`, `jsonwebtoken 9.0.3`, `bcryptjs 3.0.3`, Multer `2.3.0`, Razorpay SDK `2.9.8`, `oxlint 1.79.0`, Concurrently `10.0.5`.
- **Database Schema Count & Structure (`server/src/models/`):** Exactly **29 Mongoose models** (7 core/Skip the Queue + 22 Minute Man), with `mongoose.set('bufferCommands', false)` in `server/src/config/db.js`.
- **Catalogues & Spatial Scale (`server/src/seed/` & `server/src/utils/`):**
  - Skip the Queue: 1 College (LPU), 2 Food Courts (`Campus Café`, `Apartment Food Courts`), **24 catalogued outlets** (7 active `ORDERABLE_PROTOTYPE` assigned to 5 demo vendors, 15 `UNASSIGNED_NON_OPERATIONAL` with menus, 2 `SHOWCASE_ONLY_NO_MENU`), 18 brand menu sets totaling **652 dishes** priced in INR Rupees.
  - Minute Man: **5 Fulfilment Hubs** (`LOC-CENTRAL`, `LOC-SOUTH`, `LOC-NORTH-GIRLS`, `LOC-EAST-GIRLS`, `LOC-APARTMENTS`), **26 Hostels** (`BH-1`–`BH-13`, `GH-1`–`GH-12`, `UNI-APT-1`), **66 Blocks**, **16 active grocery aisles**, and **148 integer-paise SKUs** (28 core + 120 extended).
- **UI Design System Evolution (`client/tailwind.config.js`, `client/index.html`, `client/src/index.css`):** Evolved from initial dark ink (`#1C1B1F`) / lime (`#A7D129`) theme to the current December 2026 light editorial theme (`#FFFFFF` canvas, `#F7F7F7` surface, `#222222` charcoal ink, `#E23744` brand crimson, `#16A34A` fresh green, `Figtree` font family).
- **Monetary Unit Architecture:** All Minute Man models strictly enforce integer paise (`Number.isInteger`). Legacy Skip the Queue `MenuItem` and `Order` models still store numeric Rupee values; `server/src/scripts/migrateMonetaryToPaise.js` converts Minute Man collections only.
- **Live Automated Verification Executed on December 8, 2026 (Local Isolated Doubles; Zero Atlas Writes):**
  - `node test_phase1_auth_rbac.js`: **18/18 PASSED**
  - `node test_phase1_privacy.js`: **13/13 PASSED**
  - `node test_phase2_skip_queue_security.js`: **24/24 PASSED**
  - `node test_phase2_2_acceptance_remediation.js`: **15/17 PASSED** (all 13 backend concurrency/ownership/config tests passed; Tests 14 & 17 failed on outdated frontend static source-string regexes after commits `ee730b2` and `11234b9`)
  - `node test_phase3_1_seed_foundation.js`: **14/14 PASSED**
  - `node test_integrated_prototype_e2e.js`: **19/19 PASSED**
  - `node test_production_auth_connectivity.js`: **17/18 PASSED** (all 17 functional/60s cold-start/consent-rollback/bootstrap tests passed; Test 17 failed because uncommitted local showcase working-tree edits reintroduced demo cards into `Login.jsx`)
  - `npm --prefix client run build`: **PASSED** (Vite 8.2.2 built production bundle in `1.84 s`, 0 errors)
  - `npm --prefix client run lint`: **0 errors** (non-blocking warnings for unused legal icons and React Compiler `set-state-in-effect` hints)
- **Live Screenshots Captured Directly via Browser Subagent against `http://127.0.0.1:5178` (`eatlays_dev`):** All 11 screenshots (`ss_01_landing.png` through `ss_10_admin_hostels.png`) verified with zero console errors and zero failed API calls.

---

## 3. Information Verified from Historical Git Commits and Milestone Suites

- **Git Chronology (`git log`):**
  - `2026-09-19` (`f518da8`–`70696dd`): Initial monorepo, schemas, REST APIs, JWT/RBAC, seeders, React SPA, and architecture/API docs.
  - `2026-11-13` (`b3a3283`): Phase 1 DPDP Act 2023 privacy and legal foundation + `EATLAYS_DATA_INVENTORY.md`.
  - `2026-12-03` (`57e07e9`, `201eb51`): Integrated EatLays application publication (included Minute Man M1–M7.2.3.2 suites in `57e07e9` prior to milestone-script cleanup in `201eb51`).
  - `2026-12-04` (`5d1d91a`, `ee730b2`, `c9cce1e`, `dfd136b`, `5d8298e`, `570e7e7`, `575b16d`, `29aabcb`): Vercel `/api` proxy, 60 s cold-start Axios timeout, UI revamp, Craving Dish Explorer, mobile responsiveness, consent rollback, deployment student bootstrap, and production registration error surfacing (`29aabcb`).
  - `2026-12-06` (`2f3825a`, `55e600b`, `11234b9`): Local dish/kitchen image catalog, upstream merge, and redesigned `ShopDetails` menu/tray UI.
- **Historical Milestone Suites Inspected via `git show 57e07e9:<file>`:**
  - `test_milestone1.js`, `test_milestone3_1.js`, `test_milestone5.js`, `test_milestone6.js` verified as genuine historical suites corresponding to M1 (14/14), M3.1 (20/20), M5 (20/20), and M6 (40/40).
  - `run_milestone7_regression.js` and `test_milestone7_phase7_2_3.js` / `7_2_3_1.js` / `7_2_3_2.js` verified exact defect codes: `SEC-01`, `PRIV-01`, `PERF-01`, `FIN-01`, `FIN-02`, `CFG-01`, `API-01`, `PAG-01`, refund two-reference attribution, collections KPI `$match`-before-`$group` consistency, and the 18-state / 7-bucket mutually exclusive earnings matrix.

---

## 4. Missing Details Requiring User Input (Placeholders in Report)

Replace the following clearly marked bracketed placeholders in the DOCX (and re-export PDF if edited) prior to university submission:

1. **`[Student Name 1]` / `[Student Name 2 — Optional / Remove if Solo]`** — Title Page, Certificate, Declaration, Acknowledgement.
2. **`[Registration Number 1]` / `[Registration Number 2]`** — Title Page, Certificate, Declaration, Acknowledgement.
3. **`[Section]`** — Title Page student block.
4. **`[Faculty Guide Name]`**, **`[Designation]`**, and **`[Faculty UID]`** — Title Page, Certificate, Declaration, Acknowledgement.
5. **`[Head of Department Name]`** — Certificate and Acknowledgement.
6. **`[Academic Session — e.g., 2026–2027]`** and **`[Month, Year — e.g., December 2026]`** / **`[DD/MM/YYYY]`** — Title Page, Certificate, Declaration.
7. **External Documentation Verification:** The standalone markdown report `EATLAYS_PHASE_1_AUTH_RBAC_IMPLEMENTATION_REPORT.md` referenced in background notes was not present in the local Git repository clone (its corresponding verification code `test_phase1_auth_rbac.js` IS present and verified 18/18 passed).
8. **External Deployment Status:** Live reachability of `https://eatlays.onrender.com` and the Vercel production URL was not externally probed during this audit; the report accurately documents them as configured deployment targets rather than verified live production instances.

---

## 5. Unsupported Claims Explicitly Prevented

- **Did NOT claim** live Razorpay payments are active (`MINUTEMAN_LIVE_PAYMENTS_ENABLED=false`).
- **Did NOT claim** automated bank/UPI partner payouts exist (payouts are manual external disbursements with immutable reference logging).
- **Did NOT claim** all 24 campus food outlets are commercially onboarded (only 7 are active demo-vendor orderable outlets; 15 are unassigned/inactive and 2 are empty showcase entries).
- **Did NOT invent** load-test throughput, latency percentiles, queue-reduction percentages, user adoption counts, or monetary project costs.
- **Did NOT combine** historical and current test suite counts into a single inflated total (reported independently in Table 2.7 with clear environment classification).
- **Did NOT claim** local in-memory tests prove production readiness.

---

## 6. Code-Verified Incomplete Features & Technical Debt (Actionable Engineering Backlog)

The following genuine defects and partial implementations were discovered directly in the audited source code and are transparently flagged here (and summarized appropriately in the report) so they can be resolved in Capstone Project-II before commercial deployment:

1. **Client-Side Demo Credentials Reintroduced (`client/src/pages/Login.jsx`, `client/src/data/demoAccounts.js`):** Uncommitted local working-tree showcase edits (visible in `git status`) reintroduced hardcoded frontend showcase logins (`user2@email.com` / `admin@eatlays.com`) creating `demo-session:*` tokens. Although backend `protect` strictly rejects synthetic tokens, this breaks `test_production_auth_connectivity.js` Test 17 and must be removed for production hygiene.
2. **Fresh-DB Seeder Validation Mismatch (`server/src/utils/seedMinuteMan.js:24-35`):** Step 1 creates `MinuteManSetting` using Rupee numbers (`10`, `15`, `300`), which violates `MinuteManSetting.js` paise validation (`maxPayAfterDeliveryOrderValue: { min: 5000 }`) on a completely empty database (existing `eatlays_dev` already had a settings doc so `seed:all` skipped Step 1). Fix: update defaults to `1000`, `1500`, `30000`.
3. **Allocation Engine Virtual Query & Double Increment (`server/src/services/minuteman/allocationEngine.js:71, 163, 358-361`):** Queries Mongoose virtual `activeOrdersCount` instead of persisted field `currentActiveOrders`, and increments both `partner.currentActiveOrders += 1` and `partner.activeOrdersCount += 1` in `handlePartnerAccept` (incrementing the underlying counter twice).
4. **Legacy UI 100× Paise Display Bugs:**
   - `client/src/components/admin/minuteman/MMOverviewView.jsx` (lines 56–62) displays raw paise with `₹` prefix without dividing by 100.
   - `client/src/components/admin/minuteman/MMPaymentsView.jsx` (lines 51, 59, 91, 131) displays raw paise without dividing by 100.
   - `client/src/pages/minuteman/partner/PartnerDashboard.jsx` (line 570) renders `₹{earn?.amount}` without `/ 100`.
   - `client/src/components/admin/minuteman/MMSettingsView.jsx` sends raw Rupee values to paise-validated `PUT /api/minuteman/admin/settings`.
5. **Minor Backend Service Discrepancies:**
   - `server/src/services/minuteman/payments/refundService.js:346` invokes `socketService.sendToAdmin(...)` (singular) instead of exported `sendToAdmins(...)` (plural).
   - `server/src/services/payments/demoPaymentAdapter.js:382` writes `gatewayProvider: 'MOCK_SIMULATOR'`, which is absent from `MinuteManPayment.js`'s `gatewayProvider` enum (`['RAZORPAY', 'MOCK', 'SIMULATED_STUDENT_GATEWAY', 'NONE']`).
   - `server/src/config/paymentConfig.js` omits `'DEMO_CARD'` from `GET /api/orders/config`'s `supportedPaymentMethods` list even though `orderController.js` and `demoPaymentAdapter.js` accept it.
   - `server/src/controllers/minuteman/orderController.js:268-286` creates `MinuteManEarning` directly on OTP verification rather than calling `EarningService.recordDeliveryEarning` (omitting initial `auditHistory`).
6. **Frontend Workflow Gaps & Placeholder Views:**
   - `LiveOrderStatus.jsx` (`/student/order-status`) and `AdminPartnerPortal.jsx` (`/admin`) are client-side demo/localStorage views making zero backend API calls.
   - `VendorDashboard.jsx` exposes a `"Reject"` button on `ACCEPTED` orders (backend rejects `ACCEPTED -> REJECTED` with HTTP 400); Inventory, Recipes, Suppliers, Analytics, Reports, and Staff tabs are mocks/placeholders.
   - `MMEarningsView.jsx` still renders an individual `"Record Payout"` button wired to deprecated `POST /api/minuteman/admin/earnings/:id/payout` (always HTTP 400).
   - `FinancialDashboardPage.jsx` pathname detection overrides `?tab=` query navigation when entered via direct subpaths like `/admin/collections`.
   - `Register.jsx` still offers a `VENDOR` role option that backend `POST /api/auth/register` rejects with 403.
   - No frontend UI is yet wired for partner offline collection submission, student collection confirmation/dispute, student refund requests, or Master Admin write actions (refund approval, reconciliation execution, earning holds).
   - `privacyController.submitPrivacyRequest` logs a synthetic `REQ-XXXXXX` ticket to console rather than automating DB record scrubbing/anonymization.
   - Legal pages (`pages/legal/*.jsx`) contain outdated copy referencing `"Inter/Manrope"` fonts, `"neo-lime"` theme, and `"We do not provide hostel doorstep delivery"`.
