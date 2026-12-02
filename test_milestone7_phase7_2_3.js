/**
 * EatLays Minute Man - Milestone 7, Phase 7.2.3 Comprehensive Verification Suite
 * Security, Financial Correctness, Query Performance, and Read-Only Invariance
 *
 * Covers:
 * Level A: Unit verification of formatters, mathematical edge cases, status semantics, and schema mappings
 * Level B: HTTP integration verification of Master Admin boundaries (SEC-01), ordinary admin isolation,
 *          PII & secret protection (PRIV-01), server-side pagination, and aggregation queries (PERF-01)
 * Level C: Frontend code integrity, 100x inflation elimination (FIN-01), missing value fallback (FIN-02),
 *          configuration parity (CFG-01), and read-only invariants
 *
 * Strictly read-only: ZERO mutations to MongoDB Atlas 'noqueue' database.
 */

const path = require('path');
// Ensure server node_modules are resolvable
module.paths.push(path.resolve(__dirname, 'server/node_modules'));

const assert = require('assert');
const fs = require('fs');
const EventEmitter = require('events');
const express = require('express');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_milestone7_phase7_2_3';

// Terminal colors
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const CYAN = '\x1b[36m';

let passedTests = 0;
let totalTests = 0;

async function runTest(name, fn) {
  totalTests++;
  try {
    await fn();
    passedTests++;
    console.log(`  ${GREEN}✔ [PASS]${RESET} Test ${totalTests}: ${name}`);
  } catch (err) {
    console.error(`  ${RED}✖ [FAIL]${RESET} Test ${totalTests}: ${name}`);
    console.error(`     Error: ${err.message}`);
    throw err;
  }
}

/**
 * In-process Express request dispatcher (eliminates TCP socket binding & port collisions)
 */
function dispatchRequest(app, { method = 'GET', url = '/', headers = {}, body = null }) {
  return new Promise((resolve) => {
    const req = new EventEmitter();
    req.method = method;
    req.headers = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
    );
    req.connection = { remoteAddress: '127.0.0.1' };
    req.socket = req.connection;
    req.query = {};

    const parsedUrl = new URL(url, 'http://localhost');
    for (const [k, v] of parsedUrl.searchParams.entries()) {
      req.query[k] = v;
    }
    req.url = parsedUrl.pathname + parsedUrl.search;
    req.body = body || {};

    const res = new EventEmitter();
    res.statusCode = 200;
    res._headers = {};
    res.headersSent = false;
    res.setHeader = function (k, v) {
      this._headers[k.toLowerCase()] = v;
    };
    res.getHeader = function (k) {
      return this._headers[k.toLowerCase()];
    };
    res.status = function (code) {
      this.statusCode = code;
      return this;
    };
    let responseBody = '';
    res.json = function (data) {
      this.setHeader('content-type', 'application/json');
      responseBody = JSON.stringify(data);
      this.end();
      return this;
    };
    res.send = function (data) {
      if (typeof data === 'object') {
        return this.json(data);
      }
      responseBody = String(data);
      this.end();
      return this;
    };
    res.end = function (chunk) {
      if (chunk) responseBody += chunk;
      this.headersSent = true;
      let parsed = responseBody;
      try {
        parsed = JSON.parse(responseBody);
      } catch (e) {}
      resolve({
        status: this.statusCode,
        data: parsed,
        headers: this._headers,
      });
    };

    app.handle(req, res, (err) => {
      if (err) {
        resolve({
          status: err.statusCode || err.status || 500,
          data: { message: err.message, code: err.code },
          headers: res._headers,
        });
      } else {
        resolve({
          status: 404,
          data: { message: 'Not Found' },
          headers: res._headers,
        });
      }
    });
  });
}

console.log(`\n================================================================`);
console.log(`  EATLAYS - MINUTE MAN MILESTONE 7 PHASE 7.2.3 VERIFICATION SUITE`);
console.log(`  (Security, Financial Accuracy, Query Performance Remediation) `);
console.log(`================================================================\n`);

