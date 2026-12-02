const path = require('path');
const serverNodeModules = path.resolve(__dirname, 'server/node_modules');
if (!module.paths.includes(serverNodeModules)) {
  module.paths.unshift(serverNodeModules);
}
require('module')._initPaths();

const assert = require('assert');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, 'server/.env') });
if (!process.env.MONGO_URI) dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_audit';
process.env.JWT_SECRET = JWT_SECRET;

const MinuteManPayment = require('./server/src/models/minuteman/MinuteManPayment');
const MinuteManCollection = require('./server/src/models/minuteman/MinuteManCollection');
const MinuteManRefund = require('./server/src/models/minuteman/MinuteManRefund');
const MinuteManEarning = require('./server/src/models/minuteman/MinuteManEarning');
const MinuteManSettlementBatch = require('./server/src/models/minuteman/MinuteManSettlementBatch');
const MinuteManReconciliation = require('./server/src/models/minuteman/MinuteManReconciliation');
const MinuteManOrder = require('./server/src/models/minuteman/MinuteManOrder');
const FinancialOverviewService = require('./server/src/services/minuteman/financialOverviewService');
const { getFinancialOverview } = require('./server/src/controllers/minuteman/financialOverviewController');
const { protect, authorizeAdmin } = require('./server/src/middleware/authMiddleware');

// Set readyState for middleware db checks after models are safely compiled
mongoose.connection.readyState = 1;

let totalTests = 0;
let passedTests = 0;

const runTest = async (testName, fn) => {
  totalTests++;
  try {
    await fn();
    passedTests++;
    console.log(`  ✔ [PASS] Test ${totalTests}: ${testName}`);
  } catch (err) {
    console.error(`  ✖ [FAIL] Test ${totalTests}: ${testName}`);
    console.error(`     Error: ${err.message}`);
    throw err;
  }
};

// In-Memory Mock Store for Unit Testing
const mockStore = {
  collections: [],
  payments: [],
  refunds: [],
  earnings: [],
  batches: [],
  reconciliations: [],
  orders: [],
  writeAttempts: 0,
};

// Chainable mock query builder that handles compound $or and date queries
function createMockQuery(docsSupplier) {
  return (query = {}) => {
    return {
      select: function () {
        return this;
      },
      lean: async function () {
        let docs = docsSupplier();
        // Support MongoDB $or date filtering
        if (query.$or && Array.isArray(query.$or)) {
          docs = docs.filter((d) => {
            return query.$or.some((branch) => {
              for (const [key, filter] of Object.entries(branch)) {
                if (filter === null) {
                  if (d[key] !== null && d[key] !== undefined) return false;
                } else if (filter && filter.$not && filter.$not.$type === 'date') {
                  const val = d[key];
                  const isDate =
                    val !== null &&
                    val !== undefined &&
                    (val instanceof Date || (typeof val === 'string' && val !== 'invalid-date' && !isNaN(new Date(val).getTime())));
                  if (isDate) return false;
                } else if (filter && (filter.$gte || filter.$lt)) {
                  const val = d[key] ? new Date(d[key]).getTime() : null;
                  if (!val || isNaN(val)) return false;
                  if (filter.$gte && val < new Date(filter.$gte).getTime()) return false;
                  if (filter.$lt && val >= new Date(filter.$lt).getTime()) return false;
                }
              }
              return true;
            });
          });
        }
        return docs;
      },
    };
  };
}

// Setup Mongoose Model Mocks
function installMocks() {
  MinuteManCollection.find = createMockQuery(() => mockStore.collections);
  MinuteManPayment.find = createMockQuery(() => mockStore.payments);
  MinuteManRefund.find = createMockQuery(() => mockStore.refunds);
  MinuteManEarning.find = createMockQuery(() => mockStore.earnings);
  MinuteManSettlementBatch.find = createMockQuery(() => mockStore.batches);
  MinuteManReconciliation.find = createMockQuery(() => mockStore.reconciliations);
  MinuteManOrder.find = (query = {}) => {
    return {
      select: function () {
        return this;
      },
      lean: async function () {
        let docs = mockStore.orders;
        if (query.paymentMode) docs = docs.filter((o) => o.paymentMode === query.paymentMode);
        if (query.paymentStatus && query.paymentStatus.$in) {
          docs = docs.filter((o) => query.paymentStatus.$in.includes(o.paymentStatus));
        }
        if (query.orderStatus && query.orderStatus.$in) {
          docs = docs.filter((o) => query.orderStatus.$in.includes(o.orderStatus));
        }
        return docs;
      },
    };
  };

  // Intercept write attempts across all models
  const recordWrite = () => {
    mockStore.writeAttempts++;
  };
  MinuteManCollection.create = recordWrite;
  MinuteManPayment.create = recordWrite;
  MinuteManRefund.create = recordWrite;
  MinuteManEarning.create = recordWrite;
  MinuteManSettlementBatch.create = recordWrite;
  MinuteManReconciliation.create = recordWrite;
  MinuteManOrder.create = recordWrite;
}

function resetMockStore() {
  mockStore.collections = [];
  mockStore.payments = [];
  mockStore.refunds = [];
  mockStore.earnings = [];
  mockStore.batches = [];
  mockStore.reconciliations = [];
  mockStore.orders = [];
  mockStore.writeAttempts = 0;
}

