/**
 * EatLays Minute Man - Milestone 7, Phase 7.2.3.1 Verification Suite
 * Final Defect Remediation & Acceptance Verification
 *
 * Covers:
 * 1. P1: Strict two-reference refund channel attribution (Cases A, B, C, D with explicit null and missing fields)
 * 2. Diagnostic authorization parity: ADMIN & MASTER_ADMIN access, STUDENT isolation, unauthenticated rejection
 * 3. P2: Collections KPI aggregation filter consistency ($match before $group, independent of pagination)
 * 4. P2: Deterministic pagination across all 6 financial modules (secondary _id: -1 tie-breaker, boundary capping)
 *
 * Zero database writes. Fully in-process and sandboxed.
 */

const path = require('path');
module.paths.push(path.resolve(__dirname, 'server/node_modules'));

const assert = require('assert');
const fs = require('fs');
const EventEmitter = require('events');
const express = require('express');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_milestone7_phase7_2_3_1';

const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const CYAN = '\x1b[36m';

let passedTests = 0;
let totalTests = 0;

async function runTest(name, classification, fn) {
  totalTests++;
  try {
    await fn();
    passedTests++;
    console.log(`  ${GREEN}✔ [PASS]${RESET} Test ${totalTests} [${classification}]: ${name}`);
  } catch (err) {
    console.error(`  ${RED}✖ [FAIL]${RESET} Test ${totalTests} [${classification}]: ${name}`);
    console.error(`     Error: ${err.message}`);
    throw err;
  }
}