(async () => {
  // Load financialFormatters directly (evaluate in CJS sandbox)
  const formattersPath = path.resolve('client/src/utils/financialFormatters.js');
  const formattersCode = fs.readFileSync(formattersPath, 'utf8');
  const cjsFormattersCode = formattersCode.replace(/export (function|const) /g, '$1 ');
  const formattersContext = {};
  const fnEvaluator = new Function(
    'ctx',
    `${cjsFormattersCode}
     ctx.formatPaiseToINR = formatPaiseToINR;
     ctx.formatCount = formatCount;
     ctx.formatFinancialDate = formatFinancialDate;
     ctx.formatAccountingDate = formatAccountingDate;
     ctx.getInflowStatusMeta = getInflowStatusMeta;
     ctx.getSeverityBadgeClass = getSeverityBadgeClass;`
  );
  fnEvaluator(formattersContext);
  const {
    formatPaiseToINR,
    formatCount,
    formatFinancialDate,
    formatAccountingDate,
    getInflowStatusMeta,
    getSeverityBadgeClass,
  } = formattersContext;

  // =========================================================================
  // GROUP 1: LEVEL A — FINANCIAL FORMATTERS & NUMERICAL INTEGRITY
  // =========================================================================
  console.log(`${BOLD}${CYAN}--- Level A: Financial Formatters & Pure Functions ---${RESET}`);

  await runTest('formatPaiseToINR formats standard positive integer paise correctly', () => {
    assert.strictEqual(formatPaiseToINR(10000), '₹100.00');
    assert.strictEqual(formatPaiseToINR(125050), '₹1,250.50');
    assert.strictEqual(formatPaiseToINR(10000000), '₹1,00,000.00');
    assert.strictEqual(formatPaiseToINR(0), '₹0.00');
  });

  await runTest('formatPaiseToINR preserves sub-rupee paise amounts accurately', () => {
    assert.strictEqual(formatPaiseToINR(50), '₹0.50');
    assert.strictEqual(formatPaiseToINR(5), '₹0.05');
    assert.strictEqual(formatPaiseToINR(1), '₹0.01');
  });

  await runTest('formatPaiseToINR strictly preserves negative balances without clamping (FIN-02)', () => {
    assert.strictEqual(formatPaiseToINR(-5000), '-₹50.00');
    assert.strictEqual(formatPaiseToINR(-150000), '-₹1,500.00');
    assert.strictEqual(formatPaiseToINR(-50), '-₹0.50');
    assert.strictEqual(formatPaiseToINR(-1), '-₹0.01');
  });

  await runTest('formatPaiseToINR strictly rejects non-integer floats with fallback (never silently converts)', () => {
    assert.strictEqual(formatPaiseToINR(100.5), '—');
    assert.strictEqual(formatPaiseToINR(0.01), '—');
    assert.strictEqual(formatPaiseToINR(-45.25), '—');
  });

  await runTest('formatPaiseToINR strictly rejects non-safe integers exceeding Number.MAX_SAFE_INTEGER', () => {
    assert.strictEqual(formatPaiseToINR(Number.MAX_SAFE_INTEGER + 10), '—');
    assert.strictEqual(formatPaiseToINR(-(Number.MAX_SAFE_INTEGER + 10)), '—');
  });

  await runTest('formatPaiseToINR returns fallback for null, undefined, NaN, Infinity, strings, objects', () => {
    assert.strictEqual(formatPaiseToINR(null), '—');
    assert.strictEqual(formatPaiseToINR(undefined), '—');
    assert.strictEqual(formatPaiseToINR(NaN), '—');
    assert.strictEqual(formatPaiseToINR(Infinity), '—');
    assert.strictEqual(formatPaiseToINR(-Infinity), '—');
    assert.strictEqual(formatPaiseToINR('10000'), '—');
    assert.strictEqual(formatPaiseToINR({}), '—');
    assert.strictEqual(formatPaiseToINR([]), '—');
  });

  await runTest('formatPaiseToINR supports custom fallback parameter', () => {
    assert.strictEqual(formatPaiseToINR(null, 'N/A'), 'N/A');
    assert.strictEqual(formatPaiseToINR(undefined, '0.00 (Unverified)'), '0.00 (Unverified)');
    assert.strictEqual(formatPaiseToINR(100.5, 'INVALID'), 'INVALID');
  });

  await runTest('formatCount formats quantities with Indian comma separation and safe fallbacks', () => {
    assert.strictEqual(formatCount(0), '0');
    assert.strictEqual(formatCount(1250), '1,250');
    assert.strictEqual(formatCount(100000), '1,00,000');
    assert.strictEqual(formatCount(null), '—');
    assert.strictEqual(formatCount(undefined), '—');
    assert.strictEqual(formatCount(NaN), '—');
  });

  await runTest('formatFinancialDate and formatAccountingDate format ISO strings and safely fall back', () => {
    const validIso = '2026-11-26T12:30:00.000Z';
    const formatted = formatAccountingDate(validIso);
    assert.ok(formatted.includes('2026'), 'Must include year');
    assert.ok(formatted.includes('Nov') || formatted.includes('11'), 'Must include month');
    assert.strictEqual(formatAccountingDate('invalid-date'), '—');
    assert.strictEqual(formatAccountingDate(null), '—');
    assert.strictEqual(formatAccountingDate(undefined), '—');
  });

  await runTest('getInflowStatusMeta maps statuses to deterministic badges and labels', () => {
    assert.strictEqual(getInflowStatusMeta('VERIFIED').label, 'Verified Inflow');
    assert.strictEqual(getInflowStatusMeta('DEFICIT_DISCREPANCY').label, 'Deficit Discrepancy Detected');
    assert.strictEqual(getInflowStatusMeta('REQUIRES_REVIEW').label, 'Requires Administrative Review');
    assert.ok(getInflowStatusMeta('DEFICIT_DISCREPANCY').badgeClass.includes('animate-pulse'));
  });

  // =========================================================================
  // GROUP 2: LEVEL B — MASTER ADMIN AUTHORIZATION & SECURITY BOUNDARY (SEC-01)
  // =========================================================================
  console.log(`\n${BOLD}${CYAN}--- Level B: Master Admin Authorization & Security (SEC-01) ---${RESET}`);

  // Test User model role enum
  await runTest('User.js schema role enum strictly includes MASTER_ADMIN alongside ADMIN', () => {
    const userModelPath = path.resolve('server/src/models/User.js');
    const userModelCode = fs.readFileSync(userModelPath, 'utf8');
    assert.ok(
      userModelCode.includes("'MASTER_ADMIN'"),
      "User role enum must include 'MASTER_ADMIN'"
    );
    assert.ok(
      userModelCode.includes("'ADMIN'"),
      "User role enum must retain 'ADMIN'"
    );
  });

  // Build Express app with middleware
  const { protect, authorizeAdmin, authorizeMasterAdmin } = require(path.resolve('server/src/middleware/authMiddleware'));

  const app = express();
  app.use(express.json());

  // Helper to generate test JWTs
  const createToken = (userId, role) =>
    jwt.sign({ id: userId, role }, process.env.JWT_SECRET, { expiresIn: '1h' });

  // Test routes
  app.get('/api/test/ordinary-admin', protect, authorizeAdmin, (req, res) => {
    res.json({ success: true, message: 'Campus admin allowed', userRole: req.user.role });
  });

  const financialEndpoints = [
    '/api/minuteman/admin/financial/overview',
    '/api/minuteman/admin/collections',
    '/api/minuteman/admin/payments',
    '/api/minuteman/admin/refunds',
    '/api/minuteman/admin/earnings',
    '/api/minuteman/admin/settlements',
    '/api/minuteman/admin/reconciliation',
  ];

  financialEndpoints.forEach((route) => {
    app.get(route, protect, authorizeMasterAdmin, (req, res) => {
      res.json({
        success: true,
        endpoint: route,
        message: 'Master Admin authorized',
        role: req.user.role,
      });
    });
  });

  await runTest('Unauthenticated requests to all 7 financial routes return 401 Unauthorized', async () => {
    for (const ep of financialEndpoints) {
      const res = await dispatchRequest(app, { method: 'GET', url: ep });
      assert.strictEqual(res.status, 401, `Endpoint ${ep} must return 401 unauthenticated`);
    }
  });

  await runTest('STUDENT role is rejected with 403 Forbidden on all financial routes', async () => {
    const token = createToken('507f1f77bcf86cd799439011', 'STUDENT');
    for (const ep of financialEndpoints) {
      const res = await dispatchRequest(app, { method: 'GET', url: ep, headers: { Authorization: `Bearer ${token}` } });
      assert.strictEqual(res.status, 403, `Endpoint ${ep} must return 403 for STUDENT`);
      assert.ok(res.data.message.includes('Master Admin'));
    }
  });

  await runTest('VENDOR role is rejected with 403 Forbidden on all financial routes', async () => {
    const token = createToken('507f1f77bcf86cd799439012', 'VENDOR');
    for (const ep of financialEndpoints) {
      const res = await dispatchRequest(app, { method: 'GET', url: ep, headers: { Authorization: `Bearer ${token}` } });
      assert.strictEqual(res.status, 403, `Endpoint ${ep} must return 403 for VENDOR`);
    }
  });

  await runTest('Ordinary ADMIN (campus admin) is rejected with 403 Forbidden on all 7 financial routes (SEC-01)', async () => {
    const token = createToken('507f1f77bcf86cd799439013', 'ADMIN');
    for (const ep of financialEndpoints) {
      const res = await dispatchRequest(app, { method: 'GET', url: ep, headers: { Authorization: `Bearer ${token}` } });
      assert.strictEqual(
        res.status,
        403,
        `SEC-01: Endpoint ${ep} must return 403 for ordinary ADMIN (role: ADMIN)`
      );
      assert.ok(res.data.message.includes('Master Admin'));
    }
  });

  await runTest('MASTER_ADMIN role is successfully authorized with 200 on all 7 financial routes', async () => {
    const token = createToken('507f1f77bcf86cd799439014', 'MASTER_ADMIN');
    for (const ep of financialEndpoints) {
      const res = await dispatchRequest(app, { method: 'GET', url: ep, headers: { Authorization: `Bearer ${token}` } });
      assert.strictEqual(res.status, 200, `Endpoint ${ep} must return 200 for MASTER_ADMIN`);
      assert.strictEqual(res.data.role, 'MASTER_ADMIN');
    }
  });

  await runTest('Ordinary administrative routes continue to permit both ADMIN and MASTER_ADMIN', async () => {
    const adminToken = createToken('507f1f77bcf86cd799439013', 'ADMIN');
    const masterAdminToken = createToken('507f1f77bcf86cd799439014', 'MASTER_ADMIN');

    const resAdmin = await dispatchRequest(app, {
      method: 'GET',
      url: '/api/test/ordinary-admin',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(resAdmin.status, 200);
    assert.strictEqual(resAdmin.data.userRole, 'ADMIN');

    const resMasterAdmin = await dispatchRequest(app, {
      method: 'GET',
      url: '/api/test/ordinary-admin',
      headers: { Authorization: `Bearer ${masterAdminToken}` },
    });
    assert.strictEqual(resMasterAdmin.status, 200);
    assert.strictEqual(resMasterAdmin.data.userRole, 'MASTER_ADMIN');
  });

  // =========================================================================
  // GROUP 3: LEVEL B & C — CONTROLLER INTEGRATION, PAGINATION & PRIVACY
  // =========================================================================
  console.log(`\n${BOLD}${CYAN}--- Level B & C: Query Performance, Privacy & Pagination ---${RESET}`);

  await runTest('collectionController: adminGetCollections enforces search, pagination, and excludes phone PII', () => {
    const code = fs.readFileSync(path.resolve('server/src/controllers/minuteman/collectionController.js'), 'utf8');

    // Search filter implemented
    assert.ok(code.includes('collectionId: searchRegex'), 'Must search by collectionId regex');
    assert.ok(code.includes('upiReference: searchRegex'), 'Must search by upiReference regex');

    // Pagination
    assert.ok(code.includes('safePage = Math.max(1, parseInt(page) || 1)'), 'Must parse safe page');
    assert.ok(code.includes('safeLimit = Math.min(100,'), 'Must cap limit at 100');
    assert.ok(code.includes('totalPages = Math.ceil(total / safeLimit)'), 'Must calculate totalPages');

    // Performance: DB-wide aggregation
    assert.ok(code.includes('MinuteManCollection.aggregate'), 'Must aggregate metrics across DB, not page');

    // Privacy: No phone populated
    assert.ok(code.includes(".populate('studentId', 'name email')"), 'Must NOT populate student phone');
    assert.ok(code.includes(".populate('partnerId', 'studentId')"), 'Must NOT populate partner phone');
  });

  await runTest('paymentController: adminGetPayments enforces pagination, metrics across CAPTURED/PAID/VERIFIED, and strips raw secrets', () => {
    const code = fs.readFileSync(path.resolve('server/src/controllers/minuteman/paymentController.js'), 'utf8');

    // Pagination
    assert.ok(code.includes('safeLimit = Math.min(100,'), 'Must cap payment limit at 100');
    assert.ok(code.includes('totalPages = Math.ceil(total / safeLimit)'), 'Must return totalPages');

    // Metrics include CAPTURED, PAID, VERIFIED (API-01 & FIN-01)
    assert.ok(
      code.includes("['CAPTURED', 'PAID', 'VERIFIED']"),
      'Must sum captured, paid, and verified payments in totalCollected'
    );

    // Overdue query bounded (PERF-01)
    assert.ok(code.includes('.limit(50)'), 'Must bound overdue orders query to max 50');

    // Privacy & Secrets (PRIV-01)
    assert.ok(
      code.includes(".select('-gatewaySignature -webhookPayload -metadata')"),
      'Must strip raw gatewaySignature and webhookPayload'
    );
    assert.ok(
      code.includes(".populate('studentId', 'name email college')"),
      'Must not populate student phone'
    );
  });

  await runTest('partnerController: adminGetEarnings uses aggregation pipeline and eliminates unbounded full table scan (PERF-01)', () => {
    const code = fs.readFileSync(path.resolve('server/src/controllers/minuteman/partnerController.js'), 'utf8');

    // PERF-01: No full table scan
    assert.strictEqual(
      code.includes('const allEarnings = await MinuteManEarning.find()'),
      false,
      'Must NOT perform unbounded MinuteManEarning.find() table scan'
    );
    assert.ok(
      code.includes('MinuteManEarning.aggregate'),
      'Must compute totalAccrued and totalPaid via MongoDB aggregation'
    );

    // Pagination
    assert.ok(code.includes('safeLimit = Math.min(100,'), 'Must cap earnings limit at 100');
    assert.ok(code.includes('totalPages = Math.ceil(total / safeLimit)'), 'Must return totalPages');

    // Privacy: No phone populated
    assert.ok(
      code.includes(".populate('partnerId', 'fullName studentId')"),
      'Must NOT populate partner phone in bulk earnings query'
    );
  });

  await runTest('refundController: getAdminRefunds supports refundChannel filter and eliminates phone PII (API-01, PRIV-01)', () => {
    const code = fs.readFileSync(path.resolve('server/src/controllers/minuteman/refundController.js'), 'utf8');

    // Channel filter
    assert.ok(code.includes("targetChannel === 'OFFLINE'"), 'Must handle OFFLINE refundChannel filter');
    assert.ok(
      code.includes("filter.collectionId = { $ne: null }") ||
      code.includes("filter.collectionId = { $exists: true, $ne: null }"),
      'Offline filter requires non-null collectionId'
    );
    assert.ok(code.includes("filter.collectionId = null"), 'Prepaid filter requires null collectionId');

    // Privacy
    assert.ok(
      code.includes(".populate('studentId', 'name email')"),
      'Must NOT populate student phone in refund list'
    );
  });

  // =========================================================================
  // GROUP 4: LEVEL A & C — SETTLEMENT CONFIGURATION SCHEMA INTEGRITY (CFG-01)
  // =========================================================================
  console.log(`\n${BOLD}${CYAN}--- Level A & C: Settlement Config Schema & UI Integrity (CFG-01) ---${RESET}`);

  await runTest('MinuteManSettlementConfig schema contains canonical fields and ZERO disconnected legacy fields', () => {
    const configSchemaCode = fs.readFileSync(
      path.resolve('server/src/models/minuteman/MinuteManSettlementConfig.js'),
      'utf8'
    );

    // Canonical fields
    const requiredFields = [
      'periodType',
      'periodStartDay',
      'periodStartTime',
      'periodEndDay',
      'periodEndTime',
      'settlementGenerationEnabled',
      'isConfirmed',
      'autoApproval',
      'minimumSettlementPaise',
      'timezone',
    ];
    for (const f of requiredFields) {
      assert.ok(configSchemaCode.includes(`${f}:`), `Schema must define ${f}`);
    }

    // Disconnected fields that DO NOT exist on schema
    const disconnectedFields = ['cadence', 'gracePeriodHours', 'minimumPayoutThresholdPaise', 'autoGenerationEnabled'];
    for (const df of disconnectedFields) {
      assert.strictEqual(
        configSchemaCode.includes(`${df}:`),
        false,
        `Schema must NOT contain non-existent field: ${df}`
      );
    }
  });

  await runTest('SettlementsView.jsx accurately consumes schema configuration fields without hardcoded Monday or 24-hr grace (CFG-01)', () => {
    const code = fs.readFileSync(
      path.resolve('client/src/components/admin/financial/modules/SettlementsView.jsx'),
      'utf8'
    );

    // CFG-01 fixes
    assert.strictEqual(code.includes('Monday (Day 1)</span>'), false, 'Must NOT hardcode Monday (Day 1)');
    assert.strictEqual(code.includes('24 Hours</span>'), false, 'Must NOT hardcode 24 Hours grace period');
    assert.strictEqual(code.includes('minimumPayoutThresholdPaise'), false, 'Must NOT use non-existent minimumPayoutThresholdPaise');

    assert.ok(code.includes('minimumSettlementPaise'), 'Must consume canonical minimumSettlementPaise');
    assert.ok(code.includes('periodStartDay'), 'Must dynamically render periodStartDay');
    assert.ok(code.includes('periodEndDay'), 'Must dynamically render periodEndDay');
    assert.ok(code.includes('settlementGenerationEnabled'), 'Must render settlementGenerationEnabled');
    assert.ok(code.includes('isConfirmed'), 'Must render Master Admin confirmation status');
  });

  // =========================================================================
  // GROUP 5: LEVEL C — FINANCIAL DASHBOARD UI & PREVENTATIVE INVARIANTS
  // =========================================================================
  console.log(`\n${BOLD}${CYAN}--- Level C: Frontend Financial Correctness & Invariants ---${RESET}`);

  await runTest('PrepaidPaymentsView.jsx contains ZERO 100x multipliers (FIN-01 fixed)', () => {
    const code = fs.readFileSync(
      path.resolve('client/src/components/admin/financial/modules/PrepaidPaymentsView.jsx'),
      'utf8'
    );

    // No * 100 inflation anywhere in PrepaidPaymentsView
    assert.strictEqual(code.includes('* 100'), false, 'FIN-01: Must strictly contain ZERO * 100 multipliers');
    assert.ok(code.includes('p.amountPaise ?? p.amount'), 'Table must consume paise directly');
    assert.ok(
      code.includes('metrics?.totalCollectedPaise ?? metrics?.totalCollected'),
      'KPI card must consume paise directly'
    );
    assert.ok(
      code.includes('transactionId || selectedRecord.paymentId'),
      'Drawer must map transactionId accurately'
    );
    assert.ok(
      code.includes('amountRefundedPaise ?? selectedRecord.refundedAmountPaise'),
      'Drawer must map amountRefundedPaise accurately'
    );
  });

  await runTest('FinancialOverviewView.jsx contains ZERO ?? 0 fallbacks on attributed refunds (FIN-02 fixed)', () => {
    const code = fs.readFileSync(
      path.resolve('client/src/components/admin/financial/FinancialOverviewView.jsx'),
      'utf8'
    );

    // Search for ?? 0 in formatters
    const hasTrailingZero = /formatPaiseToINR\([^)]*\?\?\s*0\)/.test(code);
    assert.strictEqual(
      hasTrailingZero,
      false,
      'FIN-02: formatPaiseToINR must NOT receive ?? 0 fallback masking missing data'
    );
  });

  await runTest('All 6 operational module views implement server-side pagination controls (PAG-01)', () => {
    const moduleFiles = [
      'CollectionsView.jsx',
      'PrepaidPaymentsView.jsx',
      'RefundsView.jsx',
      'EarningsView.jsx',
      'SettlementsView.jsx',
      'ReconciliationView.jsx',
    ];

    for (const file of moduleFiles) {
      const code = fs.readFileSync(
        path.resolve(`client/src/components/admin/financial/modules/${file}`),
        'utf8'
      );

      assert.ok(code.includes('const [page, setPage] = useState(1);'), `${file} must maintain page state`);
      assert.ok(code.includes('totalPages'), `${file} must maintain totalPages state`);
      assert.ok(code.includes('Previous'), `${file} must render Previous button`);
      assert.ok(code.includes('Next'), `${file} must render Next button`);
    }
  });

  await runTest('minutemanFinancialService passes page and limit across all module fetchers (PAG-01)', () => {
    const code = fs.readFileSync(
      path.resolve('client/src/services/minutemanFinancialService.js'),
      'utf8'
    );

    assert.ok(code.includes('if (params.page) queryParams.page = params.page;'), 'Must support params.page');
    assert.ok(code.includes('if (params.limit) queryParams.limit = params.limit;'), 'Must support params.limit');
  });

  await runTest('App.jsx protects all financial routes strictly with MASTER_ADMIN PrivateRoute', () => {
    const appCode = fs.readFileSync(path.resolve('client/src/App.jsx'), 'utf8');

    assert.ok(
      appCode.includes("<PrivateRoute role={['MASTER_ADMIN']}><FinancialDashboardPage /></PrivateRoute>"),
      'App.jsx financial dashboard route must require MASTER_ADMIN role'
    );
  });

  await runTest('AdminDashboard.jsx gates Financial Operations link strictly behind isMasterAdmin', () => {
    const adminCode = fs.readFileSync(path.resolve('client/src/pages/AdminDashboard.jsx'), 'utf8');

    assert.ok(
      adminCode.includes("const isMasterAdmin = currentUserRole === 'MASTER_ADMIN';") ||
      adminCode.includes("user.role === 'MASTER_ADMIN'"),
      'Must inspect role === MASTER_ADMIN'
    );
    assert.ok(
      adminCode.includes("isMasterAdmin ? [{ id: 'mm-financial'") ||
      adminCode.includes("isMasterAdmin &&"),
      'Must gate Financial Operations nav item behind isMasterAdmin'
    );
  });

  await runTest('Read-only invariant: zero mutations and zero capability probes throughout financial modules', () => {
    const serviceCode = fs.readFileSync(
      path.resolve('client/src/services/minutemanFinancialService.js'),
      'utf8'
    );

    assert.strictEqual(serviceCode.includes('axios.post'), false, 'Service must not execute POST mutations');
    assert.strictEqual(serviceCode.includes('axios.put'), false, 'Service must not execute PUT mutations');
    assert.strictEqual(serviceCode.includes('axios.delete'), false, 'Service must not execute DELETE mutations');
    assert.strictEqual(serviceCode.includes('axios.patch'), false, 'Service must not execute PATCH mutations');
    assert.strictEqual(serviceCode.includes('verifyTransactionCapability'), false, 'Service must not execute probes');
  });

  console.log(`\n================================================================`);
  console.log(`  PHASE 7.2.3 TEST RESULTS: ${passedTests} / ${totalTests} PASSED (100%)`);
  console.log(`================================================================\n`);
})();