async function runPhase7_2_1_2AuditSuite() {
  console.log('\n================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 7 PHASE 7.2.1.2 AUDIT SUITE');
  console.log('  (Unresolved Refund Sources, Event-Date Confidence & Evidence Closure)');
  console.log('================================================================\n');

  installMocks();

  // -------------------------------------------------------------
  // Test 1: Action-Item Total Reconciliation (Exact Sum Guarantee)
  // -------------------------------------------------------------
  await runTest('Action-item category counts sum exactly to totalActionRecordsCount and totalActionItemsCount', async () => {
    resetMockStore();
    mockStore.collections = [
      { collectionStatus: 'DISPUTED', amountPaise: 1000, orderId: 'ord-101', submittedAt: new Date() },
      { collectionStatus: 'DISPUTED', amountPaise: 1200, orderId: 'ord-102', submittedAt: new Date() },
      { collectionStatus: 'AWAITING_STUDENT_CONFIRMATION', amountPaise: 2000, orderId: 'ord-103', submittedAt: new Date() },
    ];
    mockStore.refunds = [
      { refundStatus: 'REQUESTED', amountPaise: 1500, orderId: 'ord-201', createdAt: new Date() },
      { refundStatus: 'APPROVED', amountPaise: 850, orderId: 'ord-202', approvedAt: new Date() },
    ];
    mockStore.batches = [
      { batchStatus: 'PENDING_REVIEW', netPayablePaise: 5000, batchId: 'B-01', createdAt: new Date() },
      { batchStatus: 'PENDING_REVIEW', netPayablePaise: 3000, batchId: 'B-02', createdAt: new Date() },
      { batchStatus: 'PENDING_REVIEW', netPayablePaise: 2000, batchId: 'B-03', createdAt: new Date() },
      { batchStatus: 'PENDING_REVIEW', netPayablePaise: 1000, batchId: 'B-04', createdAt: new Date() },
    ];
    mockStore.reconciliations = [
      { reconciliationStatus: 'MISMATCH', reconciliationId: 'R-01', runAt: new Date() },
      { reconciliationStatus: 'REQUIRES_REVIEW', reconciliationId: 'R-02', runAt: new Date() },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const action = result.summary.actionRequired;

    // Disputed: 2, Awaiting: 1, Req Refund: 1, Appr Refund: 1, Batches: 4, Mismatch: 1, Rec Review: 1 -> Sum = 11
    const manualSum = action.actionCategories.reduce((sum, c) => sum + c.count, 0);
    assert.strictEqual(manualSum, 11);
    assert.strictEqual(action.totalActionRecordsCount, 11);
    assert.strictEqual(action.totalActionItemsCount, 11);
  });

  // -------------------------------------------------------------
  // Test 2: Unique Action-Item Case Deduplication
  // -------------------------------------------------------------
  await runTest('Correct unique action-item case deduplication across overlapping order records', async () => {
    resetMockStore();
    const sharedOrderId = 'ord-dispute-and-refund';

    // Same order has both a collection dispute AND a pending refund request
    mockStore.collections = [
      { collectionStatus: 'DISPUTED', amountPaise: 2000, orderId: sharedOrderId, submittedAt: new Date() },
    ];
    mockStore.refunds = [
      { refundStatus: 'REQUESTED', amountPaise: 2000, orderId: sharedOrderId, createdAt: new Date() },
    ];
    // Separate unrelated batch
    mockStore.batches = [
      { batchStatus: 'PENDING_REVIEW', netPayablePaise: 1500, batchId: 'B-10', createdAt: new Date() },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const action = result.summary.actionRequired;

    // Category counts: 1 disputed + 1 requested refund + 1 batch review = 3 action records
    assert.strictEqual(action.totalActionRecordsCount, 3);
    assert.strictEqual(action.totalActionItemsCount, 3);

    // But because ord-dispute-and-refund shares the order, unique underlying cases = 2 (order + batch)
    assert.strictEqual(action.uniqueActionCasesCount, 2);
    assert.strictEqual(action.overlappingCasesCount, 1);
  });

  // -------------------------------------------------------------
  // Test 3: Small Legitimate Paise Values (No False Magnitude Guessing)
  // -------------------------------------------------------------
  await runTest('Small legitimate amountPaise values (e.g. 50 paise) remain strictly paise without scaling', async () => {
    resetMockStore();
    mockStore.collections = [
      { amountPaise: 50, collectionStatus: 'CONFIRMED', collectionMethod: 'CASH', confirmedAt: new Date() },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    // Must remain 50 paise, NOT 5000 paise
    assert.strictEqual(result.summary.collections.totalConfirmedPaise, 50);
    assert.strictEqual(result.summary.collections.totalConfirmedRupees, '0.50');
  });

  // -------------------------------------------------------------
  // Test 4: Explicit Legacy Rupee Conversion
  // -------------------------------------------------------------
  await runTest('Explicit legacy rupee record with provenance marker converts correctly with audit warning', async () => {
    resetMockStore();
    mockStore.earnings = [
      {
        amount: 15,
        isLegacyRupees: true, // Explicit unit provenance
        earningStatus: 'ELIGIBLE',
        eligibleAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    assert.strictEqual(result.summary.partnerEarnings.totalAccruedPaise, 1500);
    assert.strictEqual(result.summary.partnerEarnings.totalAccruedRupees, '15.00');
    assert.strictEqual(result.summary.dataQualityWarnings.some((w) => w.code === 'LEGACY_RUPEE_CONVERTED'), true);
  });

  // -------------------------------------------------------------
  // Test 5: Ambiguous Legacy-Unit Exclusion
  // -------------------------------------------------------------
  await runTest('Ambiguous legacy record lacking amountPaise and unit markers is excluded and warned about', async () => {
    resetMockStore();
    mockStore.earnings = [
      {
        amount: 15, // Lacks amountPaise, lacks migration marker, lacks isLegacyRupees
        earningStatus: 'ELIGIBLE',
        eligibleAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    // Magnitude guessing is strictly forbidden; record must be excluded from totals
    assert.strictEqual(result.summary.partnerEarnings.totalAccruedPaise, 0);
    assert.strictEqual(result.summary.dataQualityWarnings.some((w) => w.code === 'AMBIGUOUS_MONETARY_UNIT'), true);
  });

  // -------------------------------------------------------------
  // Test 6: Invalid Monetary Value Rejection
  // -------------------------------------------------------------
  await runTest('Negative, fractional, non-finite, and unsafe integers are rejected from aggregation', async () => {
    resetMockStore();
    mockStore.collections = [
      { amountPaise: -500, collectionStatus: 'CONFIRMED', collectionMethod: 'CASH', confirmedAt: new Date() }, // Negative
      { amountPaise: 120.45, collectionStatus: 'CONFIRMED', collectionMethod: 'CASH', confirmedAt: new Date() }, // Fractional
      { amountPaise: Infinity, collectionStatus: 'CONFIRMED', collectionMethod: 'CASH', confirmedAt: new Date() }, // Non-finite
      { amountPaise: Number.MAX_SAFE_INTEGER + 10, collectionStatus: 'CONFIRMED', collectionMethod: 'CASH', confirmedAt: new Date() }, // Unsafe
      { amountPaise: 5000, collectionStatus: 'CONFIRMED', collectionMethod: 'CASH', confirmedAt: new Date() }, // Valid
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    // Only the valid 5000 paise collection can enter the total
    assert.strictEqual(result.summary.collections.totalConfirmedPaise, 5000);
    assert.strictEqual(result.summary.collections.confirmedCount, 1);
    assert.strictEqual(result.summary.dataQualityWarnings.filter((w) => w.code === 'INVALID_MONETARY_VALUE').length, 4);
  });

  // -------------------------------------------------------------
  // Test 7: Financial Event-Date Filtering Semantics
  // -------------------------------------------------------------
  await runTest('Financial event-date filtering enforces confirmation, payment, and payout timestamps', async () => {
    resetMockStore();
    // Collection confirmed inside reporting window
    mockStore.collections = [
      {
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date('2026-11-15T10:00:00Z'),
        createdAt: new Date('2026-10-25T10:00:00Z'), // Created prior month
      },
      {
        amountPaise: 8000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date('2026-12-05T10:00:00Z'), // Confirmed subsequent month
        createdAt: new Date('2026-11-20T10:00:00Z'),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview({
      startDate: '2026-11-01T00:00:00Z',
      endDate: '2026-12-01T00:00:00Z',
    });

    // Only the record confirmed in November must enter confirmed collections
    assert.strictEqual(result.summary.collections.totalConfirmedPaise, 10000);
    assert.strictEqual(result.summary.collections.confirmedCount, 1);
  });

  // -------------------------------------------------------------
  // Test 8: Record Created and Financially Processed in Different Periods
  // -------------------------------------------------------------
  await runTest('Refund created in period 1 but processed in period 2 is accounted strictly in period 2', async () => {
    resetMockStore();
    mockStore.refunds = [
      {
        amountPaise: 4000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        createdAt: new Date('2026-10-28T09:00:00Z'), // October request
        processedAt: new Date('2026-11-04T14:30:00Z'), // November disbursement
      },
    ];

    // Filter October
    const octResult = await FinancialOverviewService.getFinancialOverview({
      startDate: '2026-10-01T00:00:00Z',
      endDate: '2026-11-01T00:00:00Z',
    });
    // In October, it was not yet processed!
    assert.strictEqual(octResult.summary.refunds.totalProcessedPaise, 0);

    // Filter November
    const novResult = await FinancialOverviewService.getFinancialOverview({
      startDate: '2026-11-01T00:00:00Z',
      endDate: '2026-12-01T00:00:00Z',
    });
    // In November, the financial disbursement event took place
    assert.strictEqual(novResult.summary.refunds.totalProcessedPaise, 4000);
    assert.strictEqual(novResult.summary.refunds.processedCount, 1);
  });

  // -------------------------------------------------------------
  // Test 9: Refund-to-Source Association
  // -------------------------------------------------------------
  await runTest('Refund associates cleanly with originating payment and deducts from prepaid inflow', async () => {
    resetMockStore();
    const orderId = 'ord-prepaid-ref';
    mockStore.payments = [
      {
        transactionId: 'TXN-901',
        amountPaise: 20000,
        amount: 20000, // ₹200.00
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paymentMode: 'PREPAID',
        orderId,
        paidAt: new Date(),
      },
    ];
    mockStore.refunds = [
      {
        refundId: 'RFND-901',
        amountPaise: 5000, // ₹50.00
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        paymentId: 'TXN-901',
        orderId,
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    assert.strictEqual(result.summary.inflowOverview.capturedPrepaidPaymentsPaise, 20000);
    assert.strictEqual(result.summary.inflowOverview.totalProcessedRefundsPaise, 5000);
    assert.strictEqual(result.summary.inflowOverview.netPrepaidInflowPaise, 15000);
    assert.strictEqual(result.summary.inflowOverview.netCollectedInflowPaise, 15000);
    assert.strictEqual(result.summary.inflowOverview.netInflowCalculationStatus, 'VERIFIED');
  });

  // -------------------------------------------------------------
  // Test 10: Duplicate Refund Protection
  // -------------------------------------------------------------
  await runTest('Duplicate refund instances are skipped and warned about', async () => {
    resetMockStore();
    const duplicateRefundId = 'MM-RFND-DUP-01';
    mockStore.refunds = [
      {
        refundId: duplicateRefundId,
        amountPaise: 3000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        processedAt: new Date(),
      },
      {
        refundId: duplicateRefundId, // Exact duplicate record in query
        amountPaise: 3000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    // Must be counted once only
    assert.strictEqual(result.summary.refunds.totalProcessedPaise, 3000);
    assert.strictEqual(result.summary.refunds.processedCount, 1);
    assert.strictEqual(result.summary.dataQualityWarnings.some((w) => w.code === 'DUPLICATE_REFUND_DETECTED'), true);
  });

  // -------------------------------------------------------------
  // Test 11: Over-Refund Detection
  // -------------------------------------------------------------
  await runTest('Accumulated refunds exceeding source transaction trigger OVER_REFUND_DETECTED warning', async () => {
    resetMockStore();
    const orderId = 'ord-source-small';
    mockStore.payments = [
      {
        transactionId: 'TXN-SMALL',
        amountPaise: 2000,
        amount: 2000, // ₹20.00 source
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paymentMode: 'PREPAID',
        orderId,
        paidAt: new Date(),
      },
    ];
    mockStore.refunds = [
      {
        refundId: 'RFND-OVER',
        amountPaise: 5000, // ₹50.00 refund (exceeds ₹20 source!)
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        paymentId: 'TXN-SMALL',
        orderId,
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    assert.strictEqual(result.summary.dataQualityWarnings.some((w) => w.code === 'OVER_REFUND_DETECTED'), true);
    assert.strictEqual(result.summary.inflowOverview.netInflowCalculationStatus, 'DEFICIT_DISCREPANCY');
    assert.strictEqual(result.summary.inflowOverview.netPrepaidInflowPaise < 0, true);
  });

  // -------------------------------------------------------------
  // Test 12: Missing Source Transaction Handling & Unresolved Source Classification
  // -------------------------------------------------------------
  await runTest('Processed refund with missing source transaction surfaces UNRESOLVED_REFUND_SOURCE and MISSING_REFUND_SOURCE_TRANSACTION', async () => {
    resetMockStore();
    // Provide a valid payment to maintain positive net balance so REQUIRES_REVIEW is tested cleanly
    mockStore.payments = [
      {
        transactionId: 'TXN-BASE',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paymentMode: 'PREPAID',
        orderId: 'ord-base',
        paidAt: new Date(),
      },
    ];
    mockStore.refunds = [
      {
        refundId: 'RFND-ORPHAN',
        amountPaise: 1500,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        orderId: 'ord-does-not-exist',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    assert.strictEqual(result.summary.dataQualityWarnings.some((w) => w.code === 'MISSING_REFUND_SOURCE_TRANSACTION'), true);
    assert.strictEqual(result.summary.dataQualityWarnings.some((w) => w.code === 'UNRESOLVED_REFUND_SOURCE' && w.reason === 'NO_ORIGINATING_TRANSACTION_FOR_ORDER'), true);
    assert.strictEqual(result.summary.refunds.sourceResolution.unresolvedCount, 1);
    assert.strictEqual(result.summary.refunds.sourceResolution.unresolvedPaise, 1500);
    assert.strictEqual(result.summary.inflowOverview.unresolvedRefundsCount, 1);
    assert.strictEqual(result.summary.inflowOverview.netInflowCalculationStatus, 'REQUIRES_REVIEW');
  });

  // -------------------------------------------------------------
  // Test 13: Channel-Isolated Refund Deductions via Explicit Source References
  // -------------------------------------------------------------
  await runTest('Channel-isolated refund deductions: originating collection reference deducts from offline collections, originating payment reference deducts from prepaid', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COL-1',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        orderId: 'ord-cash',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-1',
        amountPaise: 20000,
        amount: 20000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paymentMode: 'PREPAID',
        orderId: 'ord-online',
        paidAt: new Date(),
      },
    ];
    mockStore.refunds = [
      {
        refundId: 'RFND-COL',
        amountPaise: 2000,
        refundStatus: 'PROCESSED',
        refundMethod: 'CASH',
        collectionId: 'COL-1',
        orderId: 'ord-cash',
        processedAt: new Date(),
      },
      {
        refundId: 'RFND-PAY',
        amountPaise: 5000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        paymentId: 'TXN-1',
        orderId: 'ord-online',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    // Source resolution population breakdown
    assert.strictEqual(result.summary.refunds.sourceResolution.resolvedOfflineCount, 1);
    assert.strictEqual(result.summary.refunds.sourceResolution.resolvedPrepaidCount, 1);
    assert.strictEqual(result.summary.refunds.sourceResolution.unresolvedCount, 0);

    // Offline net: 10000 - 2000 = 8000
    assert.strictEqual(inflow.netOfflineCollectionsPaise, 8000);
    // Prepaid net: 20000 - 5000 = 15000
    assert.strictEqual(inflow.netPrepaidInflowPaise, 15000);
    // Net known attributed inflow: 8000 + 15000 = 23000
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 23000);
    // Total net: 8000 + 15000 = 23000
    assert.strictEqual(inflow.netCollectedInflowPaise, 23000);
    assert.strictEqual(inflow.netInflowCalculationStatus, 'VERIFIED');
  });

  // -------------------------------------------------------------
  // Test 14: Refund Method/Status Subtotal Reconciliation
  // -------------------------------------------------------------
  await runTest('Refund processedByMethod reconciles 1:1 with totalProcessedPaise and processedCount', async () => {
    resetMockStore();
    mockStore.refunds = [
      { amountPaise: 5000, refundStatus: 'PROCESSED', refundMethod: 'RAZORPAY', processedAt: new Date() },
      { amountPaise: 2000, refundStatus: 'PROCESSED', refundMethod: 'CASH', processedAt: new Date() },
      { amountPaise: 1500, refundStatus: 'REQUESTED', refundMethod: 'UPI_DIRECT', createdAt: new Date() }, // Pending
      { amountPaise: 1000, refundStatus: 'REJECTED', refundMethod: 'MANUAL', createdAt: new Date() }, // Rejected
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const ref = result.summary.refunds;

    // Processed total: 5000 + 2000 = 7000 paise (2 records)
    assert.strictEqual(ref.totalProcessedPaise, 7000);
    assert.strictEqual(ref.processedCount, 2);

    // processedByMethod sum must match totalProcessed exactly!
    const methodProcessedSum = Object.values(ref.processedByMethod).reduce((sum, m) => sum + m.amountPaise, 0);
    const methodProcessedCount = Object.values(ref.processedByMethod).reduce((sum, m) => sum + m.count, 0);
    assert.strictEqual(methodProcessedSum, 7000);
    assert.strictEqual(methodProcessedCount, 2);

    // allRequestsByMethod covers all 4 records (9500 paise)
    const allRequestsSum = Object.values(ref.allRequestsByMethod).reduce((sum, m) => sum + m.amountPaise, 0);
    assert.strictEqual(allRequestsSum, 9500);
    assert.strictEqual(ref.byStatus.PROCESSED.amountPaise, 7000);
    assert.strictEqual(ref.byStatus.REQUESTED.amountPaise, 1500);
    assert.strictEqual(ref.byStatus.REJECTED.amountPaise, 1000);
  });

  // -------------------------------------------------------------
  // Test 15: Empty Historical Data Handling
  // -------------------------------------------------------------
  await runTest('Empty historical dataset returns zeroed structures without errors or NaN', async () => {
    resetMockStore();
    const result = await FinancialOverviewService.getFinancialOverview();
    assert.strictEqual(result.success, true);
    assert.strictEqual(result.summary.inflowOverview.grossCollectedInflowPaise, 0);
    assert.strictEqual(result.summary.inflowOverview.netCollectedInflowPaise, 0);
    assert.strictEqual(result.summary.collections.totalConfirmedPaise, 0);
    assert.strictEqual(result.summary.prepaidPayments.totalCapturedGrossPaise, 0);
    assert.strictEqual(result.summary.refunds.totalProcessedPaise, 0);
    assert.strictEqual(result.summary.partnerEarnings.totalAccruedPaise, 0);
    assert.strictEqual(result.summary.settlementBatches.totalDisbursedPaise, 0);
    assert.strictEqual(result.summary.reconciliation.totalRecords, 0);
    assert.strictEqual(result.summary.actionRequired.totalActionItemsCount, 0);
  });

  // -------------------------------------------------------------
  // Test 16: Existing RBAC Enforced (401, 403, 200)
  // -------------------------------------------------------------
  await runTest('RBAC correctly enforces 401 for unauthenticated and 403 for student/partner', async () => {
    // 1. Unauthenticated -> 401
    const unauthReq = { headers: {} };
    let unauthStatus = null;
    let unauthJson = null;
    await protect(unauthReq, {
      status: (s) => ({ json: (j) => { unauthStatus = s; unauthJson = j; } }),
    }, () => {});
    assert.strictEqual(unauthStatus, 401);

    // 2. Student -> 403
    const studentToken = jwt.sign({ id: '507f1f77bcf86cd799439011', role: 'STUDENT' }, JWT_SECRET);
    const stuReq = { headers: { authorization: `Bearer ${studentToken}` }, user: { role: 'STUDENT' } };
    let stuStatus = null;
    authorizeAdmin(stuReq, {
      status: (s) => ({ json: (j) => { stuStatus = s; } }),
    }, () => {});
    assert.strictEqual(stuStatus, 403);

    // 3. Admin -> 200
    const adminToken = jwt.sign({ id: '6a99796e658e0c61760c4d2b', role: 'ADMIN' }, JWT_SECRET);
    const adminReq = {
      headers: { authorization: `Bearer ${adminToken}` },
      user: { _id: '6a99796e658e0c61760c4d2b', role: 'ADMIN', name: 'Master Admin' },
      query: {},
    };
    let adminStatus = null;
    let adminJson = null;
    await getFinancialOverview(adminReq, {
      status: (s) => ({ json: (j) => { adminStatus = s; adminJson = j; } }),
    });
    assert.strictEqual(adminStatus, 200);
    assert.strictEqual(adminJson.success, true);
  });

  // -------------------------------------------------------------
  // Test 17: Zero Database Mutation Behavior
  // -------------------------------------------------------------
  await runTest('Zero database mutations executed across all test fixtures and requests', async () => {
    assert.strictEqual(mockStore.writeAttempts, 0);
  });

  // -------------------------------------------------------------
  // Test 18: Transaction Capability Probe Remains Bypassed
  // -------------------------------------------------------------
  await runTest('Transaction capability probe remains bypassed with NOT_CHECKED status', async () => {
    resetMockStore();
    const result = await FinancialOverviewService.getFinancialOverview();
    assert.strictEqual(result.summary.transactionCapability.status, 'NOT_CHECKED');
    assert.strictEqual(result.summary.transactionCapability.capable, null);
    assert.ok(result.summary.transactionCapability.message.includes('skipped to maintain strict read-only execution'));
  });

  // =============================================================
  // SECTION G: PHASE 7.2.1.2 AUDIT & HARDENING (Tests 19–32)
  // =============================================================

  // -------------------------------------------------------------
  // Test 19: Refund Source: Missing source (no ID or order link)
  // -------------------------------------------------------------
  await runTest('Refund source: Missing source record classified as UNRESOLVED_SOURCE and excluded from channel deductions', async () => {
    resetMockStore();
    mockStore.collections = [
      { collectionId: 'COL-100', amountPaise: 10000, collectionStatus: 'CONFIRMED', collectionMethod: 'CASH', confirmedAt: new Date() },
    ];
    mockStore.payments = [
      { transactionId: 'TXN-100', amountPaise: 20000, amount: 20000, _monetaryMigrationVersion: 1, status: 'PAID', paidAt: new Date() },
    ];
    mockStore.refunds = [
      { refundId: 'RFND-UNLINKED-01', amountPaise: 3000, refundStatus: 'PROCESSED', refundMethod: 'CASH', processedAt: new Date() },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;
    const refunds = result.summary.refunds;

    // Must be classified as UNRESOLVED_SOURCE
    assert.strictEqual(refunds.sourceResolution.unresolvedCount, 1);
    assert.strictEqual(refunds.sourceResolution.unresolvedPaise, 3000);
    assert.strictEqual(inflow.unresolvedRefundsPaise, 3000);
    assert.strictEqual(inflow.unresolvedRefundsCount, 1);

    // Excluded from channel deductions:
    assert.strictEqual(inflow.netOfflineCollectionsPaise, 10000); // 10000 - 0
    assert.strictEqual(inflow.netPrepaidInflowPaise, 20000); // 20000 - 0
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW');
    assert.ok(result.summary.dataQualityWarnings.some((w) => w.code === 'UNRESOLVED_REFUND_SOURCE'));
  });

  // -------------------------------------------------------------
  // Test 20: Refund Source: Deleted source (paymentId / collectionId not in DB)
  // -------------------------------------------------------------
  await runTest('Refund source: Deleted/non-existent paymentId classified as UNRESOLVED_SOURCE', async () => {
    resetMockStore();
    mockStore.refunds = [
      { refundId: 'RFND-DELETED-SRC', paymentId: 'TXN-PURGED-999', amountPaise: 4000, refundStatus: 'PROCESSED', refundMethod: 'RAZORPAY', processedAt: new Date() },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const refunds = result.summary.refunds;
    assert.strictEqual(refunds.sourceResolution.unresolvedCount, 1);
    assert.strictEqual(refunds.sourceResolution.unresolvedPaise, 4000);
    assert.ok(result.summary.dataQualityWarnings.some((w) => w.code === 'UNRESOLVED_REFUND_SOURCE' && w.reason === 'PAYMENT_NOT_FOUND_OR_DELETED'));
  });

  // -------------------------------------------------------------
  // Test 21: Refund Source: Ambiguous order with both payment and collection
  // -------------------------------------------------------------
  await runTest('Refund source: Ambiguous order with both payment and collection records flagged as UNRESOLVED_SOURCE', async () => {
    resetMockStore();
    const sharedOrderId = 'ord-dual-channel-01';
    mockStore.collections = [
      { collectionId: 'COL-DUAL', orderId: sharedOrderId, amountPaise: 5000, collectionStatus: 'CONFIRMED', collectionMethod: 'CASH', confirmedAt: new Date() },
    ];
    mockStore.payments = [
      { transactionId: 'TXN-DUAL', orderId: sharedOrderId, amountPaise: 5000, amount: 5000, _monetaryMigrationVersion: 1, status: 'PAID', paidAt: new Date() },
    ];
    // Refund specifies only orderId, without collectionId or paymentId
    mockStore.refunds = [
      { refundId: 'RFND-AMBIGUOUS-ORDER', orderId: sharedOrderId, amountPaise: 2500, refundStatus: 'PROCESSED', refundMethod: 'MANUAL', processedAt: new Date() },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const refunds = result.summary.refunds;
    assert.strictEqual(refunds.sourceResolution.unresolvedCount, 1);
    assert.strictEqual(refunds.sourceResolution.unresolvedPaise, 2500);
    assert.strictEqual(result.summary.inflowOverview.netOfflineCollectionsPaise, 5000);
    assert.strictEqual(result.summary.inflowOverview.netPrepaidInflowPaise, 5000);
    assert.ok(result.summary.dataQualityWarnings.some((w) => w.code === 'UNRESOLVED_REFUND_SOURCE' && w.reason === 'AMBIGUOUS_ORDER_MULTIPLE_CHANNELS'));
  });

  // -------------------------------------------------------------
  // Test 22: Refund Source: Correct offline source resolution
  // -------------------------------------------------------------
  await runTest('Refund source: Correct offline source identified via collectionId and deducted from offline collections', async () => {
    resetMockStore();
    mockStore.collections = [
      { collectionId: 'COL-EXACT-01', amountPaise: 15000, collectionStatus: 'CONFIRMED', collectionMethod: 'CASH', confirmedAt: new Date() },
    ];
    mockStore.refunds = [
      { refundId: 'RFND-OFFLINE-OK', collectionId: 'COL-EXACT-01', amountPaise: 3000, refundStatus: 'PROCESSED', refundMethod: 'CASH', processedAt: new Date() },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;
    const refunds = result.summary.refunds;
    assert.strictEqual(refunds.sourceResolution.resolvedOfflineCount, 1);
    assert.strictEqual(refunds.sourceResolution.resolvedOfflinePaise, 3000);
    assert.strictEqual(inflow.netOfflineCollectionsPaise, 12000); // 15000 - 3000
    assert.strictEqual(refunds.sourceResolution.unresolvedCount, 0);
  });

  // -------------------------------------------------------------
  // Test 23: Refund Source: Correct prepaid source resolution
  // -------------------------------------------------------------
  await runTest('Refund source: Correct prepaid source identified via paymentId and deducted from prepaid payments', async () => {
    resetMockStore();
    mockStore.payments = [
      { transactionId: 'TXN-EXACT-01', amountPaise: 25000, amount: 25000, _monetaryMigrationVersion: 1, status: 'PAID', paidAt: new Date() },
    ];
    mockStore.refunds = [
      { refundId: 'RFND-PREPAID-OK', paymentId: 'TXN-EXACT-01', amountPaise: 7000, refundStatus: 'PROCESSED', refundMethod: 'RAZORPAY', processedAt: new Date() },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;
    const refunds = result.summary.refunds;
    assert.strictEqual(refunds.sourceResolution.resolvedPrepaidCount, 1);
    assert.strictEqual(refunds.sourceResolution.resolvedPrepaidPaise, 7000);
    assert.strictEqual(inflow.netPrepaidInflowPaise, 18000); // 25000 - 7000
    assert.strictEqual(refunds.sourceResolution.unresolvedCount, 0);
  });

  // -------------------------------------------------------------
  // Test 24: Refund Source: Multiple refunds against duplicate source accumulate & detect over-refund
  // -------------------------------------------------------------
  await runTest('Refund source: Multiple refunds against same source accumulate and trigger OVER_REFUND_DETECTED if exceeding', async () => {
    resetMockStore();
    mockStore.payments = [
      { transactionId: 'TXN-MULTI-REF', amountPaise: 10000, amount: 10000, _monetaryMigrationVersion: 1, status: 'PAID', paidAt: new Date() },
    ];
    mockStore.refunds = [
      { refundId: 'RFND-PART-1', paymentId: 'TXN-MULTI-REF', amountPaise: 6000, refundStatus: 'PROCESSED', refundMethod: 'RAZORPAY', processedAt: new Date() },
      { refundId: 'RFND-PART-2', paymentId: 'TXN-MULTI-REF', amountPaise: 5000, refundStatus: 'PROCESSED', refundMethod: 'RAZORPAY', processedAt: new Date() }, // 6000 + 5000 = 11000 > 10000!
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    assert.strictEqual(result.summary.refunds.sourceResolution.resolvedPrepaidCount, 2);
    assert.strictEqual(result.summary.refunds.sourceResolution.resolvedPrepaidPaise, 11000);
    assert.ok(result.summary.dataQualityWarnings.some((w) => w.code === 'OVER_REFUND_DETECTED'));
  });

  // -------------------------------------------------------------
  // Test 25: Refund Source: Unresolved refund excluded from both channel deductions
  // -------------------------------------------------------------
  await runTest('Refund source: Unresolved refund strictly excluded from both channel deductions and marks status REQUIRES_REVIEW', async () => {
    resetMockStore();
    mockStore.collections = [
      { collectionId: 'COL-ISOLATE', amountPaise: 10000, collectionStatus: 'CONFIRMED', collectionMethod: 'CASH', confirmedAt: new Date() },
    ];
    mockStore.payments = [
      { transactionId: 'TXN-ISOLATE', amountPaise: 20000, amount: 20000, _monetaryMigrationVersion: 1, status: 'PAID', paidAt: new Date() },
    ];
    mockStore.refunds = [
      { refundId: 'RFND-ORPHAN-ISOLATE', amountPaise: 4000, refundStatus: 'PROCESSED', refundMethod: 'CASH', processedAt: new Date() }, // Missing source
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;
    // Offline net untouched: 10000
    assert.strictEqual(inflow.netOfflineCollectionsPaise, 10000);
    // Prepaid net untouched: 20000
    assert.strictEqual(inflow.netPrepaidInflowPaise, 20000);
    // Unresolved tracked separately: 4000
    assert.strictEqual(inflow.unresolvedRefundsPaise, 4000);
    assert.strictEqual(inflow.unresolvedRefundsCount, 1);
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW');
  });

  // -------------------------------------------------------------
  // Test 26: Event-Date Confidence: Confirmed collection with confirmedAt
  // -------------------------------------------------------------
  await runTest('Event date: Confirmed collection with confirmedAt classified as verifiedCount and VERIFIED status', async () => {
    resetMockStore();
    mockStore.collections = [
      { collectionId: 'COL-CONF-VER', amountPaise: 8000, collectionStatus: 'CONFIRMED', collectionMethod: 'CASH', confirmedAt: new Date('2026-11-10T12:00:00Z') },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const conf = result.summary.collections.eventDateConfidence;
    assert.strictEqual(conf.verifiedCount, 1);
    assert.strictEqual(conf.verifiedPaise, 8000);
    assert.strictEqual(conf.fallbackCount, 0);
    assert.strictEqual(conf.status, 'VERIFIED');
  });

  // -------------------------------------------------------------
  // Test 27: Event-Date Confidence: Collection with missing confirmedAt
  // -------------------------------------------------------------
  await runTest('Event date: Confirmed collection missing confirmedAt classified as fallbackCount with PARTIAL status', async () => {
    resetMockStore();
    mockStore.collections = [
      { collectionId: 'COL-CONF-FALL', amountPaise: 8000, collectionStatus: 'CONFIRMED', collectionMethod: 'CASH', createdAt: new Date('2026-11-10T12:00:00Z') }, // missing confirmedAt
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const conf = result.summary.collections.eventDateConfidence;
    assert.strictEqual(conf.verifiedCount, 0);
    assert.strictEqual(conf.fallbackCount, 1);
    assert.strictEqual(conf.fallbackPaise, 8000);
    assert.strictEqual(conf.status, 'PARTIAL');
    assert.ok(result.summary.dataQualityWarnings.some((w) => w.code === 'EVENT_TIMESTAMP_FALLBACK' && w.category === 'collections'));
  });

  // -------------------------------------------------------------
  // Test 28: Event-Date Confidence: Payment with missing paidAt and verifiedAt
  // -------------------------------------------------------------
  await runTest('Event date: Captured payment missing paidAt and verifiedAt classified as fallbackCount with PARTIAL status', async () => {
    resetMockStore();
    mockStore.payments = [
      { transactionId: 'TXN-FALL', amountPaise: 12000, amount: 12000, _monetaryMigrationVersion: 1, status: 'PAID', createdAt: new Date('2026-11-10T12:00:00Z') }, // missing paidAt and verifiedAt
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const conf = result.summary.prepaidPayments.eventDateConfidence;
    assert.strictEqual(conf.verifiedCount, 0);
    assert.strictEqual(conf.fallbackCount, 1);
    assert.strictEqual(conf.fallbackPaise, 12000);
    assert.strictEqual(conf.status, 'PARTIAL');
    assert.ok(result.summary.dataQualityWarnings.some((w) => w.code === 'EVENT_TIMESTAMP_FALLBACK' && w.category === 'prepaidPayments'));
  });

  // -------------------------------------------------------------
  // Test 29: Event-Date Confidence: Refund with missing processedAt
  // -------------------------------------------------------------
  await runTest('Event date: Processed refund missing processedAt classified as fallbackCount with PARTIAL status', async () => {
    resetMockStore();
    mockStore.refunds = [
      { refundId: 'RFND-FALL', amountPaise: 3500, refundStatus: 'PROCESSED', refundMethod: 'RAZORPAY', createdAt: new Date('2026-11-10T12:00:00Z') }, // missing processedAt
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const conf = result.summary.refunds.eventDateConfidence;
    assert.strictEqual(conf.verifiedCount, 0);
    assert.strictEqual(conf.fallbackCount, 1);
    assert.strictEqual(conf.fallbackPaise, 3500);
    assert.strictEqual(conf.status, 'PARTIAL');
    assert.ok(result.summary.dataQualityWarnings.some((w) => w.code === 'EVENT_TIMESTAMP_FALLBACK' && w.category === 'refunds'));
  });

  // -------------------------------------------------------------
  // Test 30: Event-Date Confidence: Settlement with missing paidAt
  // -------------------------------------------------------------
  await runTest('Event date: Paid settlement batch missing paidAt classified as fallbackCount with PARTIAL status', async () => {
    resetMockStore();
    mockStore.batches = [
      { batchId: 'BATCH-FALL', netPayablePaise: 45000, batchStatus: 'PAID', createdAt: new Date('2026-11-10T12:00:00Z') }, // missing paidAt
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const conf = result.summary.settlementBatches.eventDateConfidence;
    assert.strictEqual(conf.verifiedCount, 0);
    assert.strictEqual(conf.fallbackCount, 1);
    assert.strictEqual(conf.fallbackPaise, 45000);
    assert.strictEqual(conf.status, 'PARTIAL');
    assert.ok(result.summary.dataQualityWarnings.some((w) => w.code === 'EVENT_TIMESTAMP_FALLBACK' && w.category === 'settlementBatches'));
  });

  // -------------------------------------------------------------
  // Test 31: Event-Date Confidence: Records created in one period but financially processed in another
  // -------------------------------------------------------------
  await runTest('Event date: Records created in period 1 but processed in period 2 are strictly accounted in period 2', async () => {
    resetMockStore();
    mockStore.payments = [
      {
        transactionId: 'TXN-OCT-TO-NOV',
        amountPaise: 50000,
        amount: 50000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        createdAt: new Date('2026-10-30T10:00:00Z'), // Created October
        paidAt: new Date('2026-11-02T10:00:00Z'), // Paid November
      },
    ];

    // Query October
    const octRes = await FinancialOverviewService.getFinancialOverview({
      startDate: '2026-10-01T00:00:00Z',
      endDate: '2026-11-01T00:00:00Z',
    });
    assert.strictEqual(octRes.summary.prepaidPayments.totalCapturedGrossPaise, 0);

    // Query November
    const novRes = await FinancialOverviewService.getFinancialOverview({
      startDate: '2026-11-01T00:00:00Z',
      endDate: '2026-12-01T00:00:00Z',
    });
    assert.strictEqual(novRes.summary.prepaidPayments.totalCapturedGrossPaise, 50000);
    assert.strictEqual(novRes.summary.prepaidPayments.eventDateConfidence.verifiedCount, 1);
  });

  // -------------------------------------------------------------
  // Test 32: Event-Date Confidence: Correct PARTIAL status propagation
  // -------------------------------------------------------------
  await runTest('Event date: Overall netInflowCalculationStatus propagates to PARTIAL when fallback records contribute', async () => {
    resetMockStore();
    // Confirmed collection with missing confirmedAt (fallback to createdAt)
    mockStore.collections = [
      { collectionId: 'COL-PROP-FALL', amountPaise: 10000, collectionStatus: 'CONFIRMED', collectionMethod: 'CASH', createdAt: new Date() },
    ];
    // Payment verified
    mockStore.payments = [
      { transactionId: 'TXN-PROP-VER', amountPaise: 20000, amount: 20000, _monetaryMigrationVersion: 1, status: 'PAID', paidAt: new Date() },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;
    assert.strictEqual(inflow.eventDateConfidence.status, 'PARTIAL');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'PARTIAL');
    assert.strictEqual(inflow.eventDateConfidence.fallbackCount, 1);
    assert.strictEqual(inflow.eventDateConfidence.verifiedCount, 1);
  });

  // -------------------------------------------------------------
  // Test 33: Method-Invariance Regression Test
  // -------------------------------------------------------------
  await runTest('Method-invariance: Changing only refundMethod cannot change a refund resolved channel', async () => {
    resetMockStore();
    // Confirmed offline collection
    mockStore.collections = [
      {
        collectionId: 'COL-METH-INV',
        amountPaise: 12000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        orderId: 'ord-meth-1',
        confirmedAt: new Date(),
      },
    ];
    // Captured prepaid payment
    mockStore.payments = [
      {
        transactionId: 'TXN-METH-INV',
        amountPaise: 25000,
        amount: 25000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paymentMode: 'PREPAID',
        orderId: 'ord-meth-2',
        paidAt: new Date(),
      },
    ];
    // Refund referencing collectionId but with RAZORPAY method!
    // Refund referencing paymentId but with CASH method!
    mockStore.refunds = [
      {
        refundId: 'RFND-CROSS-1',
        amountPaise: 3000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY', // Gateway method, but collectionId source reference!
        collectionId: 'COL-METH-INV',
        orderId: 'ord-meth-1',
        processedAt: new Date(),
      },
      {
        refundId: 'RFND-CROSS-2',
        amountPaise: 4000,
        refundStatus: 'PROCESSED',
        refundMethod: 'CASH', // Cash method, but paymentId source reference!
        paymentId: 'TXN-METH-INV',
        orderId: 'ord-meth-2',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const sourceRes = result.summary.refunds.sourceResolution;
    const inflow = result.summary.inflowOverview;

    // Cross-method refunds resolve strictly according to source transaction identity:
    assert.strictEqual(sourceRes.resolvedOfflineCount, 1);
    assert.strictEqual(sourceRes.resolvedOfflinePaise, 3000);
    assert.strictEqual(sourceRes.resolvedPrepaidCount, 1);
    assert.strictEqual(sourceRes.resolvedPrepaidPaise, 4000);
    assert.strictEqual(sourceRes.unresolvedCount, 0);

    // Channel deductions match source reference regardless of refundMethod:
    assert.strictEqual(inflow.netOfflineCollectionsPaise, 12000 - 3000); // 9000
    assert.strictEqual(inflow.netPrepaidInflowPaise, 25000 - 4000); // 21000
  });

  // -------------------------------------------------------------
  // Test 34: Unresolved Refund Inflow Exclusion & Status
  // -------------------------------------------------------------
  await runTest('Unresolved refund is excluded from both channel deductions, surfaces unresolved metrics, sets REQUIRES_REVIEW, and never reports VERIFIED', async () => {
    resetMockStore();
    mockStore.collections = [
      { collectionId: 'COL-UNRES', amountPaise: 10000, collectionStatus: 'CONFIRMED', collectionMethod: 'CASH', confirmedAt: new Date() },
    ];
    mockStore.payments = [
      { transactionId: 'TXN-UNRES', amountPaise: 20000, amount: 20000, _monetaryMigrationVersion: 1, status: 'PAID', paidAt: new Date() },
    ];
    // Processed refund with an orderId that exists nowhere
    mockStore.refunds = [
      {
        refundId: 'RFND-ORPHAN-INFLOW',
        amountPaise: 3000,
        refundStatus: 'PROCESSED',
        refundMethod: 'MANUAL',
        orderId: 'ord-unlinked-nowhere',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    // Neither channel deduction is touched by unresolved refund
    assert.strictEqual(inflow.netOfflineCollectionsPaise, 10000);
    assert.strictEqual(inflow.netPrepaidInflowPaise, 20000);
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 30000);

    // Unresolved metrics properly exposed
    assert.strictEqual(inflow.unresolvedRefundsCount, 1);
    assert.strictEqual(inflow.unresolvedRefundsPaise, 3000);
    assert.strictEqual(inflow.netCollectedInflowPaise, 27000);

    // Net status is REQUIRES_REVIEW, NEVER VERIFIED
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW');
    assert.notStrictEqual(inflow.netInflowCalculationStatus, 'VERIFIED');
    assert.strictEqual(result.summary.dataQualityWarnings.some((w) => w.code === 'UNRESOLVED_REFUND_SOURCE'), true);
  });

  // -------------------------------------------------------------
  // Test 35: Invalid Timestamp Handling ('invalid-date')
  // -------------------------------------------------------------
  await runTest('Invalid timestamp string (e.g. invalid-date) is not treated as verified and surfaces MISSING_EVENT_TIMESTAMP', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COL-BAD-DATE',
        amountPaise: 5000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: 'invalid-date',
        createdAt: null,
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const collConf = result.summary.collections.eventDateConfidence;

    assert.strictEqual(collConf.verifiedCount, 0);
    assert.strictEqual(collConf.missingTimestampCount, 1);
    assert.strictEqual(collConf.status, 'PARTIAL');
    assert.strictEqual(result.summary.inflowOverview.netInflowCalculationStatus, 'PARTIAL');
    assert.strictEqual(result.summary.dataQualityWarnings.some((w) => w.code === 'MISSING_EVENT_TIMESTAMP'), true);
  });

  // -------------------------------------------------------------
  // Test 36: Missing Both Event and Creation Timestamps
  // -------------------------------------------------------------
  await runTest('Record missing both event timestamp and valid createdAt degrades eventDateConfidence and netInflowCalculationStatus to PARTIAL', async () => {
    resetMockStore();
    mockStore.payments = [
      {
        transactionId: 'TXN-NO-TIMESTAMPS',
        amountPaise: 8000,
        amount: 8000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: null,
        verifiedAt: null,
        createdAt: null,
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const payConf = result.summary.prepaidPayments.eventDateConfidence;
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(payConf.missingTimestampCount, 1);
    assert.strictEqual(payConf.status, 'PARTIAL');
    assert.strictEqual(inflow.eventDateConfidence.missingTimestampCount, 1);
    assert.strictEqual(inflow.eventDateConfidence.status, 'PARTIAL');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'PARTIAL');
    assert.strictEqual(result.summary.dataQualityWarnings.some((w) => w.code === 'MISSING_EVENT_TIMESTAMP'), true);
  });

  // -------------------------------------------------------------
  // Test 37: Status Precedence: Unresolved Refund + Fallback Timestamp -> REQUIRES_REVIEW
  // -------------------------------------------------------------
  await runTest('Status precedence: Unresolved refund (REQUIRES_REVIEW) takes precedence over fallback timestamp (PARTIAL)', async () => {
    resetMockStore();
    // Confirmed collection with fallback timestamp (triggers PARTIAL)
    mockStore.collections = [
      {
        collectionId: 'COL-FALLBACK',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: null,
        createdAt: new Date(),
      },
    ];
    // Unresolved refund (triggers REQUIRES_REVIEW)
    mockStore.refunds = [
      {
        refundId: 'RFND-UNRESOLVED-PREC',
        amountPaise: 2000,
        refundStatus: 'PROCESSED',
        refundMethod: 'MANUAL',
        orderId: 'ord-unknown',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.eventDateConfidence.fallbackCount, 1);
    assert.strictEqual(inflow.unresolvedRefundsCount, 1);
    // REQUIRES_REVIEW must win over PARTIAL
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW');
  });

  // -------------------------------------------------------------
  // Test 38: Status Precedence: Negative Net Balance + Unresolved Refund -> DEFICIT_DISCREPANCY
  // -------------------------------------------------------------
  await runTest('Status precedence: Deficit discrepancy (DEFICIT_DISCREPANCY) takes precedence over unresolved refund (REQUIRES_REVIEW)', async () => {
    resetMockStore();
    // Small payment
    mockStore.payments = [
      {
        transactionId: 'TXN-SMALL-PREC',
        amountPaise: 1000,
        amount: 1000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    // Large refund causing negative balance
    mockStore.refunds = [
      {
        refundId: 'RFND-LARGE-PREC',
        amountPaise: 5000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        paymentId: 'TXN-SMALL-PREC',
        processedAt: new Date(),
      },
      // Unresolved refund
      {
        refundId: 'RFND-UNRES-PREC-2',
        amountPaise: 2000,
        refundStatus: 'PROCESSED',
        refundMethod: 'MANUAL',
        orderId: 'ord-unknown-2',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.unresolvedRefundsCount, 1);
    assert.strictEqual(inflow.netPrepaidInflowPaise < 0, true);
    // DEFICIT_DISCREPANCY must win over REQUIRES_REVIEW
    assert.strictEqual(inflow.netInflowCalculationStatus, 'DEFICIT_DISCREPANCY');
  });

  // -------------------------------------------------------------
  // Test 39: Status Precedence: Missing Timestamp + Data Quality Warning -> PARTIAL
  // -------------------------------------------------------------
  await runTest('Status precedence: Missing timestamp (PARTIAL) takes precedence over data quality warning (PARTIAL_DATA_WARNING)', async () => {
    resetMockStore();
    // Large confirmed collection to keep net balance positive
    mockStore.collections = [
      {
        collectionId: 'COL-LARGE-POS',
        amountPaise: 50000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: null,
        createdAt: null, // Triggers MISSING_EVENT_TIMESTAMP -> PARTIAL
      },
    ];
    // Two prepaid payments: TXN-OVER-1 (2000) and TXN-OVER-2 (10000), total 12000
    mockStore.payments = [
      {
        transactionId: 'TXN-OVER-1',
        amountPaise: 2000,
        amount: 2000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
      {
        transactionId: 'TXN-OVER-2',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    // Over-refund of 3000 against TXN-OVER-1 (2000) triggers OVER_REFUND_DETECTED,
    // while netPrepaidInflowPaise remains positive (12000 - 3000 = 9000) to avoid DEFICIT_DISCREPANCY
    mockStore.refunds = [
      {
        refundId: 'RFND-OVER-WARN',
        amountPaise: 3000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        paymentId: 'TXN-OVER-1',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(result.summary.dataQualityWarnings.some((w) => w.code === 'OVER_REFUND_DETECTED'), true);
    assert.strictEqual(result.summary.dataQualityWarnings.some((w) => w.code === 'MISSING_EVENT_TIMESTAMP'), true);
    assert.strictEqual(inflow.netPrepaidInflowPaise > 0, true);
    // PARTIAL must win over PARTIAL_DATA_WARNING
    assert.strictEqual(inflow.netInflowCalculationStatus, 'PARTIAL');
  });

  // -------------------------------------------------------------
  // Test 40: Status Precedence: Clean Verified Records -> VERIFIED
  // -------------------------------------------------------------
  await runTest('Status precedence: Clean verified records report VERIFIED across eventDateConfidence and netInflowCalculationStatus', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COL-CLEAN',
        amountPaise: 15000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-CLEAN',
        amountPaise: 30000,
        amount: 30000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    mockStore.refunds = [
      {
        refundId: 'RFND-CLEAN',
        amountPaise: 5000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        paymentId: 'TXN-CLEAN',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(result.summary.dataQualityWarnings.length, 0);
    assert.strictEqual(inflow.eventDateConfidence.status, 'VERIFIED');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'VERIFIED');
  });

  // -------------------------------------------------------------
  // Test 41: Reconciliation Domain Event-Date Confidence
  // -------------------------------------------------------------
  await runTest('Reconciliation domain reports verifiedCount, fallbackCount, missingTimestampCount, and status in eventDateConfidence', async () => {
    resetMockStore();
    mockStore.reconciliations = [
      {
        reconciliationId: 'REC-VER',
        reconciliationStatus: 'MATCHED',
        runAt: new Date(),
      },
      {
        reconciliationId: 'REC-FALL',
        reconciliationStatus: 'MISMATCH',
        runAt: null,
        createdAt: new Date(),
      },
      {
        reconciliationId: 'REC-MISS',
        reconciliationStatus: 'REQUIRES_REVIEW',
        runAt: null,
        createdAt: null,
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const recConf = result.summary.reconciliation.eventDateConfidence;

    assert.ok(recConf, 'Reconciliation eventDateConfidence must be defined');
    assert.strictEqual(recConf.verifiedCount, 1);
    assert.strictEqual(recConf.fallbackCount, 1);
    assert.strictEqual(recConf.missingTimestampCount, 1);
    assert.strictEqual(recConf.status, 'PARTIAL');
    assert.strictEqual(result.summary.inflowOverview.eventDateConfidence.fallbackCount >= 1, true);
    assert.strictEqual(result.summary.inflowOverview.eventDateConfidence.missingTimestampCount >= 1, true);
  });

  // -------------------------------------------------------------
  // Test 42: Case A - Event timestamp "invalid-date", createdAt in period -> retrieved as fallback, not verified
  // (In-memory mock query filter test)
  // -------------------------------------------------------------
  await runTest('[Case A] Query filter retrieves invalid-date event timestamp with in-period createdAt as fallback (not verified)', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-CASE-A',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: 'invalid-date',
        createdAt: new Date('2026-11-01T12:00:00.000Z'),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview({
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2026-11-02T00:00:00.000Z',
    });

    const collConf = result.summary.collections.eventDateConfidence;
    assert.strictEqual(collConf.fallbackCount, 1, 'Case A must be classified as fallback');
    assert.strictEqual(collConf.verifiedCount, 0, 'Case A must NOT be verified');
    assert.strictEqual(collConf.missingTimestampCount, 0);
    assert.strictEqual(result.summary.collections.confirmedCount, 1);
    assert.strictEqual(result.summary.collections.totalConfirmedPaise, 10000);
    assert.strictEqual(
      result.summary.dataQualityWarnings.some((w) => w.code === 'EVENT_TIMESTAMP_FALLBACK'),
      true,
      'Must emit EVENT_TIMESTAMP_FALLBACK warning'
    );
  });

  // -------------------------------------------------------------
  // Test 43: Case B - Event timestamp "invalid-date", createdAt missing/invalid -> surfaced as missing timestamp with warning
  // (In-memory mock query filter test)
  // -------------------------------------------------------------
  await runTest('[Case B] Hardened query filter retrieves invalid-date event timestamp with missing/invalid createdAt and surfaces MISSING_EVENT_TIMESTAMP warning', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-CASE-B1',
        amountPaise: 15000,
        amount: 15000,
        _monetaryMigrationVersion: 1,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: 'invalid-date',
        createdAt: null,
      },
      {
        collectionId: 'COLL-CASE-B2',
        amountPaise: 25000,
        amount: 25000,
        _monetaryMigrationVersion: 1,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'UPI_DIRECT',
        confirmedAt: 'invalid-date',
        createdAt: 'invalid-date',
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview({
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2026-11-02T00:00:00.000Z',
    });

    const collConf = result.summary.collections.eventDateConfidence;
    assert.strictEqual(collConf.unplaceableTimestampCount, 2, 'Case B records must be surfaced in unplaceableTimestampCount');
    assert.strictEqual(collConf.unplaceableTimestampPaise, 40000, 'Unplaceable amounts must be isolated in unplaceableTimestampPaise');
    assert.strictEqual(collConf.missingTimestampCount, 0, 'Unplaceable records must NOT inflate period-specific missingTimestampCount');
    assert.strictEqual(collConf.missingTimestampPaise, 0, 'Unplaceable records must NOT inflate period-specific missingTimestampPaise');
    assert.strictEqual(collConf.fallbackCount, 0);
    assert.strictEqual(collConf.verifiedCount, 0);
    assert.strictEqual(collConf.status, 'PARTIAL', 'Unplaceable records must degrade status to PARTIAL');
    assert.strictEqual(result.summary.collections.confirmedCount, 0, 'Unplaceable missing-timestamp records must be excluded from bounded period count');
    assert.strictEqual(result.summary.collections.totalConfirmedPaise, 0);
    assert.strictEqual(
      result.summary.dataQualityWarnings.some((w) => w.code === 'MISSING_EVENT_TIMESTAMP'),
      true,
      'Must emit MISSING_EVENT_TIMESTAMP warning'
    );
    assert.strictEqual(result.summary.inflowOverview.netInflowCalculationStatus, 'PARTIAL', 'Unplaceable records must degrade net inflow status to PARTIAL');
  });

  // -------------------------------------------------------------
  // Test 44: Case C - Event timestamp missing/null, createdAt in period -> fallback classification
  // (In-memory mock query filter test)
  // -------------------------------------------------------------
  await runTest('[Case C] Query filter retrieves null event timestamp with in-period createdAt as fallback classification', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-CASE-C',
        amountPaise: 20000,
        amount: 20000,
        _monetaryMigrationVersion: 1,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: null,
        createdAt: new Date('2026-11-01T08:00:00.000Z'),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview({
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2026-11-02T00:00:00.000Z',
    });

    const collConf = result.summary.collections.eventDateConfidence;
    assert.strictEqual(collConf.fallbackCount, 1, 'Case C must be classified as fallback');
    assert.strictEqual(collConf.verifiedCount, 0);
    assert.strictEqual(collConf.missingTimestampCount, 0);
    assert.strictEqual(result.summary.collections.confirmedCount, 1);
    assert.strictEqual(result.summary.collections.totalConfirmedPaise, 20000);
    assert.strictEqual(
      result.summary.dataQualityWarnings.some((w) => w.code === 'EVENT_TIMESTAMP_FALLBACK'),
      true
    );
  });

  // -------------------------------------------------------------
  // Test 45: Case D - Event timestamp valid date in period -> verified classification
  // (In-memory mock query filter test)
  // -------------------------------------------------------------
  await runTest('[Case D] Query filter retrieves in-period event timestamp as verified classification', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-CASE-D',
        amountPaise: 30000,
        amount: 30000,
        _monetaryMigrationVersion: 1,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'UPI_DIRECT',
        confirmedAt: new Date('2026-11-01T15:30:00.000Z'),
        createdAt: new Date('2026-11-01T15:00:00.000Z'),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview({
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2026-11-02T00:00:00.000Z',
    });

    const collConf = result.summary.collections.eventDateConfidence;
    assert.strictEqual(collConf.verifiedCount, 1, 'Case D must be verified');
    assert.strictEqual(collConf.fallbackCount, 0);
    assert.strictEqual(collConf.missingTimestampCount, 0);
    assert.strictEqual(result.summary.collections.confirmedCount, 1);
    assert.strictEqual(result.summary.collections.totalConfirmedPaise, 30000);
    assert.strictEqual(result.summary.dataQualityWarnings.length, 0, 'Clean verified record must produce zero warnings');
  });

  // -------------------------------------------------------------
  // Test 46: Case E - Event timestamp valid date outside period, createdAt in period -> event timestamp authoritative; record excluded
  // (In-memory mock query filter test)
  // -------------------------------------------------------------
  await runTest('[Case E] Event timestamp valid date outside period takes precedence over in-period createdAt and record is excluded from period', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-CASE-E',
        amountPaise: 40000,
        amount: 40000,
        _monetaryMigrationVersion: 1,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date('2026-10-15T10:00:00.000Z'), // Outside period
        createdAt: new Date('2026-11-01T10:00:00.000Z'),   // In period
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview({
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2026-11-02T00:00:00.000Z',
    });

    const coll = result.summary.collections;
    assert.strictEqual(coll.confirmedCount, 0, 'Record outside event timestamp range must be excluded');
    assert.strictEqual(coll.totalConfirmedPaise, 0);
    assert.strictEqual(coll.eventDateConfidence.verifiedCount, 0);
    assert.strictEqual(coll.eventDateConfidence.fallbackCount, 0);
    assert.strictEqual(coll.eventDateConfidence.missingTimestampCount, 0);
    assert.strictEqual(result.summary.dataQualityWarnings.length, 0);
  });

  // -------------------------------------------------------------
  // Test 47: Case F - Event timestamp invalid non-null, createdAt outside period -> excluded from requested period
  // (In-memory mock query filter test)
  // -------------------------------------------------------------
  await runTest('[Case F] Query filter strictly excludes record when event timestamp is invalid non-null and createdAt is outside period', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-CASE-F',
        amountPaise: 50000,
        amount: 50000,
        _monetaryMigrationVersion: 1,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: 'invalid-date',
        createdAt: new Date('2026-10-15T10:00:00.000Z'), // Valid Date outside period
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview({
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2026-11-02T00:00:00.000Z',
    });

    const coll = result.summary.collections;
    assert.strictEqual(coll.confirmedCount, 0, 'Record with invalid event timestamp and out-of-period createdAt must be excluded');
    assert.strictEqual(coll.totalConfirmedPaise, 0);
    assert.strictEqual(coll.eventDateConfidence.fallbackCount, 0);
    assert.strictEqual(coll.eventDateConfidence.verifiedCount, 0);
    assert.strictEqual(coll.eventDateConfidence.missingTimestampCount, 0);
    assert.strictEqual(result.summary.dataQualityWarnings.length, 0);
  });

  // -------------------------------------------------------------
  // Test 48: Unplaceable timestamp isolation across multiple distinct date ranges
  // -------------------------------------------------------------
  await runTest('Unplaceable timestamp isolation: Same unplaceable record is not counted as period money in any range', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-UNPLACEABLE-MULTI',
        amountPaise: 50000,
        amount: 50000,
        _monetaryMigrationVersion: 1,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: 'invalid-date',
        createdAt: null,
      },
    ];

    const ranges = [
      { startDate: '2026-11-01T00:00:00.000Z', endDate: '2026-11-02T00:00:00.000Z' },
      { startDate: '2026-11-02T00:00:00.000Z', endDate: '2026-11-03T00:00:00.000Z' },
      { startDate: '2026-11-15T00:00:00.000Z', endDate: '2026-11-16T00:00:00.000Z' },
    ];

    for (const r of ranges) {
      const res = await FinancialOverviewService.getFinancialOverview(r);
      const coll = res.summary.collections;
      const inflow = res.summary.inflowOverview;

      assert.strictEqual(coll.confirmedCount, 0, 'Unplaceable record must NOT enter period confirmed count');
      assert.strictEqual(coll.totalConfirmedPaise, 0, 'Unplaceable record must NOT enter period money');
      assert.strictEqual(coll.eventDateConfidence.missingTimestampCount, 0, 'Must NOT inflate period missing count');
      assert.strictEqual(coll.eventDateConfidence.missingTimestampPaise, 0, 'Must NOT inflate period missing paise');
      assert.strictEqual(coll.eventDateConfidence.unplaceableTimestampCount, 1, 'Must be tracked in unplaceable count');
      assert.strictEqual(coll.eventDateConfidence.unplaceableTimestampPaise, 50000, 'Must be tracked in unplaceable paise');
      assert.strictEqual(inflow.eventDateConfidence.unplaceableTimestampCount, 1);
      assert.strictEqual(inflow.eventDateConfidence.unplaceableTimestampPaise, 50000);
      assert.strictEqual(coll.eventDateConfidence.status, 'PARTIAL');
      assert.strictEqual(inflow.netInflowCalculationStatus, 'PARTIAL');
    }
  });

  // -------------------------------------------------------------
  // Test 49: Mixed verified, fallback, and unplaceable records in a single period
  // -------------------------------------------------------------
  await runTest('Mixed verified, fallback, and unplaceable records: Period sums include only verified and fallback', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-VERIFIED',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date('2026-11-01T10:00:00.000Z'),
        createdAt: new Date('2026-11-01T09:00:00.000Z'),
      },
      {
        collectionId: 'COLL-FALLBACK',
        amountPaise: 15000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'UPI_DIRECT',
        confirmedAt: null,
        createdAt: new Date('2026-11-01T12:00:00.000Z'),
      },
      {
        collectionId: 'COLL-UNPLACEABLE',
        amountPaise: 20000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: 'invalid-date',
        createdAt: null,
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview({
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2026-11-02T00:00:00.000Z',
    });

    const coll = result.summary.collections;
    assert.strictEqual(coll.confirmedCount, 2, 'Only verified and fallback are counted in period count');
    assert.strictEqual(coll.totalConfirmedPaise, 25000, 'Period total: 10000 + 15000 = 25000 (20000 excluded)');
    assert.strictEqual(coll.eventDateConfidence.verifiedCount, 1);
    assert.strictEqual(coll.eventDateConfidence.verifiedPaise, 10000);
    assert.strictEqual(coll.eventDateConfidence.fallbackCount, 1);
    assert.strictEqual(coll.eventDateConfidence.fallbackPaise, 15000);
    assert.strictEqual(coll.eventDateConfidence.missingTimestampCount, 0);
    assert.strictEqual(coll.eventDateConfidence.missingTimestampPaise, 0);
    assert.strictEqual(coll.eventDateConfidence.unplaceableTimestampCount, 1);
    assert.strictEqual(coll.eventDateConfidence.unplaceableTimestampPaise, 20000);
    assert.strictEqual(coll.eventDateConfidence.status, 'PARTIAL');
    assert.strictEqual(result.summary.inflowOverview.netInflowCalculationStatus, 'PARTIAL');
  });

  // -------------------------------------------------------------
  // Test 50: Overall confidence cannot report VERIFIED while unplaceable records exist
  // -------------------------------------------------------------
  await runTest('Confidence status cannot report VERIFIED while material unplaceable records exist', async () => {
    resetMockStore();
    // 100% clean verified payment
    mockStore.payments = [
      {
        transactionId: 'TXN-CLEAN-ALL',
        amountPaise: 30000,
        amount: 30000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date('2026-11-01T10:00:00.000Z'),
      },
    ];
    // 1 unplaceable collection
    mockStore.collections = [
      {
        collectionId: 'COLL-UNPLACEABLE-ANOMALY',
        amountPaise: 5000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: 'invalid-date',
        createdAt: null,
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview({
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2026-11-02T00:00:00.000Z',
    });

    const inflow = result.summary.inflowOverview;
    assert.strictEqual(inflow.eventDateConfidence.verifiedCount, 1);
    assert.strictEqual(inflow.eventDateConfidence.unplaceableTimestampCount, 1);
    assert.strictEqual(inflow.eventDateConfidence.unplaceableTimestampPaise, 5000);
    assert.strictEqual(inflow.eventDateConfidence.status, 'PARTIAL', 'Must NOT report VERIFIED when unplaceable records exist');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'PARTIAL', 'Net inflow calculation status must be PARTIAL');
  });

  // -------------------------------------------------------------
  // Test 51: Clean, non-overlapping dataset reconciles both net metrics when all refunds attributed
  // -------------------------------------------------------------
  await runTest('Clean non-overlapping dataset reconciles netKnownAttributedInflowPaise === netCollectedInflowPaise', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-CLEAN-1',
        orderId: 'ORD-CLEAN-1',
        amountPaise: 20000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-CLEAN-2',
        orderId: 'ORD-CLEAN-2',
        amountPaise: 30000,
        amount: 30000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    mockStore.refunds = [
      {
        refundId: 'RFND-CLEAN-OFFLINE',
        collectionId: 'COLL-CLEAN-1',
        amountPaise: 5000,
        refundStatus: 'PROCESSED',
        refundMethod: 'CASH',
        processedAt: new Date(),
      },
      {
        refundId: 'RFND-CLEAN-PREPAID',
        paymentId: 'TXN-CLEAN-2',
        amountPaise: 6000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.grossCollectedInflowPaise, 50000);
    assert.strictEqual(inflow.netOfflineCollectionsPaise, 15000, '20000 - 5000 = 15000');
    assert.strictEqual(inflow.netPrepaidInflowPaise, 24000, '30000 - 6000 = 24000');
    assert.strictEqual(inflow.totalProcessedRefundsPaise, 11000, '5000 + 6000 = 11000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 39000, '15000 + 24000 = 39000');
    assert.strictEqual(inflow.netCollectedInflowPaise, 39000, '50000 - 11000 = 39000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, inflow.netCollectedInflowPaise, 'Both net metrics must reconcile 1:1');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'VERIFIED');
  });

  // -------------------------------------------------------------
  // Test 52: Channel isolation: Resolved offline refund affects only offline net, resolved prepaid refund affects only prepaid net
  // -------------------------------------------------------------
  await runTest('Channel isolation: Resolved offline and prepaid refunds deduct strictly from their own respective channels', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-ISO-1',
        orderId: 'ORD-ISO-1',
        amountPaise: 20000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-ISO-2',
        orderId: 'ORD-ISO-2',
        amountPaise: 30000,
        amount: 30000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    mockStore.refunds = [
      {
        refundId: 'RFND-ISO-OFFLINE',
        collectionId: 'COLL-ISO-1',
        amountPaise: 5000,
        refundStatus: 'PROCESSED',
        refundMethod: 'CASH',
        processedAt: new Date(),
      },
    ];

    // Case A: Only offline refund present
    const resA = await FinancialOverviewService.getFinancialOverview();
    assert.strictEqual(resA.summary.inflowOverview.netOfflineCollectionsPaise, 15000, 'Offline net deducted: 20000 - 5000 = 15000');
    assert.strictEqual(resA.summary.inflowOverview.netPrepaidInflowPaise, 30000, 'Prepaid net completely unaffected: 30000');

    // Case B: Add prepaid refund
    mockStore.refunds.push({
      refundId: 'RFND-ISO-PREPAID',
      paymentId: 'TXN-ISO-2',
      amountPaise: 6000,
      refundStatus: 'PROCESSED',
      refundMethod: 'RAZORPAY',
      processedAt: new Date(),
    });

    const resB = await FinancialOverviewService.getFinancialOverview();
    assert.strictEqual(resB.summary.inflowOverview.netOfflineCollectionsPaise, 15000, 'Offline net unchanged: 15000');
    assert.strictEqual(resB.summary.inflowOverview.netPrepaidInflowPaise, 24000, 'Prepaid net deducted: 30000 - 6000 = 24000');
  });

  // -------------------------------------------------------------
  // Test 53: Unresolved refund affects neither attributed channel but is included in broader net cash movement
  // -------------------------------------------------------------
  await runTest('Unresolved refund is excluded from attributed channel deductions but deducted in netCollectedInflowPaise', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-UNRES-1',
        amountPaise: 20000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-UNRES-2',
        amountPaise: 30000,
        amount: 30000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    mockStore.refunds = [
      {
        refundId: 'RFND-UNRES-3',
        amountPaise: 7000,
        refundStatus: 'PROCESSED',
        refundMethod: 'MANUAL',
        orderId: 'ORD-NONEXISTENT',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.netOfflineCollectionsPaise, 20000, 'Offline net preserved: 20000');
    assert.strictEqual(inflow.netPrepaidInflowPaise, 30000, 'Prepaid net preserved: 30000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 50000, 'Attributed net: 20000 + 30000 = 50000');
    assert.strictEqual(inflow.totalProcessedRefundsPaise, 7000);
    assert.strictEqual(inflow.netCollectedInflowPaise, 43000, 'Net collected: 50000 - 7000 = 43000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise - inflow.netCollectedInflowPaise, 7000, 'Difference equals unresolved refund amount');
    assert.strictEqual(inflow.unresolvedRefundsCount, 1);
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW');
  });

  // -------------------------------------------------------------
  // Test 54: Overlapping source records deduplication and non-inflation
  // -------------------------------------------------------------
  await runTest('Overlapping source records do not inflate grossCollectedInflowPaise or netKnownAttributedInflowPaise', async () => {
    resetMockStore();
    // Dual record for ORD-DUAL (recorded in both offline collection and prepaid payment)
    mockStore.collections = [
      {
        collectionId: 'COLL-DUAL',
        orderId: 'ORD-DUAL',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-DUAL',
        orderId: 'ORD-DUAL',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
      // Independent single record
      {
        transactionId: 'TXN-SINGLE',
        orderId: 'ORD-SINGLE',
        amountPaise: 20000,
        amount: 20000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.channelOverlapOrderCount, 1);
    assert.strictEqual(inflow.grossCollectedInflowPaise, 30000, 'Gross inflow deduplicated: 10000 + 10000 + 20000 - 10000 = 30000 (NOT 40000)');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 30000, 'Attributed net deduplicated: 30000 (NOT 40000)');
    assert.strictEqual(inflow.netCollectedInflowPaise, 30000);
    assert.strictEqual(result.summary.dataQualityWarnings.some((w) => w.code === 'CHANNEL_OVERLAP_DETECTED'), true);
  });

  // -------------------------------------------------------------
  // Test 55: Deficit preservation & precedence: Negative balance triggers DEFICIT_DISCREPANCY
  // -------------------------------------------------------------
  await runTest('Deficit preservation: Negative balance is never floored at 0 and triggers DEFICIT_DISCREPANCY', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-SMALL',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    // Large refund causing negative balance + unresolved refund
    mockStore.refunds = [
      {
        refundId: 'RFND-LARGE',
        amountPaise: 20000,
        refundStatus: 'PROCESSED',
        refundMethod: 'CASH',
        collectionId: 'COLL-SMALL',
        processedAt: new Date(),
      },
      {
        refundId: 'RFND-UNRES-EXTRA',
        amountPaise: 5000,
        refundStatus: 'PROCESSED',
        refundMethod: 'MANUAL',
        orderId: 'ORD-UNKNOWN-DEFICIT',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.netOfflineCollectionsPaise, -10000, 'Offline net preserved negative: 10000 - 20000 = -10000');
    assert.strictEqual(inflow.netCollectedInflowPaise, -15000, 'Net collected inflow preserved negative: 10000 - 25000 = -15000');
    assert.strictEqual(inflow.netCollectedInflowRupees, '-150.00');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'DEFICIT_DISCREPANCY', 'DEFICIT_DISCREPANCY must take top precedence');
    assert.strictEqual(result.summary.dataQualityWarnings.some((w) => w.code === 'NEGATIVE_NET_INFLOW_DISCREPANCY'), true);
  });

  // -------------------------------------------------------------
  // Test 56: Cross-Channel Overlap Case B — Same order, different amounts across channels
  // (Safe Math.min deduplication, CHANNEL_OVERLAP_AMOUNT_MISMATCH warning, REQUIRES_REVIEW status)
  // -------------------------------------------------------------
  await runTest('[Case B] Cross-channel overlap with different amounts deduplicates Math.min, surfaces warning, and sets REQUIRES_REVIEW', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-CASE-B',
        orderId: 'ORD-CASE-B',
        amountPaise: 15000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-CASE-B',
        orderId: 'ORD-CASE-B',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.channelOverlapOrderCount, 1);
    assert.strictEqual(inflow.channelOverlapAmountMismatchCount, 1);
    assert.strictEqual(inflow.conflictingOverlapPaise, 10000, 'Deduplicates safe common amount: Math.min(15000, 10000) = 10000');
    assert.strictEqual(inflow.unresolvedOverlapPaise, 5000, 'Discrepancy tracked: |15000 - 10000| = 5000');
    assert.strictEqual(inflow.grossCollectedInflowPaise, 15000, '15000 + 10000 - 10000 = 15000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 15000, '15000 + 10000 - 10000 = 15000');
    assert.strictEqual(inflow.netCollectedInflowPaise, 15000);
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW', 'Amount mismatch must degrade status to REQUIRES_REVIEW');

    const mismatchWarn = result.summary.dataQualityWarnings.find((w) => w.code === 'CHANNEL_OVERLAP_AMOUNT_MISMATCH');
    assert.ok(mismatchWarn, 'CHANNEL_OVERLAP_AMOUNT_MISMATCH warning must be present');
    assert.strictEqual(mismatchWarn.orderId, 'ORD-CASE-B');
    assert.strictEqual(mismatchWarn.offlineAmountPaise, 15000);
    assert.strictEqual(mismatchWarn.prepaidAmountPaise, 10000);
    assert.strictEqual(mismatchWarn.deduplicatedOverlapPaise, 10000);
    assert.strictEqual(mismatchWarn.discrepancyPaise, 5000);
  });

  // -------------------------------------------------------------
  // Test 57: Cross-Channel Overlap Case C — Same order with channel overlap, partial refund on offline channel
  // (Resolved offline refund deducts only from offline net, gross and attributed net deduplicated, invariant holds)
  // -------------------------------------------------------------
  await runTest('[Case C] Cross-channel overlap with partial refund on offline channel preserves channel isolation and invariant', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-CASE-C',
        orderId: 'ORD-CASE-C',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-CASE-C',
        orderId: 'ORD-CASE-C',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    // Partial refund on offline channel
    mockStore.refunds = [
      {
        refundId: 'RFND-CASE-C-OFF',
        collectionId: 'COLL-CASE-C',
        orderId: 'ORD-CASE-C',
        amountPaise: 3000,
        refundStatus: 'PROCESSED',
        refundMethod: 'CASH',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.channelOverlapOrderCount, 1);
    assert.strictEqual(inflow.conflictingOverlapPaise, 10000);
    assert.strictEqual(inflow.grossCollectedInflowPaise, 10000, '10000 + 10000 - 10000 = 10000');
    assert.strictEqual(inflow.netOfflineCollectionsPaise, 7000, 'Offline net: 10000 - 3000 = 7000');
    assert.strictEqual(inflow.netPrepaidInflowPaise, 10000, 'Prepaid net unaffected: 10000');
    assert.strictEqual(inflow.totalProcessedRefundsPaise, 3000);
    assert.strictEqual(inflow.netCollectedInflowPaise, 7000, 'Net collected: 10000 - 3000 = 7000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 7000, 'Attributed net: 7000 + 10000 - 10000 = 7000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise - inflow.netCollectedInflowPaise, 0, 'Invariant holds: diff === 0 === unresolvedRefundsPaise');
  });

  // -------------------------------------------------------------
  // Test 58: Cross-Channel Overlap Case D — Same order with channel overlap, partial refund on prepaid channel
  // (Resolved prepaid refund deducts only from prepaid net, gross and attributed net deduplicated, invariant holds)
  // -------------------------------------------------------------
  await runTest('[Case D] Cross-channel overlap with partial refund on prepaid channel preserves channel isolation and invariant', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-CASE-D',
        orderId: 'ORD-CASE-D',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-CASE-D',
        orderId: 'ORD-CASE-D',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    // Partial refund on prepaid channel
    mockStore.refunds = [
      {
        refundId: 'RFND-CASE-D-PAY',
        paymentId: 'TXN-CASE-D',
        orderId: 'ORD-CASE-D',
        amountPaise: 4000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.channelOverlapOrderCount, 1);
    assert.strictEqual(inflow.conflictingOverlapPaise, 10000);
    assert.strictEqual(inflow.grossCollectedInflowPaise, 10000, '10000 + 10000 - 10000 = 10000');
    assert.strictEqual(inflow.netOfflineCollectionsPaise, 10000, 'Offline net unaffected: 10000');
    assert.strictEqual(inflow.netPrepaidInflowPaise, 6000, 'Prepaid net: 10000 - 4000 = 6000');
    assert.strictEqual(inflow.totalProcessedRefundsPaise, 4000);
    assert.strictEqual(inflow.netCollectedInflowPaise, 6000, 'Net collected: 10000 - 4000 = 6000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 6000, 'Attributed net: 10000 + 6000 - 10000 = 6000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise - inflow.netCollectedInflowPaise, 0, 'Invariant holds: diff === 0 === unresolvedRefundsPaise');
  });

  // -------------------------------------------------------------
  // Test 59: Cross-Channel Overlap Case E — Multiple candidate records for a single order
  // (Multiple collections aggregate before overlap check, deduplicated exactly once per orderId)
  // -------------------------------------------------------------
  await runTest('[Case E] Multiple candidate records for a single order aggregate before overlap check and deduplicate once', async () => {
    resetMockStore();
    // 2 collection records for ORD-CASE-E (4000 + 6000 = 10000)
    mockStore.collections = [
      {
        collectionId: 'COLL-CASE-E-1',
        orderId: 'ORD-CASE-E',
        amountPaise: 4000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
      {
        collectionId: 'COLL-CASE-E-2',
        orderId: 'ORD-CASE-E',
        amountPaise: 6000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    // 1 payment record for ORD-CASE-E (10000)
    mockStore.payments = [
      {
        transactionId: 'TXN-CASE-E-1',
        orderId: 'ORD-CASE-E',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.channelOverlapOrderCount, 1, 'Exactly 1 order deduplicated (not multiple)');
    assert.strictEqual(inflow.channelOverlapAmountMismatchCount, 0, 'Aggregated amounts match exactly (10000 === 10000)');
    assert.strictEqual(inflow.conflictingOverlapPaise, 10000);
    assert.strictEqual(inflow.grossCollectedInflowPaise, 10000, '(4000 + 6000) + 10000 - 10000 = 10000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 10000);
    assert.strictEqual(inflow.netCollectedInflowPaise, 10000);
    assert.strictEqual(inflow.netKnownAttributedInflowPaise - inflow.netCollectedInflowPaise, 0);
  });

  // -------------------------------------------------------------
  // Test 60: Cross-Channel Overlap Case F — Missing or ambiguous source identity
  // (Records lacking orderId never trigger overlap, unlinked refund on dual-channel order is UNRESOLVED_SOURCE)
  // -------------------------------------------------------------
  await runTest('[Case F] Records without orderId never cause overlap; unlinked refund on dual-channel order is UNRESOLVED_SOURCE', async () => {
    resetMockStore();
    // Records without orderId
    mockStore.collections = [
      {
        collectionId: 'COLL-CASE-F-NO-ORDER',
        amountPaise: 8000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
      {
        collectionId: 'COLL-CASE-F-DUAL',
        orderId: 'ORD-CASE-F-DUAL',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-CASE-F-NO-ORDER',
        amountPaise: 12000,
        amount: 12000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
      {
        transactionId: 'TXN-CASE-F-DUAL',
        orderId: 'ORD-CASE-F-DUAL',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    // Unlinked refund on dual-channel order (has orderId, but no collectionId and no paymentId)
    mockStore.refunds = [
      {
        refundId: 'RFND-CASE-F-UNLINKED',
        orderId: 'ORD-CASE-F-DUAL',
        amountPaise: 2500,
        refundStatus: 'PROCESSED',
        refundMethod: 'MANUAL',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    // Overlap only matched for ORD-CASE-F-DUAL; null orderId records are NEVER matched as overlap
    assert.strictEqual(inflow.channelOverlapOrderCount, 1);
    assert.strictEqual(inflow.conflictingOverlapPaise, 10000);
    // Offline gross = 8000 + 10000 = 18000; Prepaid gross = 12000 + 10000 = 22000
    // Gross collected = 18000 + 22000 - 10000 = 30000
    assert.strictEqual(inflow.grossCollectedInflowPaise, 30000);
    // Unlinked refund cannot be attributed to either channel (AMBIGUOUS_ORDER_MULTIPLE_CHANNELS)
    assert.strictEqual(inflow.unresolvedRefundsCount, 1);
    assert.strictEqual(inflow.unresolvedRefundsPaise, 2500);
    // Attributed net: 18000 + 22000 - 10000 = 30000 (unresolved refund NOT deducted from channels)
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 30000);
    // Net collected: 30000 - 2500 = 27500
    assert.strictEqual(inflow.netCollectedInflowPaise, 27500);
    // Fundamental Invariant holds: N_attr - N_net === R_unres (30000 - 27500 = 2500)
    assert.strictEqual(inflow.netKnownAttributedInflowPaise - inflow.netCollectedInflowPaise, 2500);
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW');
  });

  // -------------------------------------------------------------
  // Test 61: [Policy Task 4.1] Collection ₹100 / payment ₹200 for the same order
  // (Safe common amount deduplication, discrepancy tracking, separate reconciledCustomerInflow metric)
  // -------------------------------------------------------------
  await runTest('[Policy 4.1] Collection ₹100 / Payment ₹200 deduplicates ₹100 safe common amount and flags ₹100 discrepancy', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-P41',
        orderId: 'ORD-P41',
        amountPaise: 10000, // ₹100.00
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-P41',
        orderId: 'ORD-P41',
        amountPaise: 20000, // ₹200.00
        amount: 20000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.channelOverlapOrderCount, 1);
    assert.strictEqual(inflow.channelOverlapAmountMismatchCount, 1);
    assert.strictEqual(inflow.conflictingOverlapPaise, 10000, 'Deduplicates Math.min(10000, 20000) = 10000 paise');
    assert.strictEqual(inflow.unresolvedOverlapPaise, 10000, 'Discrepancy |10000 - 20000| = 10000 paise');
    assert.strictEqual(inflow.grossCollectedInflowPaise, 20000, 'Mathematical aggregate: 10000 + 20000 - 10000 = 20000 paise');
    assert.strictEqual(inflow.reconciledCustomerInflowPaise, 10000, 'Confirmed & reconciled inflow: 20000 - 10000 = 10000 paise');
    assert.strictEqual(inflow.reconciledCustomerInflowRupees, '100.00');
    assert.strictEqual(inflow.reconciledNetInflowPaise, 10000);
    assert.strictEqual(inflow.reconciledNetInflowRupees, '100.00');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW');

    const warn = result.summary.dataQualityWarnings.find((w) => w.code === 'CHANNEL_OVERLAP_AMOUNT_MISMATCH');
    assert.ok(warn);
    assert.strictEqual(warn.offlineAmountPaise, 10000);
    assert.strictEqual(warn.prepaidAmountPaise, 20000);
    assert.strictEqual(warn.discrepancyPaise, 10000);
  });

  // -------------------------------------------------------------
  // Test 62: [Policy Task 4.2] Collection ₹200 / payment ₹100 for the same order
  // (Symmetric behavior: Collection > Payment behaves identically to Payment > Collection)
  // -------------------------------------------------------------
  await runTest('[Policy 4.2] Collection ₹200 / Payment ₹100 deduplicates ₹100 safe common amount symmetrically', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-P42',
        orderId: 'ORD-P42',
        amountPaise: 20000, // ₹200.00
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-P42',
        orderId: 'ORD-P42',
        amountPaise: 10000, // ₹100.00
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.channelOverlapOrderCount, 1);
    assert.strictEqual(inflow.channelOverlapAmountMismatchCount, 1);
    assert.strictEqual(inflow.conflictingOverlapPaise, 10000, 'Deduplicates Math.min(20000, 10000) = 10000 paise');
    assert.strictEqual(inflow.unresolvedOverlapPaise, 10000, 'Discrepancy |20000 - 10000| = 10000 paise');
    assert.strictEqual(inflow.grossCollectedInflowPaise, 20000, 'Mathematical aggregate: 20000 + 10000 - 10000 = 20000 paise');
    assert.strictEqual(inflow.reconciledCustomerInflowPaise, 10000, 'Confirmed & reconciled inflow: 20000 - 10000 = 10000 paise');
    assert.strictEqual(inflow.reconciledCustomerInflowRupees, '100.00');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW');
  });

  // -------------------------------------------------------------
  // Test 63: [Policy Task 4.3] Multiple collection records and multiple payment records for one order
  // (Multi-record aggregation before overlap matching, single deduplication)
  // -------------------------------------------------------------
  await runTest('[Policy 4.3] Multiple collections and payments for one order aggregate before overlap matching', async () => {
    resetMockStore();
    // Order ORD-P43: 2 collections (₹70 + ₹80 = ₹150)
    mockStore.collections = [
      {
        collectionId: 'COLL-P43-1',
        orderId: 'ORD-P43',
        amountPaise: 7000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
      {
        collectionId: 'COLL-P43-2',
        orderId: 'ORD-P43',
        amountPaise: 8000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    // Order ORD-P43: 2 payments (₹90 + ₹110 = ₹200)
    mockStore.payments = [
      {
        transactionId: 'TXN-P43-1',
        orderId: 'ORD-P43',
        amountPaise: 9000,
        amount: 9000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
      {
        transactionId: 'TXN-P43-2',
        orderId: 'ORD-P43',
        amountPaise: 11000,
        amount: 11000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.channelOverlapOrderCount, 1, 'Exactly 1 order matched for overlap');
    assert.strictEqual(inflow.channelOverlapAmountMismatchCount, 1);
    assert.strictEqual(inflow.conflictingOverlapPaise, 15000, 'Deduplicates Math.min(15000, 20000) = 15000 paise');
    assert.strictEqual(inflow.unresolvedOverlapPaise, 5000, '|15000 - 20000| = 5000 paise');
    assert.strictEqual(inflow.grossCollectedInflowPaise, 20000, '15000 + 20000 - 15000 = 20000 paise');
    assert.strictEqual(inflow.reconciledCustomerInflowPaise, 15000, 'Reconciled inflow: 20000 - 5000 = 15000 paise');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW');
  });

  // -------------------------------------------------------------
  // Test 64: [Policy Task 4.4] Partial refund explicitly linked to offline collection
  // (Offline refund deducts strictly from offline channel, overlap arithmetic preserves invariant)
  // -------------------------------------------------------------
  await runTest('[Policy 4.4] Partial refund linked to offline collection deducts strictly from offline channel', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-P44',
        orderId: 'ORD-P44',
        amountPaise: 15000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-P44',
        orderId: 'ORD-P44',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    // Partial refund explicitly on offline collection
    mockStore.refunds = [
      {
        refundId: 'RFND-P44-OFF',
        collectionId: 'COLL-P44',
        amountPaise: 4000,
        refundStatus: 'PROCESSED',
        refundMethod: 'CASH',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.netOfflineCollectionsPaise, 11000, '15000 - 4000 = 11000');
    assert.strictEqual(inflow.netPrepaidInflowPaise, 10000, 'Prepaid net unaffected: 10000');
    assert.strictEqual(inflow.totalProcessedRefundsPaise, 4000);
    assert.strictEqual(inflow.grossCollectedInflowPaise, 15000, '15000 + 10000 - 10000 = 15000');
    assert.strictEqual(inflow.netCollectedInflowPaise, 11000, '15000 - 4000 = 11000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 11000, '11000 + 10000 - 10000 = 11000');
    assert.strictEqual(inflow.reconciledNetInflowPaise, 6000, '11000 - 5000 = 6000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise - inflow.netCollectedInflowPaise, 0);
  });

  // -------------------------------------------------------------
  // Test 65: [Policy Task 4.5] Partial refund explicitly linked to prepaid payment
  // (Prepaid refund deducts strictly from prepaid channel, overlap arithmetic preserves invariant)
  // -------------------------------------------------------------
  await runTest('[Policy 4.5] Partial refund linked to prepaid payment deducts strictly from prepaid channel', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-P45',
        orderId: 'ORD-P45',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-P45',
        orderId: 'ORD-P45',
        amountPaise: 15000,
        amount: 15000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    // Partial refund explicitly on prepaid payment
    mockStore.refunds = [
      {
        refundId: 'RFND-P45-PAY',
        paymentId: 'TXN-P45',
        amountPaise: 6000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.netOfflineCollectionsPaise, 10000, 'Offline net unaffected: 10000');
    assert.strictEqual(inflow.netPrepaidInflowPaise, 9000, '15000 - 6000 = 9000');
    assert.strictEqual(inflow.totalProcessedRefundsPaise, 6000);
    assert.strictEqual(inflow.grossCollectedInflowPaise, 15000, '10000 + 15000 - 10000 = 15000');
    assert.strictEqual(inflow.netCollectedInflowPaise, 9000, '15000 - 6000 = 9000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 9000, '10000 + 9000 - 10000 = 9000');
    assert.strictEqual(inflow.reconciledNetInflowPaise, 4000, '9000 - 5000 = 4000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise - inflow.netCollectedInflowPaise, 0);
  });

  // -------------------------------------------------------------
  // Test 66: [Policy Task 4.6] Unresolved refund on an order with cross-channel overlap
  // (Ambiguous refund classified as UNRESOLVED_SOURCE, excluded from channels, invariant holds)
  // -------------------------------------------------------------
  await runTest('[Policy 4.6] Unresolved refund on overlapping order does not dilute channel net balances and satisfies invariant', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-P46',
        orderId: 'ORD-P46',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-P46',
        orderId: 'ORD-P46',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    // Unresolved refund: references orderId but no collectionId or paymentId
    mockStore.refunds = [
      {
        refundId: 'RFND-P46-UNRES',
        orderId: 'ORD-P46',
        amountPaise: 3000,
        refundStatus: 'PROCESSED',
        refundMethod: 'MANUAL',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.unresolvedRefundsCount, 1);
    assert.strictEqual(inflow.unresolvedRefundsPaise, 3000);
    assert.strictEqual(inflow.netOfflineCollectionsPaise, 10000, 'Offline net preserved: 10000');
    assert.strictEqual(inflow.netPrepaidInflowPaise, 10000, 'Prepaid net preserved: 10000');
    assert.strictEqual(inflow.grossCollectedInflowPaise, 10000);
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 10000);
    assert.strictEqual(inflow.netCollectedInflowPaise, 7000, '10000 - 3000 = 7000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise - inflow.netCollectedInflowPaise, 3000, 'Difference equals unresolved refund');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW');
  });

  // -------------------------------------------------------------
  // Test 67: [Policy Task 4.7] Missing orderId records that must not be matched
  // (Records lacking orderId never trigger cross-channel overlap deduplication)
  // -------------------------------------------------------------
  await runTest('[Policy 4.7] Records lacking orderId are never matched for cross-channel overlap', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-P47-NULL',
        orderId: null,
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
      {
        collectionId: 'COLL-P47-UNDEF',
        amountPaise: 12000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
      {
        collectionId: 'COLL-P47-VALID',
        orderId: 'ORD-P47',
        amountPaise: 5000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-P47-NULL',
        orderId: null,
        amountPaise: 15000,
        amount: 15000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
      {
        transactionId: 'TXN-P47-UNDEF',
        amountPaise: 18000,
        amount: 18000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
      {
        transactionId: 'TXN-P47-VALID',
        orderId: 'ORD-P47',
        amountPaise: 5000,
        amount: 5000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.channelOverlapOrderCount, 1, 'Only ORD-P47 is matched for overlap');
    assert.strictEqual(inflow.conflictingOverlapPaise, 5000);
    // Offline gross = 10000 + 12000 + 5000 = 27000; Prepaid gross = 15000 + 18000 + 5000 = 38000
    // Gross collected = 27000 + 38000 - 5000 = 60000
    assert.strictEqual(inflow.grossCollectedInflowPaise, 60000);
    assert.strictEqual(inflow.channelOverlapAmountMismatchCount, 0);
  });

  // -------------------------------------------------------------
  // Test 68: [Policy Task 4.8] Mismatched overlap must not be reported as clean VERIFIED financial inflow
  // (Even with 100% verified event timestamps, netInflowCalculationStatus cannot report VERIFIED)
  // -------------------------------------------------------------
  await runTest('[Policy 4.8] Mismatched overlap cannot report VERIFIED even with 100% verified timestamps', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-P48',
        orderId: 'ORD-P48',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(), // Valid verified timestamp
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-P48',
        orderId: 'ORD-P48',
        amountPaise: 15000,
        amount: 15000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(), // Valid verified timestamp
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    // Dates are 100% verified
    assert.strictEqual(inflow.eventDateConfidence.status, 'VERIFIED');
    assert.strictEqual(inflow.eventDateConfidence.verifiedCount, 2);
    assert.strictEqual(inflow.eventDateConfidence.fallbackCount, 0);

    // BUT financial inflow calculation status MUST NOT report VERIFIED
    assert.notStrictEqual(inflow.netInflowCalculationStatus, 'VERIFIED', 'Must never report VERIFIED when mismatch exists');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW', 'Must report REQUIRES_REVIEW');
  });

  // -------------------------------------------------------------
  // Test 69: [Policy Task 4.9] No double deduction of overlap
  // (Overlap is deducted exactly once in gross inflow and once in attributed net, never twice)
  // -------------------------------------------------------------
  await runTest('[Policy 4.9] Overlap amount is deducted exactly once and never double-deducted', async () => {
    resetMockStore();
    // Overlapping order ORD-P49
    mockStore.collections = [
      {
        collectionId: 'COLL-P49',
        orderId: 'ORD-P49',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
      // Independent non-overlapping collection
      {
        collectionId: 'COLL-INDEP',
        orderId: 'ORD-INDEP',
        amountPaise: 20000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-P49',
        orderId: 'ORD-P49',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    // Total offline = 30000; Total prepaid = 10000; Overlap = 10000
    // Gross = 30000 + 10000 - 10000 = 30000 (if double deducted, would be 20000)
    assert.strictEqual(inflow.grossCollectedInflowPaise, 30000, 'Deducted once in gross: 30000 (NOT 20000)');
    // Attributed net = 30000 + 10000 - 10000 = 30000
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 30000, 'Deducted once in attributed net: 30000 (NOT 20000)');
    assert.strictEqual(inflow.netCollectedInflowPaise, 30000);
  });

  // -------------------------------------------------------------
  // Test 70: [Policy Task 4.10] Negative net balances remain visible (Deficit Preservation)
  // (Negative net collected and attributed balances are never floored at 0 and trigger DEFICIT_DISCREPANCY)
  // -------------------------------------------------------------
  await runTest('[Policy 4.10] Negative net balances are preserved without flooring at 0 and report DEFICIT_DISCREPANCY', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-P50',
        orderId: 'ORD-P50',
        amountPaise: 5000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-P50',
        orderId: 'ORD-P50',
        amountPaise: 5000,
        amount: 5000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    // Large refund causing negative balance
    mockStore.refunds = [
      {
        refundId: 'RFND-P50-LARGE',
        collectionId: 'COLL-P50',
        amountPaise: 15000,
        refundStatus: 'PROCESSED',
        refundMethod: 'CASH',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.netOfflineCollectionsPaise, -10000, 'Offline net preserved negative: 5000 - 15000 = -10000');
    assert.strictEqual(inflow.netPrepaidInflowPaise, 5000);
    assert.strictEqual(inflow.grossCollectedInflowPaise, 5000, '5000 + 5000 - 5000 = 5000');
    assert.strictEqual(inflow.netCollectedInflowPaise, -10000, '5000 - 15000 = -10000 (NOT floored at 0)');
    assert.strictEqual(inflow.netCollectedInflowRupees, '-100.00');
    assert.strictEqual(inflow.reconciledNetInflowPaise, -10000);
    assert.strictEqual(inflow.reconciledNetInflowRupees, '-100.00');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'DEFICIT_DISCREPANCY', 'Top precedence must report DEFICIT_DISCREPANCY');
  });

  // -------------------------------------------------------------
  // Test 71: [Task 4.1] Collection ₹100 / payment ₹200 / ₹150 refund explicitly linked to payment
  // (Offline net unaffected, prepaid net reflects refund, broader net cash reflects cash drain)
  // -------------------------------------------------------------
  await runTest('[Task 4.1] Coll ₹100 / Pay ₹200 with ₹150 refund linked to payment deducts strictly from prepaid channel', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-T71',
        orderId: 'ORD-T71',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-T71',
        orderId: 'ORD-T71',
        amountPaise: 20000,
        amount: 20000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    mockStore.refunds = [
      {
        refundId: 'RFND-T71',
        paymentId: 'TXN-T71',
        amountPaise: 15000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.netOfflineCollectionsPaise, 10000, 'Offline channel unaffected: 10000');
    assert.strictEqual(inflow.netPrepaidInflowPaise, 5000, 'Prepaid channel deducted: 20000 - 15000 = 5000');
    assert.strictEqual(inflow.totalProcessedRefundsPaise, 15000);
    assert.strictEqual(inflow.grossCollectedInflowPaise, 20000, 'Mathematical aggregate: 10000 + 20000 - 10000 = 20000');
    assert.strictEqual(inflow.netCollectedInflowPaise, 5000, 'Broader net cash: 20000 - 15000 = 5000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 5000, 'Attributed net: 10000 + 5000 - 10000 = 5000');
    assert.strictEqual(inflow.estimatedDeduplicatedCustomerInflowPaise, 10000, 'Conservative customer inflow: 20000 - 10000 = 10000');
    assert.strictEqual(inflow.estimatedDeduplicatedNetInflowPaise, -5000, 'Estimated net: 5000 - 10000 = -5000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise - inflow.netCollectedInflowPaise, 0);
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW');
  });

  // -------------------------------------------------------------
  // Test 72: [Task 4.2] Collection ₹100 / payment ₹200 / ₹50 refund explicitly linked to collection
  // (Prepaid net unaffected, offline net reflects refund, broader net cash reflects cash drain)
  // -------------------------------------------------------------
  await runTest('[Task 4.2] Coll ₹100 / Pay ₹200 with ₹50 refund linked to collection deducts strictly from offline channel', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-T72',
        orderId: 'ORD-T72',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-T72',
        orderId: 'ORD-T72',
        amountPaise: 20000,
        amount: 20000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    mockStore.refunds = [
      {
        refundId: 'RFND-T72',
        collectionId: 'COLL-T72',
        amountPaise: 5000,
        refundStatus: 'PROCESSED',
        refundMethod: 'CASH',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.netOfflineCollectionsPaise, 5000, 'Offline channel deducted: 10000 - 5000 = 5000');
    assert.strictEqual(inflow.netPrepaidInflowPaise, 20000, 'Prepaid channel unaffected: 20000');
    assert.strictEqual(inflow.totalProcessedRefundsPaise, 5000);
    assert.strictEqual(inflow.grossCollectedInflowPaise, 20000);
    assert.strictEqual(inflow.netCollectedInflowPaise, 15000, '20000 - 5000 = 15000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 15000, '5000 + 20000 - 10000 = 15000');
    assert.strictEqual(inflow.estimatedDeduplicatedCustomerInflowPaise, 10000);
    assert.strictEqual(inflow.estimatedDeduplicatedNetInflowPaise, 5000, '15000 - 10000 = 5000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise - inflow.netCollectedInflowPaise, 0);
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW');
  });

  // -------------------------------------------------------------
  // Test 73: [Task 4.3] Collection ₹200 / payment ₹100 / ₹150 refund explicitly linked to collection
  // (Symmetric test: offline refund deducts strictly from offline net)
  // -------------------------------------------------------------
  await runTest('[Task 4.3] Coll ₹200 / Pay ₹100 with ₹150 refund linked to collection deducts strictly from offline channel', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-T73',
        orderId: 'ORD-T73',
        amountPaise: 20000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-T73',
        orderId: 'ORD-T73',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    mockStore.refunds = [
      {
        refundId: 'RFND-T73',
        collectionId: 'COLL-T73',
        amountPaise: 15000,
        refundStatus: 'PROCESSED',
        refundMethod: 'CASH',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.netOfflineCollectionsPaise, 5000, '20000 - 15000 = 5000');
    assert.strictEqual(inflow.netPrepaidInflowPaise, 10000, 'Prepaid unaffected: 10000');
    assert.strictEqual(inflow.grossCollectedInflowPaise, 20000);
    assert.strictEqual(inflow.netCollectedInflowPaise, 5000, '20000 - 15000 = 5000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 5000, '5000 + 10000 - 10000 = 5000');
    assert.strictEqual(inflow.estimatedDeduplicatedNetInflowPaise, -5000, '5000 - 10000 = -5000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise - inflow.netCollectedInflowPaise, 0);
  });

  // -------------------------------------------------------------
  // Test 74: [Task 4.4] Collection ₹200 / payment ₹100 / ₹50 refund explicitly linked to payment
  // (Symmetric test: prepaid refund deducts strictly from prepaid net)
  // -------------------------------------------------------------
  await runTest('[Task 4.4] Coll ₹200 / Pay ₹100 with ₹50 refund linked to payment deducts strictly from prepaid channel', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-T74',
        orderId: 'ORD-T74',
        amountPaise: 20000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-T74',
        orderId: 'ORD-T74',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    mockStore.refunds = [
      {
        refundId: 'RFND-T74',
        paymentId: 'TXN-T74',
        amountPaise: 5000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.netOfflineCollectionsPaise, 20000, 'Offline unaffected: 20000');
    assert.strictEqual(inflow.netPrepaidInflowPaise, 5000, '10000 - 5000 = 5000');
    assert.strictEqual(inflow.grossCollectedInflowPaise, 20000);
    assert.strictEqual(inflow.netCollectedInflowPaise, 15000, '20000 - 5000 = 15000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 15000, '20000 + 5000 - 10000 = 15000');
    assert.strictEqual(inflow.estimatedDeduplicatedNetInflowPaise, 5000, '15000 - 10000 = 5000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise - inflow.netCollectedInflowPaise, 0);
  });

  // -------------------------------------------------------------
  // Test 75: [Task 4.5] Unresolved refund on a mismatched order
  // (Excluded from channel net balances, deducted in broader net cash, satisfies invariant)
  // -------------------------------------------------------------
  await runTest('[Task 4.5] Unresolved refund on mismatched order does not allocate to channels and satisfies invariant', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-T75',
        orderId: 'ORD-T75',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-T75',
        orderId: 'ORD-T75',
        amountPaise: 20000,
        amount: 20000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    mockStore.refunds = [
      {
        refundId: 'RFND-T75-UNRES',
        orderId: 'ORD-T75',
        amountPaise: 4000,
        refundStatus: 'PROCESSED',
        refundMethod: 'MANUAL',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.unresolvedRefundsCount, 1);
    assert.strictEqual(inflow.unresolvedRefundsPaise, 4000);
    assert.strictEqual(inflow.netOfflineCollectionsPaise, 10000, 'Channel net preserved');
    assert.strictEqual(inflow.netPrepaidInflowPaise, 20000, 'Channel net preserved');
    assert.strictEqual(inflow.grossCollectedInflowPaise, 20000);
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 20000);
    assert.strictEqual(inflow.netCollectedInflowPaise, 16000, '20000 - 4000 = 16000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise - inflow.netCollectedInflowPaise, 4000, 'Difference equals unresolved refund');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW');
  });

  // -------------------------------------------------------------
  // Test 76: [Task 4.6] Multiple refunds against the same source
  // (Multiple refunds accumulate against payment and preserve channel isolation)
  // -------------------------------------------------------------
  await runTest('[Task 4.6] Multiple refunds against the same prepaid payment accumulate cleanly without error', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-T76',
        orderId: 'ORD-T76',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-T76',
        orderId: 'ORD-T76',
        amountPaise: 20000,
        amount: 20000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    mockStore.refunds = [
      {
        refundId: 'RFND-T76-1',
        paymentId: 'TXN-T76',
        amountPaise: 5000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        processedAt: new Date(),
      },
      {
        refundId: 'RFND-T76-2',
        paymentId: 'TXN-T76',
        amountPaise: 7000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.netPrepaidInflowPaise, 8000, '20000 - (5000 + 7000) = 8000');
    assert.strictEqual(inflow.netOfflineCollectionsPaise, 10000, 'Offline unaffected: 10000');
    assert.strictEqual(inflow.totalProcessedRefundsPaise, 12000);
    assert.strictEqual(inflow.netCollectedInflowPaise, 8000, '20000 - 12000 = 8000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise, 8000, '10000 + 8000 - 10000 = 8000');
    assert.strictEqual(inflow.netKnownAttributedInflowPaise - inflow.netCollectedInflowPaise, 0);
  });

  // -------------------------------------------------------------
  // Test 77: [Task 4.7] Refunds exceeding the source amount
  // (Triggers OVER_REFUND_DETECTED, channel net becomes negative, triggers DEFICIT_DISCREPANCY)
  // -------------------------------------------------------------
  await runTest('[Task 4.7] Refund exceeding source payment triggers OVER_REFUND_DETECTED and negative prepaid net', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-T77',
        orderId: 'ORD-T77',
        amountPaise: 20000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-T77',
        orderId: 'ORD-T77',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    // Over-refund of 15,000 against 10,000 prepaid payment
    mockStore.refunds = [
      {
        refundId: 'RFND-T77-OVER',
        paymentId: 'TXN-T77',
        amountPaise: 15000,
        refundStatus: 'PROCESSED',
        refundMethod: 'RAZORPAY',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.ok(result.summary.dataQualityWarnings.some((w) => w.code === 'OVER_REFUND_DETECTED'));
    assert.strictEqual(inflow.netPrepaidInflowPaise, -5000, 'Prepaid net preserved negative: 10000 - 15000 = -5000');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'DEFICIT_DISCREPANCY', 'Negative channel net forces DEFICIT_DISCREPANCY');
  });

  // -------------------------------------------------------------
  // Test 78: [Task 4.8] Refunds that cause a negative channel balance
  // (Offline net becomes negative and triggers DEFICIT_DISCREPANCY)
  // -------------------------------------------------------------
  await runTest('[Task 4.8] Refund causing negative offline collection balance preserves deficit without flooring at 0', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-T78',
        orderId: 'ORD-T78',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-T78',
        orderId: 'ORD-T78',
        amountPaise: 10000,
        amount: 10000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];
    // Over-refund of 15,000 against 10,000 offline collection
    mockStore.refunds = [
      {
        refundId: 'RFND-T78-OVER',
        collectionId: 'COLL-T78',
        amountPaise: 15000,
        refundStatus: 'PROCESSED',
        refundMethod: 'CASH',
        processedAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    assert.strictEqual(inflow.netOfflineCollectionsPaise, -5000, '10000 - 15000 = -5000');
    assert.strictEqual(inflow.netCollectedInflowPaise, -5000, '10000 - 15000 = -5000');
    assert.strictEqual(inflow.netCollectedInflowRupees, '-50.00');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'DEFICIT_DISCREPANCY');
  });

  // -------------------------------------------------------------
  // Test 79: [Task 2] Metric naming & evidential semantics verification
  // (estimatedDeduplicatedCustomerInflowPaise exposed, reconciledCustomerInflowPaise preserved as deprecated alias)
  // -------------------------------------------------------------
  await runTest('[Task 2] Estimated deduplicated metrics are exposed with deprecated aliases for backward compatibility', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-T79',
        orderId: 'ORD-T79',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(),
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-T79',
        orderId: 'ORD-T79',
        amountPaise: 20000,
        amount: 20000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(),
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    // Primary evidential metric names
    assert.strictEqual(inflow.estimatedDeduplicatedCustomerInflowPaise, 10000);
    assert.strictEqual(inflow.estimatedDeduplicatedCustomerInflowRupees, '100.00');
    assert.strictEqual(inflow.estimatedDeduplicatedNetInflowPaise, 10000);
    assert.strictEqual(inflow.estimatedDeduplicatedNetInflowRupees, '100.00');

    // Deprecated backward-compatible aliases
    assert.strictEqual(inflow.reconciledCustomerInflowPaise, 10000);
    assert.strictEqual(inflow.reconciledCustomerInflowRupees, '100.00');
    assert.strictEqual(inflow.reconciledNetInflowPaise, 10000);
    assert.strictEqual(inflow.reconciledNetInflowRupees, '100.00');

    // Deprecation metadata verification
    assert.ok(inflow._deprecation, '_deprecation metadata block must be exposed');
    assert.strictEqual(inflow._deprecation.reconciledCustomerInflowPaise.replacement, 'estimatedDeduplicatedCustomerInflowPaise');
    assert.strictEqual(inflow._deprecation.reconciledCustomerInflowPaise.status, 'DEPRECATED');
    assert.strictEqual(inflow._deprecation.reconciledCustomerInflowPaise.removalTarget, 'Milestone 8');
    assert.strictEqual(inflow._deprecation.reconciledNetInflowPaise.replacement, 'estimatedDeduplicatedNetInflowPaise');
    assert.strictEqual(inflow._deprecation.reconciledNetInflowPaise.status, 'DEPRECATED');
    assert.strictEqual(inflow._deprecation.reconciledNetInflowPaise.removalTarget, 'Milestone 8');

    // Accounting relationship: Gross = Estimated Deduplicated Inflow + Unresolved Overlap
    assert.strictEqual(inflow.grossCollectedInflowPaise, inflow.estimatedDeduplicatedCustomerInflowPaise + inflow.unresolvedOverlapPaise);
  });

  // -------------------------------------------------------------
  // Test 80: [Task 1 & 3] Order identity vs. Transaction identity evidential verification
  // (Matching orderId does NOT certify transaction duplicate; mismatch cannot report VERIFIED)
  // -------------------------------------------------------------
  await runTest('[Task 1 & 3] Order-level match does not prove transaction identity and preserves separate channel nets', async () => {
    resetMockStore();
    mockStore.collections = [
      {
        collectionId: 'COLL-T80',
        orderId: 'ORD-T80',
        amountPaise: 10000,
        collectionStatus: 'CONFIRMED',
        collectionMethod: 'CASH',
        confirmedAt: new Date(), // Valid verified timestamp
      },
    ];
    mockStore.payments = [
      {
        transactionId: 'TXN-T80',
        orderId: 'ORD-T80',
        amountPaise: 15000,
        amount: 15000,
        _monetaryMigrationVersion: 1,
        status: 'PAID',
        paidAt: new Date(), // Valid verified timestamp
      },
    ];

    const result = await FinancialOverviewService.getFinancialOverview();
    const inflow = result.summary.inflowOverview;

    // Actual separate channel grosses and nets are retained without cross-channel contamination
    assert.strictEqual(inflow.confirmedOfflineCollectionsPaise, 10000);
    assert.strictEqual(inflow.netOfflineCollectionsPaise, 10000);
    assert.strictEqual(inflow.capturedPrepaidPaymentsPaise, 15000);
    assert.strictEqual(inflow.netPrepaidInflowPaise, 15000);

    // Overlap metrics are clearly tracked as estimates / exposure
    assert.strictEqual(inflow.channelOverlapOrderCount, 1);
    assert.strictEqual(inflow.channelOverlapAmountMismatchCount, 1);
    assert.strictEqual(inflow.conflictingOverlapPaise, 10000);
    assert.strictEqual(inflow.unresolvedOverlapPaise, 5000);
    assert.strictEqual(inflow.estimatedDeduplicatedCustomerInflowPaise, 10000);

    // Evidential semantics: Status CANNOT report VERIFIED
    assert.notStrictEqual(inflow.netInflowCalculationStatus, 'VERIFIED');
    assert.strictEqual(inflow.netInflowCalculationStatus, 'REQUIRES_REVIEW');
  });

  console.log('\n================================================================');
  console.log(`  PHASE 7.2.1.2.3.3 AUDIT RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (100%)`);
  console.log('================================================================\n');
}

runPhase7_2_1_2AuditSuite().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