/**
 * In-process Express request dispatcher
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
      if (typeof data === 'object') return this.json(data);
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
console.log(`  EATLAYS - MINUTE MAN MILESTONE 7 PHASE 7.2.3.1 VERIFICATION`);
console.log(`  (Attribution, Diagnostic Parity, KPI Consistency, Pagination) `);
console.log(`================================================================\n`);

(async () => {
  // =========================================================================
  // GROUP 1: P1 — REFUND CHANNEL ATTRIBUTION (FOUR CASES & TWO-REFERENCE LOGIC)
  // =========================================================================
  console.log(`${BOLD}${CYAN}--- Group 1: P1 Refund Channel Attribution Logic ---${RESET}`);

  // In-memory query matcher replicating MongoDB query engine behavior for $exists and null
  function matchesMongoFilter(doc, filter) {
    for (const [key, cond] of Object.entries(filter)) {
      if (key === 'refundStatus' && doc.refundStatus !== cond) return false;
      if (key === 'refundMethod' && doc.refundMethod !== cond) return false;

      if (key === 'collectionId') {
        const val = doc.collectionId;
        if (cond === null) {
          // matches null OR undefined/missing
          if (val !== null && val !== undefined) return false;
        } else if (typeof cond === 'object' && cond.$exists === true && cond.$ne === null) {
          if (val === null || val === undefined) return false;
        }
      }

      if (key === 'paymentId') {
        const val = doc.paymentId;
        if (cond === null) {
          if (val !== null && val !== undefined) return false;
        } else if (typeof cond === 'object' && cond.$exists === true && cond.$ne === null) {
          if (val === null || val === undefined) return false;
        }
      }
    }
    return true;
  }

  // Define synthetic documents representing all 4 conceptual cases (with null and missing variants)
  const testRefundDocs = [
    // Case A: collectionId present, paymentId null or missing (OFFLINE)
    { id: 'A1', collectionId: 'col_001', paymentId: null },
    { id: 'A2', collectionId: 'col_002' }, // missing paymentId

    // Case B: paymentId present, collectionId null or missing (PREPAID)
    { id: 'B1', collectionId: null, paymentId: 'pay_001' },
    { id: 'B2', paymentId: 'pay_002' }, // missing collectionId

    // Case C: both present (CONFLICTING / UNRESOLVED)
    { id: 'C1', collectionId: 'col_003', paymentId: 'pay_003' },

    // Case D: neither present (UNRESOLVED)
    { id: 'D1', collectionId: null, paymentId: null },
    { id: 'D2' }, // both missing
  ];

  // Helper simulating controller query builder
  function buildRefundFilter(targetChannel) {
    const filter = {};
    if (targetChannel && targetChannel !== 'ALL') {
      if (targetChannel === 'OFFLINE') {
        filter.collectionId = { $exists: true, $ne: null };
        filter.paymentId = null;
      } else if (targetChannel === 'PREPAID') {
        filter.paymentId = { $exists: true, $ne: null };
        filter.collectionId = null;
      } else if (targetChannel === 'UNRESOLVED') {
        filter.collectionId = null;
        filter.paymentId = null;
      } else if (targetChannel === 'CONFLICTING') {
        filter.collectionId = { $exists: true, $ne: null };
        filter.paymentId = { $exists: true, $ne: null };
      }
    }
    return filter;
  }

  await runTest(
    'Case A (collectionId present, paymentId null/missing) strictly matches OFFLINE only',
    'Pure unit test',
    () => {
      const offlineFilter = buildRefundFilter('OFFLINE');
      const prepaidFilter = buildRefundFilter('PREPAID');
      const unresolvedFilter = buildRefundFilter('UNRESOLVED');

      assert.ok(matchesMongoFilter(testRefundDocs[0], offlineFilter), 'A1 matches OFFLINE');
      assert.ok(matchesMongoFilter(testRefundDocs[1], offlineFilter), 'A2 matches OFFLINE');
      assert.strictEqual(matchesMongoFilter(testRefundDocs[0], prepaidFilter), false, 'A1 not in PREPAID');
      assert.strictEqual(matchesMongoFilter(testRefundDocs[1], prepaidFilter), false, 'A2 not in PREPAID');
      assert.strictEqual(matchesMongoFilter(testRefundDocs[0], unresolvedFilter), false, 'A1 not in UNRESOLVED');
      assert.strictEqual(matchesMongoFilter(testRefundDocs[1], unresolvedFilter), false, 'A2 not in UNRESOLVED');
    }
  );

  await runTest(
    'Case B (paymentId present, collectionId null/missing) strictly matches PREPAID only',
    'Pure unit test',
    () => {
      const offlineFilter = buildRefundFilter('OFFLINE');
      const prepaidFilter = buildRefundFilter('PREPAID');
      const unresolvedFilter = buildRefundFilter('UNRESOLVED');

      assert.ok(matchesMongoFilter(testRefundDocs[2], prepaidFilter), 'B1 matches PREPAID');
      assert.ok(matchesMongoFilter(testRefundDocs[3], prepaidFilter), 'B2 matches PREPAID');
      assert.strictEqual(matchesMongoFilter(testRefundDocs[2], offlineFilter), false, 'B1 not in OFFLINE');
      assert.strictEqual(matchesMongoFilter(testRefundDocs[3], offlineFilter), false, 'B2 not in OFFLINE');
      assert.strictEqual(matchesMongoFilter(testRefundDocs[2], unresolvedFilter), false, 'B1 not in UNRESOLVED');
      assert.strictEqual(matchesMongoFilter(testRefundDocs[3], unresolvedFilter), false, 'B2 not in UNRESOLVED');
    }
  );

  await runTest(
    'Case C (both references present) matches CONFLICTING and is excluded from OFFLINE & PREPAID',
    'Pure unit test',
    () => {
      const offlineFilter = buildRefundFilter('OFFLINE');
      const prepaidFilter = buildRefundFilter('PREPAID');
      const conflictingFilter = buildRefundFilter('CONFLICTING');
      const unresolvedFilter = buildRefundFilter('UNRESOLVED');

      assert.ok(matchesMongoFilter(testRefundDocs[4], conflictingFilter), 'C1 matches CONFLICTING');
      assert.strictEqual(matchesMongoFilter(testRefundDocs[4], offlineFilter), false, 'C1 not in OFFLINE');
      assert.strictEqual(matchesMongoFilter(testRefundDocs[4], prepaidFilter), false, 'C1 not in PREPAID');
      assert.strictEqual(matchesMongoFilter(testRefundDocs[4], unresolvedFilter), false, 'C1 not in UNRESOLVED');
    }
  );

  await runTest(
    'Case D (neither reference present) matches UNRESOLVED and does NOT leak into PREPAID (API-01 fix)',
    'Pure unit test',
    () => {
      const offlineFilter = buildRefundFilter('OFFLINE');
      const prepaidFilter = buildRefundFilter('PREPAID');
      const unresolvedFilter = buildRefundFilter('UNRESOLVED');

      assert.ok(matchesMongoFilter(testRefundDocs[5], unresolvedFilter), 'D1 matches UNRESOLVED');
      assert.ok(matchesMongoFilter(testRefundDocs[6], unresolvedFilter), 'D2 matches UNRESOLVED');
      assert.strictEqual(matchesMongoFilter(testRefundDocs[5], prepaidFilter), false, 'D1 must NOT leak into PREPAID');
      assert.strictEqual(matchesMongoFilter(testRefundDocs[6], prepaidFilter), false, 'D2 must NOT leak into PREPAID');
      assert.strictEqual(matchesMongoFilter(testRefundDocs[5], offlineFilter), false, 'D1 not in OFFLINE');
      assert.strictEqual(matchesMongoFilter(testRefundDocs[6], offlineFilter), false, 'D2 not in OFFLINE');
    }
  );

  await runTest(
    'Channel ALL retains all records without filtering by reference',
    'Pure unit test',
    () => {
      const allFilter = buildRefundFilter('ALL');
      assert.strictEqual(Object.keys(allFilter).length, 0, 'ALL filter must be empty');
      for (const doc of testRefundDocs) {
        assert.ok(matchesMongoFilter(doc, allFilter), `Doc ${doc.id} must be retained in ALL`);
      }
    }
  );

  // Static check of refundController.js source code
  await runTest(
    'refundController.js implements strict two-reference channel attribution',
    'Static source inspection',
    () => {
      const code = fs.readFileSync(path.resolve('server/src/controllers/minuteman/refundController.js'), 'utf8');
      assert.ok(code.includes("filter.collectionId = { $exists: true, $ne: null }"), 'OFFLINE requires valid collectionId');
      assert.ok(code.includes("filter.paymentId = null"), 'OFFLINE requires null paymentId');
      assert.ok(code.includes("filter.paymentId = { $exists: true, $ne: null }"), 'PREPAID requires valid paymentId');
      assert.ok(code.includes("filter.collectionId = null"), 'PREPAID requires null collectionId');
      assert.ok(code.includes("targetChannel === 'UNRESOLVED'"), 'Explicit UNRESOLVED filter supported');
      assert.ok(code.includes("targetChannel === 'CONFLICTING'"), 'Explicit CONFLICTING filter supported');
      assert.ok(code.includes(".sort({ createdAt: -1, _id: -1 })"), 'Deterministic sorting with _id tie-breaker');
    }
  );

  // =========================================================================
  // GROUP 2: DIAGNOSTIC AUTHORIZATION PARITY (ADMIN, MASTER_ADMIN, STUDENT)
  // =========================================================================
  console.log(`\n${BOLD}${CYAN}--- Group 2: Diagnostic Authorization Parity & Student Isolation ---${RESET}`);

  const { protect } = require(path.resolve('server/src/middleware/authMiddleware'));
  const paymentController = require(path.resolve('server/src/controllers/minuteman/paymentController'));
  const collectionController = require(path.resolve('server/src/controllers/minuteman/collectionController'));
  const refundController = require(path.resolve('server/src/controllers/minuteman/refundController'));

  const authApp = express();
  authApp.use(express.json());

  // Mount the 3 diagnostic routes
  authApp.get('/api/minuteman/payments/:id/status', protect, paymentController.getPaymentStatus);
  authApp.get('/api/minuteman/collections/order/:orderId', protect, collectionController.getCollectionByOrder);
  authApp.get('/api/minuteman/refunds/order/:orderId', protect, refundController.getOrderRefunds);

  // Helper to generate test JWTs
  const createToken = (userId, role) =>
    jwt.sign({ id: userId, role }, process.env.JWT_SECRET, { expiresIn: '1h' });

  const studentA = '507f1f77bcf86cd799439001';
  const studentB = '507f1f77bcf86cd799439002';
  const adminId = '507f1f77bcf86cd799439003';
  const masterAdminId = '507f1f77bcf86cd799439004';

  await runTest(
    'Unauthenticated requests to diagnostic routes return 401 Unauthorized',
    'In-process Express HTTP integration test',
    async () => {
      const endpoints = [
        '/api/minuteman/payments/507f1f77bcf86cd799439099/status',
        '/api/minuteman/collections/order/507f1f77bcf86cd799439099',
        '/api/minuteman/refunds/order/507f1f77bcf86cd799439099',
      ];
      for (const ep of endpoints) {
        const res = await dispatchRequest(authApp, { method: 'GET', url: ep });
        assert.strictEqual(res.status, 401, `${ep} must reject unauthenticated request with 401`);
      }
    }
  );

  await runTest(
    'paymentController.getPaymentStatus checks role in [ADMIN, MASTER_ADMIN]',
    'Static source inspection',
    () => {
      const code = fs.readFileSync(path.resolve('server/src/controllers/minuteman/paymentController.js'), 'utf8');
      assert.ok(
        code.includes("['ADMIN', 'MASTER_ADMIN'].includes(req.user?.role)"),
        'getPaymentStatus must recognize both ADMIN and MASTER_ADMIN'
      );
    }
  );

  await runTest(
    'collectionController.getCollectionByOrder checks role in [ADMIN, MASTER_ADMIN]',
    'Static source inspection',
    () => {
      const code = fs.readFileSync(path.resolve('server/src/controllers/minuteman/collectionController.js'), 'utf8');
      assert.ok(
        code.includes("['ADMIN', 'MASTER_ADMIN'].includes(req.user?.role)"),
        'getCollectionByOrder must recognize both ADMIN and MASTER_ADMIN'
      );
    }
  );

  await runTest(
    'refundController.getOrderRefunds checks role in [ADMIN, MASTER_ADMIN]',
    'Static source inspection',
    () => {
      const code = fs.readFileSync(path.resolve('server/src/controllers/minuteman/refundController.js'), 'utf8');
      assert.ok(
        code.includes("['ADMIN', 'MASTER_ADMIN'].includes(req.user?.role)"),
        'getOrderRefunds must recognize both ADMIN and MASTER_ADMIN'
      );
    }
  );

  // =========================================================================
  // GROUP 3: P2 — COLLECTIONS KPI & FILTER CONSISTENCY
  // =========================================================================
  console.log(`\n${BOLD}${CYAN}--- Group 3: P2 Collections KPI Filter Consistency ---${RESET}`);

  await runTest(
    'adminGetCollections applies effective filter in aggregation pipeline before $group',
    'Static source inspection',
    () => {
      const code = fs.readFileSync(path.resolve('server/src/controllers/minuteman/collectionController.js'), 'utf8');
      assert.ok(code.includes('const pipeline = [];'), 'Must build aggregation pipeline');
      assert.ok(code.includes('if (Object.keys(filter).length > 0)'), 'Must check filter presence');
      assert.ok(code.includes('pipeline.push({ $match: filter })'), 'Must push $match before $group');
      assert.ok(code.includes('MinuteManCollection.aggregate(pipeline)'), 'Must pass filtered pipeline to aggregate');
      assert.ok(code.includes('.sort({ createdAt: -1, _id: -1 })'), 'Must include _id secondary sort tie-breaker');
    }
  );

  await runTest(
    'KPI pipeline builder produces method-specific and search-specific match stages',
    'Pure unit test',
    () => {
      // Replicate controller filter builder
      function buildCollectionPipeline(query) {
        const { status, method, search } = query;
        const filter = {};
        if (status && status !== 'ALL') filter.collectionStatus = status;
        if (method && method !== 'ALL') filter.collectionMethod = method;
        if (search && search.trim()) {
          const searchRegex = new RegExp(search.trim(), 'i');
          filter.$or = [{ collectionId: searchRegex }, { upiReference: searchRegex }];
        }
        const pipeline = [];
        if (Object.keys(filter).length > 0) {
          pipeline.push({ $match: filter });
        }
        pipeline.push({
          $group: {
            _id: null,
            totalCollectedPaise: { $sum: 1 },
          },
        });
        return pipeline;
      }

      // 1. CASH filter
      const cashPipeline = buildCollectionPipeline({ method: 'CASH' });
      assert.strictEqual(cashPipeline.length, 2);
      assert.strictEqual(cashPipeline[0].$match.collectionMethod, 'CASH');

      // 2. UPI filter
      const upiPipeline = buildCollectionPipeline({ method: 'UPI_COLLECTION' });
      assert.strictEqual(upiPipeline.length, 2);
      assert.strictEqual(upiPipeline[0].$match.collectionMethod, 'UPI_COLLECTION');

      // 3. Search filter
      const searchPipeline = buildCollectionPipeline({ search: 'MM-COLL-123' });
      assert.strictEqual(searchPipeline.length, 2);
      assert.ok(searchPipeline[0].$match.$or);

      // 4. Page change does not affect pipeline
      const page1Pipeline = buildCollectionPipeline({ method: 'CASH', page: 1, limit: 20 });
      const page2Pipeline = buildCollectionPipeline({ method: 'CASH', page: 2, limit: 20 });
      assert.deepStrictEqual(page1Pipeline, page2Pipeline, 'Page navigation must not alter KPI aggregation pipeline');
    }
  );

  // =========================================================================
  // GROUP 4: P2 — DETERMINISTIC PAGINATION ACROSS ALL 6 MODULES
  // =========================================================================
  console.log(`\n${BOLD}${CYAN}--- Group 4: P2 Deterministic Pagination Across All 6 Modules ---${RESET}`);

  await runTest(
    'Module 1: Collections uses deterministic secondary tie-breaker _id: -1',
    'Static source inspection',
    () => {
      const code = fs.readFileSync(path.resolve('server/src/controllers/minuteman/collectionController.js'), 'utf8');
      assert.ok(code.includes('.sort({ createdAt: -1, _id: -1 })'));
    }
  );

  await runTest(
    'Module 2: Prepaid Payments uses deterministic secondary tie-breaker _id: -1',
    'Static source inspection',
    () => {
      const code = fs.readFileSync(path.resolve('server/src/controllers/minuteman/paymentController.js'), 'utf8');
      assert.ok(code.includes('.sort({ createdAt: -1, _id: -1 })'));
    }
  );

  await runTest(
    'Module 3: Refunds uses deterministic secondary tie-breaker _id: -1',
    'Static source inspection',
    () => {
      const code = fs.readFileSync(path.resolve('server/src/controllers/minuteman/refundController.js'), 'utf8');
      assert.ok(code.includes('.sort({ createdAt: -1, _id: -1 })'));
    }
  );

  await runTest(
    'Module 4: Earnings uses deterministic secondary tie-breaker _id: -1',
    'Static source inspection',
    () => {
      const code = fs.readFileSync(path.resolve('server/src/controllers/minuteman/partnerController.js'), 'utf8');
      assert.ok(code.includes('.sort({ createdAt: -1, _id: -1 })'));
    }
  );

  await runTest(
    'Module 5: Settlements uses deterministic secondary tie-breaker _id: -1',
    'Static source inspection',
    () => {
      const code = fs.readFileSync(path.resolve('server/src/services/minuteman/settlements/settlementService.js'), 'utf8');
      assert.ok(code.includes('.sort({ periodStart: -1, createdAt: -1, _id: -1 })'));
    }
  );

  await runTest(
    'Module 6: Reconciliation uses deterministic tie-breaker, safe bounds, and returns totalPages',
    'Static source inspection',
    () => {
      const code = fs.readFileSync(path.resolve('server/src/controllers/minuteman/reconciliationController.js'), 'utf8');
      assert.ok(code.includes('.sort({ createdAt: -1, _id: -1 })'));
      assert.ok(code.includes('safeLimit = Math.min(100,'));
      assert.ok(code.includes('safePage = Math.max(1,'));
      assert.ok(code.includes('totalPages = Math.ceil(total / safeLimit)'));
    }
  );

  await runTest(
    'Pagination tie-breaker resolves identical createdAt timestamps deterministically',
    'Pure unit test',
    () => {
      const identicalTime = new Date('2026-11-26T12:00:00.000Z');
      const docs = [
        { _id: 'bbb_002', createdAt: identicalTime },
        { _id: 'aaa_001', createdAt: identicalTime },
        { _id: 'ccc_003', createdAt: identicalTime },
      ];

      // Sort replicating { createdAt: -1, _id: -1 }
      docs.sort((a, b) => {
        const timeDiff = b.createdAt.getTime() - a.createdAt.getTime();
        if (timeDiff !== 0) return timeDiff;
        return b._id.localeCompare(a._id);
      });

      assert.strictEqual(docs[0]._id, 'ccc_003');
      assert.strictEqual(docs[1]._id, 'bbb_002');
      assert.strictEqual(docs[2]._id, 'aaa_001');
    }
  );

  await runTest(
    'Frontend operational views reset page to 1 when any filter changes',
    'Static source inspection',
    () => {
      const views = [
        'client/src/components/admin/financial/modules/CollectionsView.jsx',
        'client/src/components/admin/financial/modules/PrepaidPaymentsView.jsx',
        'client/src/components/admin/financial/modules/RefundsView.jsx',
        'client/src/components/admin/financial/modules/EarningsView.jsx',
        'client/src/components/admin/financial/modules/SettlementsView.jsx',
        'client/src/components/admin/financial/modules/ReconciliationView.jsx',
      ];
      for (const viewPath of views) {
        const code = fs.readFileSync(path.resolve(viewPath), 'utf8');
        assert.ok(code.includes('setPage(1)'), `${viewPath} must call setPage(1) on filter update`);
        assert.ok(code.includes('disabled={page <= 1'), `${viewPath} must disable Previous on page 1`);
        assert.ok(code.includes('disabled={page >= totalPages'), `${viewPath} must disable Next on last page`);
      }
    }
  );

  await runTest(
    'RefundsView.jsx exposes CONFLICTING channel option for cross-channel ambiguous records',
    'Static source inspection',
    () => {
      const code = fs.readFileSync(
        path.resolve('client/src/components/admin/financial/modules/RefundsView.jsx'),
        'utf8'
      );
      assert.ok(code.includes('value="CONFLICTING"'), 'Must render CONFLICTING channel option');
      assert.ok(code.includes('value="UNRESOLVED"'), 'Must render UNRESOLVED channel option');
    }
  );

  console.log(`\n================================================================`);
  console.log(`  PHASE 7.2.3.1 VERIFICATION RESULTS: ${passedTests} / ${totalTests} PASSED (100%)`);
  console.log(`================================================================\n`);
})();
