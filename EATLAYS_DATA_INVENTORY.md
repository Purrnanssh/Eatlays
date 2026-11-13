# EatLays – User Data Collection Inventory (Phase 1)
**Document Status:** DRAFT – PRE-LAUNCH REVIEW REQUIRED  
**Platform Version:** 1.0 (Pre-Registration Prototype)  
**Last Updated:** November 2026  
**Auditor / Architect:** Senior Full-Stack Privacy & Security Engineering  

---

## 1. Overview & Context

EatLays is an independent campus food-ordering prototype designed to streamline canteen pre-orders and eliminate queue congestion at university food outlets (currently Lovely Professional University / campus testbed).

- **Entity Status:** Independent academic/campus prototype; **not** a registered company, startup, or DPIIT-recognized commercial entity.
- **Commercial Operations:** Prototype/test phase; zero commercial transactions. Payments are simulated (`DEMO_UPI` test PIN generator or manual `CASH_ON_PICKUP`).
- **Regulatory Framework in View:** Designed in accordance with the principles of **India's Digital Personal Data Protection Act, 2023 (DPDP Act 2023)**, specifically purpose limitation, data minimization, notice, consent tracking, user rights (access, correction, erasure), and reasonable security safeguards.

---

## 2. Comprehensive Data Collection Matrix

The following table inventory catalogs **every single data field** collected, processed, and stored by the EatLays prototype, verified directly against the MongoDB schemas and runtime controllers.

| Data Item | Database Model & Field | Type & Category | Required / Optional | Primary Purpose | Authorized Access | Third-Party Disclosure | Proposed Retention Period | Deletion / Erasure Requirement |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Full Name** | `User.name` | Personal Identifier | Required | User identification, greeting, counter pickup identification | User, Outlet Vendor (order slip), Campus Admin | None | Active life of account + 180 days post-closure | Erased upon account deletion request |
| **Email Address** | `User.email` | Contact / Auth Credential | Required | Account authentication, password reset, essential service notices | User, Campus Admin (support) | None (Self-hosted Node.js / MongoDB Atlas) | Active life of account | Erased upon account deletion request |
| **Password Hash** | `User.password` | Security Credential | Required | Cryptographic authentication via bcrypt (10 rounds salt) | Automated backend authentication only (never exposed) | None | Active life of account | Erased upon account deletion |
| **Account Role** | `User.role` | Access Control | Required | Role-based authorization (`STUDENT`, `TEACHER`, `VISITOR`, `VENDOR`, `ADMIN`) | System, User, Campus Admin | None | Active life of account | Erased upon account deletion |
| **University / College** | `User.college`, `User.collegeId` | Campus Affiliation | Required | Multi-campus partitioning and food court association | User, Canteen Vendors, Admin | None | Active life of account | Erased upon account deletion |
| **Registration Number** | `User.registrationNumber` | Institutional Identifier | Required for Students; Optional for others | Verifying authentic student identity and counter collection verification | User, Outlets, Campus Admin | None | Active life of account | Erased upon account deletion |
| **Teacher UID** | `User.teacherUID` | Institutional Identifier | Required for Faculty; Optional for others | Verifying authentic faculty identity | User, Outlets, Campus Admin | None | Active life of account | Erased upon account deletion |
| **Age** | `User.age` | Demographic | Optional / Role-specific | Campus demographic insights & age eligibility verification | User, Aggregated Admin Analytics | None | Active life of account | Erased upon account deletion |
| **Gender** | `User.gender` | Demographic | Required at registration | Demographic profile and personalization | User, System | None | Active life of account | Erased upon account deletion |
| **Academic Department** | `User.department` | Academic Profile | Optional | Tailoring menu suggestions and student community groupings | User, System | None | Active life of account | Erased upon account deletion |
| **Favorite Foods** | `User.favoriteFoods` | Functional Preference | Optional | In-app meal recommendations and quick re-ordering | User | None | Retained until user clears or deletes account | Removed immediately upon user action in Profile |
| **Favorite Outlets** | `User.favoriteFoodOutlets` | Functional Preference | Optional | Bookmarking favorite campus food kiosks | User | None | Retained until user clears or deletes account | Removed immediately upon user action in Profile |
| **Profile Photo** | `User.profileImage` | Biometric / Visual Media | Optional | Visual personalization in navbar and profile dashboard | User, Outlets (counter verification) | Stored locally on server disk (`/public/uploads/profiles/`) | Retained until replaced or deleted | Hard-deleted from disk and DB upon user removal or account deletion |
| **Order Items & Quantity** | `Order.items` (`MenuItem`, `quantity`, `price`, `subtotal`) | Transactional | Required for order | Food preparation, kitchen cooking tickets, token issuance | User, Assigned Canteen Vendor, Campus Admin | None | 90 days for operational logs; anonymized thereafter | Anonymized on user deletion; records kept for canteen reconciliation |
| **Pickup Method** | `Order.orderType` (`TAKEAWAY`, `DINE_IN`) | Operational | Required for order | Packaging prep (takeaway boxes vs. dining trays) | User, Canteen Vendor | None | 90 days operational life | Anonymized with order history |
| **Simulated Payment Mode** | `Order.paymentMethod` (`DEMO_UPI`, `CASH_ON_PICKUP`) | Transactional / Prototype | Required for order | Selecting test payment simulator or counter cash payment | User, Canteen Vendor | None (no external gateway active) | 90 days operational life | Anonymized with order history |
| **Order Status & PIN Token** | `Order.status`, `Order.orderNumber` | Operational / Security | Required for order | Counter pickup authorization, kitchen queue advancement | User, Canteen Vendor | None | 90 days operational life | Erased / anonymized with order history |
| **Terms Acknowledgement** | `ConsentRecord` (`TERMS_AND_CONDITIONS`) | Legal / Compliance | Required for registration | Evidencing acceptance of platform prototype terms | User, Compliance/Admin | None | 3 years post account closure (evidentiary compliance) | Retained as audit record with pseudonymized ID |
| **Privacy Notice Ack.** | `ConsentRecord` (`PRIVACY_NOTICE_ACKNOWLEDGEMENT`) | Legal / Compliance | Required for registration | Evidencing receipt of privacy disclosures per DPDP Act | User, Compliance/Admin | None | 3 years post account closure (evidentiary compliance) | Retained as audit record with pseudonymized ID |
| **Marketing Consent** | `ConsentRecord`, `User.privacyPreferences.marketingConsent` | Legal / Communication | Optional (Opt-in only, default OFF) | Optional announcements about campus food discounts/events | User, System | None | Active until withdrawn | Updated immediately upon user toggle; historical records retained for audit |
| **IP Address & User-Agent** | `ConsentRecord.ipAddress`, `ConsentRecord.userAgent` | Technical / Security | Automatic upon consent action | Evidencing authenticity of legal consent | Compliance/Admin | None | 3 years post consent action | Anonymized upon record expiry |

