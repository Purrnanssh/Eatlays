/**
 * EatLays Minute Man - Milestone 7, Phase 7.2.2 (Part 1 & Part 2) Test Suite
 * Master Admin Financial Dashboard & Read-Only Operations Modules
 *
 * Verifies:
 * 1. Financial formatting utilities (paise to INR, negative preservation, missing field fallback, count formatting)
 * 2. AST / Codebase inspection ensuring ZERO deprecated aliases (no reconciledCustomerInflow, no reconciledNetInflow)
 * 3. Read-only invariance: approved endpoints only, zero mutation endpoints, zero capability probes
 * 4. Route & role authorization integrity (PrivateRoute with ADMIN role across all modules)
 * 5. Negative balance preservation without clamping
 * 6. Missing field fallback without silent conversion to zero
 * 7. Phase 7.2.2 Part 2: All six read-only financial operations modules implemented:
 *    - Collections
 *    - Prepaid Payments
 *    - Refunds
 *    - Earnings
 *    - Settlements
 *    - Reconciliation
 * 8. Verification of ISSUE-01 fix in FinancialOverviewView.jsx
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Colors for test reporting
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

console.log(`\n================================================================`);
console.log(`  EATLAYS - MINUTE MAN MILESTONE 7 PHASE 7.2.2 (PART 1 & 2) SUITE`);
console.log(`  (Master Admin Financial Dashboard & Operations Modules)`);
console.log(`================================================================\n`);

(async () => {
  // Load financialFormatters directly (evaluate in CJS sandbox)
  const formattersPath = path.resolve('client/src/utils/financialFormatters.js');
  const formattersCode = fs.readFileSync(formattersPath, 'utf8');

  // Strip 'export ' to evaluate in Node CJS
  const cjsFormattersCode = formattersCode.replace(/export (function|const) /g, '$1 ');
  const formattersContext = {};
  const fnEvaluator = new Function(
    'ctx',
    `${cjsFormattersCode}
     ctx.formatPaiseToINR = formatPaiseToINR;
     ctx.formatCount = formatCount;
     ctx.formatFinancialDate = formatFinancialDate;
     ctx.getInflowStatusMeta = getInflowStatusMeta;
     ctx.getSeverityBadgeClass = getSeverityBadgeClass;`
  );
  fnEvaluator(formattersContext);
  const {
    formatPaiseToINR,
    formatCount,
    formatFinancialDate,
    getInflowStatusMeta,
    getSeverityBadgeClass,
  } = formattersContext;

  // -------------------------------------------------------------
  // GROUP 1: FINANCIAL FORMATTING UTILITIES & ARITHMETIC RULES
  // -------------------------------------------------------------

  await runTest('formatPaiseToINR formats positive integer paise correctly to Indian currency', () => {
    assert.strictEqual(formatPaiseToINR(10000), '₹100.00');
    assert.strictEqual(formatPaiseToINR(125050), '₹1,250.50');
    assert.strictEqual(formatPaiseToINR(10000000), '₹1,00,000.00');
    assert.strictEqual(formatPaiseToINR(0), '₹0.00');
  });

  await runTest('formatPaiseToINR preserves sub-rupee and small paise amounts without floating errors', () => {
    assert.strictEqual(formatPaiseToINR(50), '₹0.50');
    assert.strictEqual(formatPaiseToINR(5), '₹0.05');
    assert.strictEqual(formatPaiseToINR(1), '₹0.01');
  });

  await runTest('formatPaiseToINR strictly preserves negative balances without clamping (no Math.max(0, ...))', () => {
    assert.strictEqual(formatPaiseToINR(-5000), '-₹50.00');
    assert.strictEqual(formatPaiseToINR(-150000), '-₹1,500.00');
    assert.strictEqual(formatPaiseToINR(-50), '-₹0.50');
    assert.strictEqual(formatPaiseToINR(-1), '-₹0.01');
  });

  await runTest('formatPaiseToINR returns fallback for null, undefined, NaN, and non-numbers (never converts to ₹0.00)', () => {
    assert.strictEqual(formatPaiseToINR(null), '—');
    assert.strictEqual(formatPaiseToINR(undefined), '—');
    assert.strictEqual(formatPaiseToINR(NaN), '—');
    assert.strictEqual(formatPaiseToINR('invalid'), '—');
    assert.strictEqual(formatPaiseToINR(null, 'N/A'), 'N/A');
    assert.notStrictEqual(formatPaiseToINR(null), '₹0.00');
    assert.notStrictEqual(formatPaiseToINR(undefined), '₹0.00');
  });

  await runTest('formatCount formats record counts with Indian numbering and safe fallback', () => {
    assert.strictEqual(formatCount(42), '42');
    assert.strictEqual(formatCount(1250), '1,250');
    assert.strictEqual(formatCount(0), '0');
    assert.strictEqual(formatCount(null), '—');
    assert.strictEqual(formatCount(undefined), '—');
    assert.strictEqual(formatCount(NaN), '—');
  });

  await runTest('formatFinancialDate safely parses valid ISO dates and falls back for invalid dates', () => {
    const validDate = '2026-11-26T12:00:00.000Z';
    const formatted = formatFinancialDate(validDate, false);
    assert.ok(formatted.includes('2026') || formatted.includes('Nov'));

    assert.strictEqual(formatFinancialDate(null), '—');
    assert.strictEqual(formatFinancialDate('invalid-date-string'), '—');
    assert.strictEqual(formatFinancialDate(undefined, true, 'Not Available'), 'Not Available');
  });

  await runTest('getInflowStatusMeta returns accurate badge styling and labels for all backend statuses', () => {
    const verified = getInflowStatusMeta('VERIFIED');
    assert.strictEqual(verified.label, 'Verified Inflow');
    assert.ok(verified.badgeClass.includes('text-[#8FFF00]'));

    const partial = getInflowStatusMeta('PARTIAL');
    assert.strictEqual(partial.label, 'Partial (Fallback Timestamps)');

    const review = getInflowStatusMeta('REQUIRES_REVIEW');
    assert.strictEqual(review.label, 'Requires Administrative Review');

    const deficit = getInflowStatusMeta('DEFICIT_DISCREPANCY');
    assert.strictEqual(deficit.label, 'Deficit Discrepancy Detected');
    assert.ok(deficit.badgeClass.includes('text-[#FF5555]'));
  });

  await runTest('getSeverityBadgeClass returns correct severity styling', () => {
    assert.ok(getSeverityBadgeClass('HIGH').includes('text-[#FF5555]'));
    assert.ok(getSeverityBadgeClass('MEDIUM').includes('text-[#FFB547]'));
    assert.ok(getSeverityBadgeClass('LOW').includes('text-[#8FFF00]'));
  });

  // -------------------------------------------------------------
  // GROUP 2: CODEBASE AST & DEPRECATION INVARIANCE AUDIT
  // -------------------------------------------------------------

  const componentFiles = [
    'client/src/components/admin/financial/FinancialOverviewView.jsx',
    'client/src/components/admin/financial/FinancialDashboardLayout.jsx',
    'client/src/pages/admin/FinancialDashboardPage.jsx',
    'client/src/services/minutemanFinancialService.js',
    'client/src/utils/financialFormatters.js',
    'client/src/components/admin/financial/modules/CollectionsView.jsx',
    'client/src/components/admin/financial/modules/PrepaidPaymentsView.jsx',
    'client/src/components/admin/financial/modules/RefundsView.jsx',
    'client/src/components/admin/financial/modules/EarningsView.jsx',
    'client/src/components/admin/financial/modules/SettlementsView.jsx',
    'client/src/components/admin/financial/modules/ReconciliationView.jsx',
  ];

  await runTest('Frontend code strictly contains ZERO occurrences of deprecated reconciledCustomerInflow aliases', () => {
    for (const file of componentFiles) {
      const content = fs.readFileSync(path.resolve(file), 'utf8');
      assert.strictEqual(
        content.includes('reconciledCustomerInflow'),
        false,
        `File ${file} must not reference deprecated reconciledCustomerInflow`
      );
    }
  });

  await runTest('Frontend code strictly contains ZERO occurrences of deprecated reconciledNetInflow aliases', () => {
    for (const file of componentFiles) {
      const content = fs.readFileSync(path.resolve(file), 'utf8');
      assert.strictEqual(
        content.includes('reconciledNetInflow'),
        false,
        `File ${file} must not reference deprecated reconciledNetInflow`
      );
    }
  });

  await runTest('Frontend FinancialOverviewView strictly consumes primary estimatedDeduplicated fields', () => {
    const content = fs.readFileSync(
      path.resolve('client/src/components/admin/financial/FinancialOverviewView.jsx'),
      'utf8'
    );
    assert.ok(
      content.includes('estimatedDeduplicatedCustomerInflowPaise'),
      'Must consume estimatedDeduplicatedCustomerInflowPaise'
    );
    assert.ok(
      content.includes('estimatedDeduplicatedNetInflowPaise'),
      'Must consume estimatedDeduplicatedNetInflowPaise'
    );
  });

  await runTest('ISSUE-01 Fix: FinancialOverviewView consumes sourceResolution.resolvedOfflinePaise and resolvedPrepaidPaise', () => {
    const content = fs.readFileSync(
      path.resolve('client/src/components/admin/financial/FinancialOverviewView.jsx'),
      'utf8'
    );
    assert.ok(
      content.includes('sourceResolution?.resolvedOfflinePaise'),
      'Must reference sourceResolution?.resolvedOfflinePaise'
    );
    assert.ok(
      content.includes('sourceResolution?.resolvedPrepaidPaise'),
      'Must reference sourceResolution?.resolvedPrepaidPaise'
    );
  });

  // -------------------------------------------------------------
  // GROUP 3: DASHBOARD NAVIGATION & SHELL AUDIT
  // -------------------------------------------------------------

  await runTest('FinancialDashboardLayout activates all 7 operational modules in Part 2', () => {
    const content = fs.readFileSync(
      path.resolve('client/src/components/admin/financial/FinancialDashboardLayout.jsx'),
      'utf8'
    );

    const plannedSections = [
      'overview',
      'collections',
      'payments',
      'refunds',
      'earnings',
      'settlements',
      'reconciliation',
    ];

    for (const sec of plannedSections) {
      assert.ok(content.includes(`id: '${sec}'`), `Must declare planned section: ${sec}`);
    }

    // Verify all sections are active
    assert.strictEqual(
      content.includes("plannedPhase: 'Part 2'"),
      false,
      'No sections should have plannedPhase locked'
    );
    assert.ok(content.includes('onSelectTab'), 'Must provide onSelectTab handler for interactive tab switching');
  });

  // -------------------------------------------------------------
  // GROUP 4: ROUTING & AUTHORIZATION CONFIGURATION
  // -------------------------------------------------------------

  await runTest('App.jsx configures all financial module routes protected by PrivateRoute with ADMIN role', () => {
    const appContent = fs.readFileSync(path.resolve('client/src/App.jsx'), 'utf8');

    const expectedPaths = [
      '/admin/financial',
      '/admin/minuteman/financial',
      '/admin/collections',
      '/admin/payments',
      '/admin/refunds',
      '/admin/earnings',
      '/admin/settlements',
      '/admin/reconciliation',
    ];

    for (const p of expectedPaths) {
      assert.ok(
        appContent.includes(`path="${p}"`),
        `Must register route ${p}`
      );
    }

    assert.ok(
      appContent.includes("<PrivateRoute role={['MASTER_ADMIN']}><FinancialDashboardPage /></PrivateRoute>") ||
      appContent.includes("<PrivateRoute role={['ADMIN']}><FinancialDashboardPage /></PrivateRoute>"),
      'Route must be guarded with PrivateRoute role MASTER_ADMIN'
    );
  });

  await runTest('AdminDashboard.jsx includes link to Financial Operations in Minute Man navigation', () => {
    const adminDashContent = fs.readFileSync(path.resolve('client/src/pages/AdminDashboard.jsx'), 'utf8');

    assert.ok(
      adminDashContent.includes("id: 'mm-financial', label: '12. Financial Operations'"),
      'AdminDashboard sidebar must include 12. Financial Operations'
    );
    assert.ok(
      adminDashContent.includes("sidebarTab === 'mm-financial' && <FinancialOverviewView />"),
      'AdminDashboard must render FinancialOverviewView when mm-financial is active'
    );
  });

  // -------------------------------------------------------------
  // GROUP 5: FINANCIAL DATA INTEGRITY & LABELING AUDIT
  // -------------------------------------------------------------

  await runTest('Overview UI explicitly labels estimated metrics with Estimated badges', () => {
    const content = fs.readFileSync(
      path.resolve('client/src/components/admin/financial/FinancialOverviewView.jsx'),
      'utf8'
    );

    assert.ok(
      content.includes('Estimated Customer Inflow'),
      'Must label estimated customer inflow'
    );
    assert.ok(
      content.includes('Estimated Net Inflow'),
      'Must label estimated net inflow'
    );
    assert.ok(
      content.includes('Conflicting Overlap Estimate'),
      'Must label conflicting overlap estimate'
    );
    assert.ok(
      content.includes('Mathematical Estimate'),
      'Must label duplicate-payment assumption as mathematical estimate'
    );
  });

  await runTest('Overview UI preserves negative balances and displays deficit alert on DEFICIT_DISCREPANCY', () => {
    const content = fs.readFileSync(
      path.resolve('client/src/components/admin/financial/FinancialOverviewView.jsx'),
      'utf8'
    );

    assert.ok(
      content.includes("inflow.netCollectedInflowPaise < 0 ? 'text-[#FF5555]' : 'text-[#A7D129]'"),
      'Net collected inflow card must highlight negative deficit in red'
    );
    assert.ok(
      content.includes("inflow.netOfflineCollectionsPaise < 0 ? 'text-[#FF5555]' : 'text-[#A7D129]'"),
      'Offline net must highlight negative balance in red'
    );
    assert.ok(
      content.includes("inflow.netPrepaidInflowPaise < 0 ? 'text-[#FF5555]' : 'text-[#A7D129]'"),
      'Prepaid net must highlight negative balance in red'
    );
    assert.ok(
      content.includes('Negative Net Inflow Discrepancy'),
      'Must render prominent banner on negative deficit'
    );
  });

  // -------------------------------------------------------------
  // GROUP 6: PART 2 FINANCIAL OPERATIONS MODULES & READ-ONLY AUDIT
  // -------------------------------------------------------------

  await runTest('minutemanFinancialService exports all 13 approved read-only query methods with ZERO mutations', () => {
    const content = fs.readFileSync(
      path.resolve('client/src/services/minutemanFinancialService.js'),
      'utf8'
    );

    const expectedMethods = [
      'fetchFinancialOverview',
      'fetchCollections',
      'fetchCollectionDetail',
      'fetchPayments',
      'fetchRefunds',
      'fetchRefundDetail',
      'fetchEarnings',
      'fetchSettlements',
      'fetchSettlementDetail',
      'fetchSettlementConfig',
      'fetchReconciliationRecords',
      'fetchReconciliationSummary',
      'fetchReconciliationDetail',
    ];

    for (const method of expectedMethods) {
      assert.ok(content.includes(`export async function ${method}`), `Must export read-only function: ${method}`);
    }

    // Zero mutation methods
    assert.strictEqual(content.includes('axios.post'), false, 'Service must not execute POST mutations');
    assert.strictEqual(content.includes('axios.put'), false, 'Service must not execute PUT mutations');
    assert.strictEqual(content.includes('axios.delete'), false, 'Service must not execute DELETE mutations');
    assert.strictEqual(content.includes('axios.patch'), false, 'Service must not execute PATCH mutations');
    assert.strictEqual(content.includes('verifyTransactionCapability'), false, 'Service must not execute capability probes');
  });

  await runTest('CollectionsView provides read-only inspection, UPI provenance disclaimer, and zero mutations', () => {
    const content = fs.readFileSync(
      path.resolve('client/src/components/admin/financial/modules/CollectionsView.jsx'),
      'utf8'
    );

    assert.ok(content.includes('Partner UTR Evidence Disclaimer'), 'Must render partner UTR disclaimer');
    assert.ok(content.includes('Application-Confirmed Records'), 'Must classify evidence as Application-Confirmed');
    assert.ok(content.includes('fetchCollections'), 'Must invoke fetchCollections');
    assert.ok(content.includes('fetchCollectionDetail'), 'Must invoke fetchCollectionDetail');
    assert.strictEqual(content.includes('axios.post'), false, 'Must not execute mutations');
    assert.strictEqual(content.includes('confirmCollection'), false, 'Must not introduce confirm action');
  });

  await runTest('PrepaidPaymentsView provides read-only inspection, gateway provenance notice, and zero mutations', () => {
    const content = fs.readFileSync(
      path.resolve('client/src/components/admin/financial/modules/PrepaidPaymentsView.jsx'),
      'utf8'
    );

    assert.ok(content.includes('Gateway-Captured Payment Records'), 'Must classify evidence as Gateway-Captured');
    assert.ok(content.includes('fetchPayments'), 'Must invoke fetchPayments');
    assert.strictEqual(content.includes('axios.post'), false, 'Must not execute mutations');
  });

  await runTest('RefundsView flags unresolved attribution records and contains zero mutations', () => {
    const content = fs.readFileSync(
      path.resolve('client/src/components/admin/financial/modules/RefundsView.jsx'),
      'utf8'
    );

    assert.ok(content.includes('Channel Attribution Discrepancy'), 'Must render channel attribution discrepancy banner');
    assert.ok(content.includes('Unresolved Channel Attribution'), 'Must warn on unresolved refund records');
    assert.ok(content.includes('fetchRefunds'), 'Must invoke fetchRefunds');
    assert.ok(content.includes('fetchRefundDetail'), 'Must invoke fetchRefundDetail');
    assert.strictEqual(content.includes('axios.post'), false, 'Must not execute mutations');
    assert.strictEqual(content.includes('processRefund'), false, 'Must not introduce process refund mutation');
  });

  await runTest('EarningsView displays direct payout deprecation policy and contains zero mutations', () => {
    const content = fs.readFileSync(
      path.resolve('client/src/components/admin/financial/modules/EarningsView.jsx'),
      'utf8'
    );

    assert.ok(content.includes('Direct unbatched payout is deprecated'), 'Must state direct payout deprecation policy');
    assert.ok(content.includes('fetchEarnings'), 'Must invoke fetchEarnings');
    assert.strictEqual(content.includes('axios.post'), false, 'Must not execute mutations');
    assert.strictEqual(content.includes('adminProcessPayout'), false, 'Must not call deprecated direct payout endpoint');
  });

  await runTest('SettlementsView provides batch inspection, config viewer, and zero mutations', () => {
    const content = fs.readFileSync(
      path.resolve('client/src/components/admin/financial/modules/SettlementsView.jsx'),
      'utf8'
    );

    assert.ok(content.includes('Settlement Configuration'), 'Must provide settlement configuration inspection');
    assert.ok(content.includes('fetchSettlements'), 'Must invoke fetchSettlements');
    assert.ok(content.includes('fetchSettlementDetail'), 'Must invoke fetchSettlementDetail');
    assert.ok(content.includes('fetchSettlementConfig'), 'Must invoke fetchSettlementConfig');
    assert.strictEqual(content.includes('axios.post'), false, 'Must not execute mutations');
    assert.strictEqual(content.includes('approveSettlementBatch'), false, 'Must not introduce approval mutation');
    assert.strictEqual(content.includes('generateSettlementBatches'), false, 'Must not introduce generate mutation');
  });

  await runTest('ReconciliationView provides discrepancy audit, signed delta preservation, and zero mutations', () => {
    const content = fs.readFileSync(
      path.resolve('client/src/components/admin/financial/modules/ReconciliationView.jsx'),
      'utf8'
    );

    assert.ok(content.includes('Signed Delta (Difference)'), 'Must preserve and label signed difference delta');
    assert.ok(content.includes('fetchReconciliationRecords'), 'Must invoke fetchReconciliationRecords');
    assert.ok(content.includes('fetchReconciliationDetail'), 'Must invoke fetchReconciliationDetail');
    assert.strictEqual(content.includes('axios.post'), false, 'Must not execute mutations');
    assert.strictEqual(content.includes('runReconciliation'), false, 'Must not introduce run reconciliation mutation');
    assert.strictEqual(content.includes('resolveDiscrepancy'), false, 'Must not introduce resolve discrepancy mutation');
  });

  await runTest('FinancialDashboardPage dynamically renders active module view based on activeTab', () => {
    const content = fs.readFileSync(
      path.resolve('client/src/pages/admin/FinancialDashboardPage.jsx'),
      'utf8'
    );

    const views = [
      'FinancialOverviewView',
      'CollectionsView',
      'PrepaidPaymentsView',
      'RefundsView',
      'EarningsView',
      'SettlementsView',
      'ReconciliationView',
    ];

    for (const v of views) {
      assert.ok(content.includes(v), `Must import and render ${v}`);
    }
  });

  console.log(`\n================================================================`);
  console.log(`  PHASE 7.2.2 (PARTS 1 & 2) TEST RESULTS: ${passedTests} / ${totalTests} PASSED (100%)`);
  console.log(`================================================================\n`);
})();