---

## 3. Client-Side Storage & Cookies Audit

Verification against the frontend codebase (`client/src/context/` and `client/src/hooks/`):

| Key Name | Storage Mechanism | Purpose | Expiration | Contains Sensitive Data? |
| :--- | :--- | :--- | :--- | :--- |
| `eatlays_token` | `window.localStorage` | Encrypted JWT token containing user `id` for session persistence across refreshes. | 30 days (JWT expiration) | No plaintext credentials; bearer token only. |
| `eatlays_demo_user` | `window.localStorage` | Optimistic UI hydration fallback cache for demo sessions / offline mode. | Persistent until Sign Out | Name, email, role, reg number cached locally in browser. |
| `eatlays_cart` | `window.localStorage` | Persisting selected food tray items across page navigation. | Persistent until checked out or cleared | Food item IDs, names, quantities, and selected shop ID. |
| `eatlays_demo_orders` | `window.localStorage` | Local caching of placed test orders in demo/offline mode. | Persistent until browser cache cleared | Test order numbers and selected menu items. |
| **HTTP Cookies** | *None* | No HTTP cookies are currently set, read, or transmitted by the frontend or backend. | N/A | N/A |

---

## 4. Third-Party Infrastructure & Data Processors

1. **MongoDB Atlas (Database Cloud Host):**
   - **Role:** Data Host / Processor.
   - **Data Stored:** User accounts, hashed passwords, canteen menus, order logs, consent records.
   - **Data Location:** AWS/GCP Mumbai (ap-south-1) cluster configuration recommended.
   - **Security:** TLS in transit, AES-256 at rest, IP whitelisting.

2. **Google Fonts (CDN):**
   - **Role:** Web font delivery (`Inter` and `Manrope`).
   - **Data Transmitted:** Client IP address and browser User-Agent as part of standard HTTP GET requests for CSS/WOFF2 font assets.
   - **No cookies or user account data is transmitted.**

3. **External Payment Processors:**
   - **Current Status:** **NONE.** Prototype utilizes local mock `DEMO_UPI` (400ms frontend timer) and `CASH_ON_PICKUP`.
   - **Future Integration Notice:** If a commercial gateway (e.g., Razorpay / Cashfree / Stripe) is introduced, this inventory must be updated prior to deployment.

4. **Analytics & Tracking Pixels:**
   - **Current Status:** **NONE.** No Google Analytics, Meta Pixel, Hotjar, Mixpanel, or telemetry trackers exist in the repository.

---

## 5. User Privacy Rights & Operational Procedures

Under DPDP Act 2023 principles, users of EatLays are afforded the following technical and operational mechanisms:

1. **Right to Access & Data Portability:**
   - Users can view their complete profile in `/profile`.
   - Users can trigger a complete JSON data export via `GET /api/privacy/export`.

2. **Right to Correction:**
   - Users can update their name, age, gender, registration number, college, department, and favorite foods directly from the Profile interface.

3. **Right to Withdraw Consent:**
   - Optional marketing communications consent can be toggled on or off at any time under **Privacy & Consent Preferences** in `/profile`. Withdrawal is processed immediately without affecting access to core food-ordering functionality.

4. **Right to Erasure / Account Deletion:**
   - Users can submit an account erasure request via `POST /api/privacy/request`.
   - Personal identifiers (`name`, `email`, `registrationNumber`, `profileImage`) are queued for immediate deletion.
   - Uploaded profile images are physically unlinked and unlinked from the server disk.
   - Order history records are scrubbed of personal identification and converted to anonymized records for canteen accounting reconciliation.

---

## 6. Review & Compliance Status

- **Status:** **DRAFT – PRE-LAUNCH REVIEW REQUIRED**
- **Action Required Prior to Commercial Launch:**
  - Appoint a designated Project Lead / Grievance Officer.
  - Define exact legal entity if commercialized.
  - Configure data retention auto-purge cron jobs in MongoDB Atlas.
  - Integrate an authorized payment aggregator with formal Merchant Agreement and PCI-DSS compliance before accepting real funds.

