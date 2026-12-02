const MinuteManPayment = require('../../models/minuteman/MinuteManPayment');
const MinuteManCollection = require('../../models/minuteman/MinuteManCollection');
const MinuteManRefund = require('../../models/minuteman/MinuteManRefund');
const MinuteManEarning = require('../../models/minuteman/MinuteManEarning');
const MinuteManSettlementBatch = require('../../models/minuteman/MinuteManSettlementBatch');
const MinuteManReconciliation = require('../../models/minuteman/MinuteManReconciliation');
const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');
const { PAYMENT_STATES } = require('./payments/paymentStateMachine');

/**
 * EatLays Minute Man - Canonical Financial Overview Aggregation Service
 * Milestone 7 Phase 7.2.1.1 Hardened Implementation
 * 
 * Strict Financial Invariants:
 * 1. Read-Only Guarantee: Zero writes, zero canary probes, zero session transactions.
 * 2. Integer Paise Exclusivity: All monetary calculations execute in safe integer paise.
 * 3. Rupee Formatting: Rupee representations derived uniformly as (paise / 100).toFixed(2).
 * 4. No Unsafe Unit Inference: Never guess units from numerical magnitude. amountPaise is always paise.
 *    Ambiguous legacy records without explicit unit or migration markers are excluded and warned about.
 * 5. Event-Date Semantics: Financial metrics filter on actual event timestamps (confirmedAt, paidAt,
 *    processedAt, eligibleAt, runAt) rather than record insertion time (createdAt).
 * 6. Refund Reconciliation: Refunds link to source transactions; channel-isolated; over-refunds detected;
 *    duplicate refund subtraction prohibited.
 * 7. Reconciled Population Breakdowns: Method breakdowns explicitly separate processed refunds
 *    from all requested refunds, eliminating arithmetic ambiguities.
 * 8. Action-Item Integrity: Mathematically explainable category counts, total records count, and
 *    unique underlying entity case deduplication.
 * 9. Ledger Independence: Customer collections and partner earnings remain isolated ledgers.
 */

// Formats integer paise into a consistent two-decimal rupee string
function formatPaiseToRupees(paise) {
  if (typeof paise !== 'number' || isNaN(paise)) return '0.00';
  const p = Number.isInteger(paise) ? paise : Math.round(paise);
  return (p / 100).toFixed(2);
}

// Validates whether a given timestamp value is a valid, parseable, finite date
function isValidTimestamp(val) {
  if (val === undefined || val === null || val === '') return false;
  if (val instanceof Date) return !isNaN(val.getTime());
  if (typeof val === 'number') return Number.isFinite(val) && !isNaN(val) && val > 0;
  if (typeof val !== 'string') return false;
  const d = new Date(val);
  const t = d.getTime();
  return !isNaN(t) && Number.isFinite(t);
}

// Validates that a numeric monetary value is safe, finite, non-negative, and integer
function validateMonetaryValue(val) {
  if (val === undefined || val === null) return { valid: false, reason: 'NULL_OR_UNDEFINED' };
  if (typeof val !== 'number') return { valid: false, reason: 'NOT_A_NUMBER' };
  if (!Number.isFinite(val)) return { valid: false, reason: 'NON_FINITE' };
  if (!Number.isInteger(val)) return { valid: false, reason: 'FRACTIONAL' };
  if (val < 0) return { valid: false, reason: 'NEGATIVE' };
  if (!Number.isSafeInteger(val)) return { valid: false, reason: 'UNSAFE_INTEGER' };
  return { valid: true, value: val };
}

/**
 * Resolves paise without magnitude guessing.
 * If invalid or ambiguous, excludes record and appends structured warning.
 */
function resolvePaise(doc, preferredField, fallbackField, modelName, warnings) {
  if (!doc) return null;

  // 1. Preferred field: amountPaise (ALWAYS interpreted as paise regardless of magnitude)
  if (doc[preferredField] !== undefined && doc[preferredField] !== null) {
    const check = validateMonetaryValue(doc[preferredField]);
    if (!check.valid) {
      warnings.push({
        code: 'INVALID_MONETARY_VALUE',
        category: modelName,
        field: preferredField,
        reason: check.reason,
        value: doc[preferredField],
      });
      return null;
    }
    return check.value;
  }

  // 2. Fallback field: amount
  if (fallbackField && doc[fallbackField] !== undefined && doc[fallbackField] !== null) {
    const check = validateMonetaryValue(doc[fallbackField]);
    if (!check.valid) {
      warnings.push({
        code: 'INVALID_MONETARY_VALUE',
        category: modelName,
        field: fallbackField,
        reason: check.reason,
        value: doc[fallbackField],
      });
      return null;
    }

    // Check for explicit unit provenance or migration version
    if (doc._monetaryMigrationVersion >= 1) {
      return check.value; // Verified migrated paise
    }

    if (doc.isLegacyRupees === true || doc.unit === 'RUPEES' || doc.currencyUnit === 'RUPEES') {
      warnings.push({
        code: 'LEGACY_RUPEE_CONVERTED',
        category: modelName,
        message: 'Converted explicit legacy rupee record to paise via Math.round(value * 100).',
      });
      return Math.round(check.value * 100);
    }

    // Lacks amountPaise and has no explicit migration or unit marker: AMBIGUOUS
    warnings.push({
      code: 'AMBIGUOUS_MONETARY_UNIT',
      category: modelName,
      message:
        'Record excluded from financial totals: lacks amountPaise and explicit unit/migration marker. Magnitude-based inference is prohibited.',
    });
    return null;
  }

  return null;
}

// Parses and validates ISO 8601 date inputs
function parseAndValidateDateFilter(startDate, endDate) {
  let start = null;
  let end = null;

  if (startDate) {
    const parsedStart = new Date(startDate);
    if (isNaN(parsedStart.getTime())) {
      const err = new Error(`Invalid startDate format: '${startDate}' is not a valid ISO 8601 date string`);
      err.statusCode = 400;
      throw err;
    }
    start = parsedStart;
  }

  if (endDate) {
    const parsedEnd = new Date(endDate);
    if (isNaN(parsedEnd.getTime())) {
      const err = new Error(`Invalid endDate format: '${endDate}' is not a valid ISO 8601 date string`);
      err.statusCode = 400;
      throw err;
    }
    end = parsedEnd;
  }

  if (start && end && start.getTime() > end.getTime()) {
    const err = new Error(`Invalid date range: startDate (${startDate}) cannot be later than endDate (${endDate})`);
    err.statusCode = 400;
    throw err;
  }

  return { start, end };
}

// Checks whether a financial event timestamp falls within [start, end)
function isEventInRange(eventTimestamp, range) {
  if (!range || (!range.start && !range.end)) return true;
  if (!isValidTimestamp(eventTimestamp)) return false;
  const t = new Date(eventTimestamp).getTime();
  if (range.start && t < range.start.getTime()) return false;
  if (range.end && t >= range.end.getTime()) return false;
  return true;
}

class FinancialOverviewService {
  /**
   * Consolidate financial metrics across the six financial domains.
   * Strictly read-only query execution.
   * 
   * @param {Object} options
   * @param {string} [options.startDate] - ISO 8601 date string
   * @param {string} [options.endDate] - ISO 8601 date string
   * @returns {Promise<Object>} Consolidated financial summary
   */
  static async getFinancialOverview({ startDate, endDate } = {}) {
    const { start, end } = parseAndValidateDateFilter(startDate, endDate);
    const dateRange = start || end ? { start, end } : null;

    const dataQualityWarnings = [];

    // Construct broad candidate query for MongoDB using OR across possible event timestamps
    // Include missing/null timestamp branches so unplaceable records are not silently dropped by Mongo
    const rawDateQuery = {};
    if (start) rawDateQuery.$gte = start;
    if (end) rawDateQuery.$lt = end;
    const hasDateQuery = Object.keys(rawDateQuery).length > 0;

    const collectionFilter = hasDateQuery
      ? {
          $or: [
            { confirmedAt: rawDateQuery },
            { submittedAt: rawDateQuery },
            { createdAt: rawDateQuery },
            { createdAt: null },
            { createdAt: { $not: { $type: 'date' } } },
          ],
        }
      : {};

    const paymentFilter = hasDateQuery
      ? {
          $or: [
            { paidAt: rawDateQuery },
            { verifiedAt: rawDateQuery },
            { createdAt: rawDateQuery },
            { createdAt: null },
            { createdAt: { $not: { $type: 'date' } } },
          ],
        }
      : {};

    const refundFilter = hasDateQuery
      ? {
          $or: [
            { processedAt: rawDateQuery },
            { approvedAt: rawDateQuery },
            { createdAt: rawDateQuery },
            { createdAt: null },
            { createdAt: { $not: { $type: 'date' } } },
          ],
        }
      : {};

    const earningFilter = hasDateQuery
      ? {
          $or: [
            { eligibleAt: rawDateQuery },
            { createdAt: rawDateQuery },
            { createdAt: null },
            { createdAt: { $not: { $type: 'date' } } },
          ],
        }
      : {};

    const batchFilter = hasDateQuery
      ? {
          $or: [
            { paidAt: rawDateQuery },
            { approvedAt: rawDateQuery },
            { createdAt: rawDateQuery },
            { createdAt: null },
            { createdAt: { $not: { $type: 'date' } } },
          ],
        }
      : {};

    const reconciliationFilter = hasDateQuery
      ? {
          $or: [
            { runAt: rawDateQuery },
            { createdAt: rawDateQuery },
            { createdAt: null },
            { createdAt: { $not: { $type: 'date' } } },
          ],
        }
      : {};

    // Parallel fetch across the six financial collections with lean projections
    const [
      collectionsDocs,
      paymentsDocs,
      refundsDocs,
      earningsDocs,
      settlementBatchesDocs,
      reconciliationDocs,
      overdueOrdersDocs,
    ] = await Promise.all([
      MinuteManCollection.find(collectionFilter)
        .select('amountPaise amount collectionStatus collectionMethod orderId confirmedAt submittedAt createdAt _monetaryMigrationVersion isLegacyRupees unit')
        .lean(),
      MinuteManPayment.find(paymentFilter)
        .select('amount amountPaise status amountRefundedPaise amountRefundReservedPaise paymentMode orderId paidAt verifiedAt createdAt _monetaryMigrationVersion isLegacyRupees unit')
        .lean(),
      MinuteManRefund.find(refundFilter)
        .select('amountPaise amount refundStatus refundMethod orderId paymentId collectionId processedAt approvedAt createdAt _monetaryMigrationVersion isLegacyRupees unit')
        .lean(),
      MinuteManEarning.find(earningFilter)
        .select('amount amountPaise earningStatus payoutStatus partnerId orderId eligibleAt createdAt _monetaryMigrationVersion isLegacyRupees unit')
        .lean(),
      MinuteManSettlementBatch.find(batchFilter)
        .select('batchId batchStatus netPayablePaise totalEligibleEarningsPaise adjustmentsPaise earningCount partnerId paidAt approvedAt createdAt periodStart periodEnd _monetaryMigrationVersion')
        .lean(),
      MinuteManReconciliation.find(reconciliationFilter)
        .select('reconciliationId reconciliationType reconciliationStatus internalAmountPaise gatewayAmountPaise differencePaise orderId runAt createdAt')
        .lean(),
      MinuteManOrder.find({
        paymentMode: 'PAY_AFTER_DELIVERY',
        paymentStatus: { $in: ['PENDING', 'OVERDUE'] },
        orderStatus: { $in: ['DELIVERED', 'COMPLETED'] },
        ...(hasDateQuery ? { createdAt: rawDateQuery } : {}),
      })
        .select('total orderNumber paymentMode paymentStatus orderStatus createdAt')
        .lean(),
    ]);

    // Track unique underlying action item cases
    const uniqueActionEntities = new Set();

    // -------------------------------------------------------------
    // A. CUSTOMER COLLECTIONS (MinuteManCollection)
    // -------------------------------------------------------------
    const collectionStatusEnums = [
      'PENDING',
      'SUBMITTED',
      'AWAITING_STUDENT_CONFIRMATION',
      'CONFIRMED',
      'DISPUTED',
      'REQUIRES_ADMIN_REVIEW',
      'REVERSED',
    ];

    const collectionsByStatus = {};
    for (const st of collectionStatusEnums) {
      collectionsByStatus[st] = { count: 0, amountPaise: 0, amountRupees: '0.00' };
    }

    const collectionsByMethod = {
      CASH: { count: 0, amountPaise: 0, amountRupees: '0.00' },
      UPI_DIRECT: { count: 0, amountPaise: 0, amountRupees: '0.00' },
    };

    // Application-Confirmed Collection Total:
    // Application-confirmed collections represent collection records confirmed through the application's
    // student-confirmation or authorized administrative process. They do not independently prove physical
    // cash receipt, deposit, or bank settlement.
    let totalConfirmedCollectionsPaise = 0;
    let confirmedCollectionsCount = 0;
    let totalDisputedCollectionsPaise = 0;
    let disputedCollectionsCount = 0;
    let totalAwaitingCollectionsPaise = 0;
    let awaitingCollectionsCount = 0;

    let collVerifiedCount = 0;
    let collVerifiedPaise = 0;
    let collFallbackCount = 0;
    let collFallbackPaise = 0;
    let collMissingTimestampCount = 0;
    let collMissingTimestampPaise = 0;
    let collUnplaceableCount = 0;
    let collUnplaceablePaise = 0;

    const confirmedCollectionStore = new Map(); // orderId -> { collectionId, orderId, amountPaise }
    const confirmedCollectionById = new Map(); // collectionId -> { collectionId, orderId, amountPaise }
    const orderCollectionTotals = new Map(); // orderId -> { amountPaise, count, collectionIds: [] }

    for (const c of collectionsDocs) {
      const st = c.collectionStatus || 'PENDING';

      // Event date determination: confirmed collections use confirmedAt; others use submittedAt || createdAt
      let eventTimestamp = null;
      let isVerifiedDate = false;
      let isFallbackDate = false;
      let isMissingDate = false;

      if (st === 'CONFIRMED') {
        if (isValidTimestamp(c.confirmedAt)) {
          eventTimestamp = c.confirmedAt;
          isVerifiedDate = true;
        } else if (isValidTimestamp(c.createdAt)) {
          dataQualityWarnings.push({
            code: 'EVENT_TIMESTAMP_FALLBACK',
            category: 'collections',
            message: 'Confirmed collection missing confirmedAt timestamp; fell back to createdAt (estimated/uncertain).',
            collectionId: c.collectionId || c._id,
          });
          eventTimestamp = c.createdAt;
          isFallbackDate = true;
        } else {
          dataQualityWarnings.push({
            code: 'MISSING_EVENT_TIMESTAMP',
            category: 'collections',
            message: 'Confirmed collection missing both confirmedAt and createdAt timestamps.',
            collectionId: c.collectionId || c._id,
          });
          isMissingDate = true;
        }
      } else {
        if (isValidTimestamp(c.submittedAt)) {
          eventTimestamp = c.submittedAt;
        } else if (isValidTimestamp(c.createdAt)) {
          eventTimestamp = c.createdAt;
        } else {
          dataQualityWarnings.push({
            code: 'MISSING_EVENT_TIMESTAMP',
            category: 'collections',
            message: 'Collection missing submittedAt and createdAt timestamps.',
            collectionId: c.collectionId || c._id,
          });
          isMissingDate = true;
        }
      }

      if (isMissingDate) {
        const amtPaise = resolvePaise(c, 'amountPaise', 'amount', 'collections', dataQualityWarnings);
        collUnplaceableCount++;
        if (amtPaise !== null) {
          collUnplaceablePaise += amtPaise;
        }
        if (dateRange) {
          continue; // Exclude unplaceable missing-timestamp records from bounded date filter
        } else {
          collMissingTimestampCount++;
          if (amtPaise !== null) {
            collMissingTimestampPaise += amtPaise;
          }
        }
      } else if (!isEventInRange(eventTimestamp, dateRange)) {
        continue; // Exclude from reporting period
      }

      const amtPaise = resolvePaise(c, 'amountPaise', 'amount', 'collections', dataQualityWarnings);
      if (amtPaise === null) {
        continue; // Excluded due to malformed or ambiguous monetary unit
      }

      if (!collectionsByStatus[st]) {
        collectionsByStatus[st] = { count: 0, amountPaise: 0, amountRupees: '0.00' };
      }
      collectionsByStatus[st].count++;
      collectionsByStatus[st].amountPaise += amtPaise;

      if (st === 'CONFIRMED') {
        if (isVerifiedDate) {
          collVerifiedCount++;
          collVerifiedPaise += amtPaise;
        } else if (isFallbackDate) {
          collFallbackCount++;
          collFallbackPaise += amtPaise;
        }

        totalConfirmedCollectionsPaise += amtPaise;
        confirmedCollectionsCount++;

        const method = c.collectionMethod === 'UPI_DIRECT' ? 'UPI_DIRECT' : 'CASH';
        collectionsByMethod[method].count++;
        collectionsByMethod[method].amountPaise += amtPaise;

        const collId = c.collectionId || (c._id ? c._id.toString() : null);
        const cOrderId = c.orderId ? c.orderId.toString() : null;
        const collEntry = {
          collectionId: collId,
          orderId: cOrderId,
          amountPaise: amtPaise,
        };
        if (collId) {
          confirmedCollectionById.set(collId, collEntry);
        }
        if (cOrderId) {
          confirmedCollectionStore.set(cOrderId, collEntry);
          if (!orderCollectionTotals.has(cOrderId)) {
            orderCollectionTotals.set(cOrderId, { amountPaise: 0, count: 0, collectionIds: [] });
          }
          const cTot = orderCollectionTotals.get(cOrderId);
          cTot.amountPaise += amtPaise;
          cTot.count++;
          if (collId) cTot.collectionIds.push(collId);
        }
      } else if (st === 'DISPUTED') {
        totalDisputedCollectionsPaise += amtPaise;
        disputedCollectionsCount++;
        const entityKey = c.orderId ? `order:${c.orderId}` : `coll:${c.collectionId || c._id}`;
        uniqueActionEntities.add(entityKey);
      } else if (st === 'AWAITING_STUDENT_CONFIRMATION') {
        totalAwaitingCollectionsPaise += amtPaise;
        awaitingCollectionsCount++;
        const entityKey = c.orderId ? `order:${c.orderId}` : `coll:${c.collectionId || c._id}`;
        uniqueActionEntities.add(entityKey);
      }
    }

    for (const st of Object.keys(collectionsByStatus)) {
      collectionsByStatus[st].amountRupees = formatPaiseToRupees(collectionsByStatus[st].amountPaise);
    }
    collectionsByMethod.CASH.amountRupees = formatPaiseToRupees(collectionsByMethod.CASH.amountPaise);
    collectionsByMethod.UPI_DIRECT.amountRupees = formatPaiseToRupees(collectionsByMethod.UPI_DIRECT.amountPaise);

    // -------------------------------------------------------------
    // B. PREPAID PAYMENTS (MinuteManPayment)
    // -------------------------------------------------------------
    const paymentStatusEnums = Object.values(PAYMENT_STATES);
    const paymentsByStatus = {};
    for (const st of paymentStatusEnums) {
      paymentsByStatus[st] = { count: 0, amountPaise: 0, amountRupees: '0.00' };
    }

    const capturedStates = new Set(['CAPTURED', 'PAID', 'VERIFIED', 'PARTIALLY_REFUNDED', 'REFUNDED']);

    // Gateway-Captured Payment Total:
    // Gateway-captured payments represent payment records with a captured status supported by the application's
    // payment verification process. They do not independently prove final bank settlement or merchant payout.
    let totalCapturedGrossPaise = 0;
    let totalCapturedCount = 0;
    let totalPrepaidRefundedPaise = 0;
    let totalPrepaidRefundReservedPaise = 0;

    let payVerifiedCount = 0;
    let payVerifiedPaise = 0;
    let payFallbackCount = 0;
    let payFallbackPaise = 0;
    let payMissingTimestampCount = 0;
    let payMissingTimestampPaise = 0;
    let payUnplaceableCount = 0;
    let payUnplaceablePaise = 0;

    const capturedPaymentStore = new Map(); // orderId -> { paymentId, orderId, amountPaise }
    const capturedPaymentById = new Map(); // paymentId / transactionId -> { paymentId, orderId, amountPaise }
    const orderPaymentTotals = new Map(); // orderId -> { amountPaise, count, paymentIds: [] }

    for (const p of paymentsDocs) {
      const st = p.status || 'INITIATED';

      // Event date determination: captured/paid payments use paidAt || verifiedAt; others use createdAt
      let eventTimestamp = null;
      let isVerifiedDate = false;
      let isFallbackDate = false;
      let isMissingDate = false;

      if (capturedStates.has(st)) {
        if (isValidTimestamp(p.paidAt)) {
          eventTimestamp = p.paidAt;
          isVerifiedDate = true;
        } else if (isValidTimestamp(p.verifiedAt)) {
          eventTimestamp = p.verifiedAt;
          isVerifiedDate = true;
        } else if (isValidTimestamp(p.createdAt)) {
          dataQualityWarnings.push({
            code: 'EVENT_TIMESTAMP_FALLBACK',
            category: 'prepaidPayments',
            message: 'Captured payment missing paidAt/verifiedAt timestamp; fell back to createdAt (estimated/uncertain).',
            paymentId: p.transactionId || p._id,
          });
          eventTimestamp = p.createdAt;
          isFallbackDate = true;
        } else {
          dataQualityWarnings.push({
            code: 'MISSING_EVENT_TIMESTAMP',
            category: 'prepaidPayments',
            message: 'Captured payment missing paidAt, verifiedAt, and createdAt timestamps.',
            paymentId: p.transactionId || p._id,
          });
          isMissingDate = true;
        }
      } else {
        if (isValidTimestamp(p.createdAt)) {
          eventTimestamp = p.createdAt;
        } else {
          isMissingDate = true;
        }
      }

      if (isMissingDate) {
        const amtPaise = resolvePaise(p, 'amountPaise', 'amount', 'prepaidPayments', dataQualityWarnings);
        payUnplaceableCount++;
        if (amtPaise !== null) {
          payUnplaceablePaise += amtPaise;
        }
        if (dateRange) {
          continue; // Exclude unplaceable missing-timestamp records from bounded date filter
        } else {
          payMissingTimestampCount++;
          if (amtPaise !== null) {
            payMissingTimestampPaise += amtPaise;
          }
        }
      } else if (!isEventInRange(eventTimestamp, dateRange)) {
        continue;
      }

      const amtPaise = resolvePaise(p, 'amountPaise', 'amount', 'prepaidPayments', dataQualityWarnings);
      if (amtPaise === null) {
        continue;
      }

      if (!paymentsByStatus[st]) {
        paymentsByStatus[st] = { count: 0, amountPaise: 0, amountRupees: '0.00' };
      }
      paymentsByStatus[st].count++;
      paymentsByStatus[st].amountPaise += amtPaise;

      const refPaise = resolvePaise(p, 'amountRefundedPaise', null, 'prepaidPayments', dataQualityWarnings) || 0;
      const resPaise = resolvePaise(p, 'amountRefundReservedPaise', null, 'prepaidPayments', dataQualityWarnings) || 0;
      totalPrepaidRefundedPaise += refPaise;
      totalPrepaidRefundReservedPaise += resPaise;

      if (capturedStates.has(st)) {
        if (isVerifiedDate) {
          payVerifiedCount++;
          payVerifiedPaise += amtPaise;
        } else if (isFallbackDate) {
          payFallbackCount++;
          payFallbackPaise += amtPaise;
        }

        totalCapturedGrossPaise += amtPaise;
        totalCapturedCount++;
        const payId = p.transactionId || (p._id ? p._id.toString() : null);
        const pOrderId = p.orderId ? p.orderId.toString() : null;
        const payEntry = {
          paymentId: payId,
          orderId: pOrderId,
          amountPaise: amtPaise,
        };
        if (payId) {
          capturedPaymentById.set(payId, payEntry);
        }
        if (p._id) {
          capturedPaymentById.set(p._id.toString(), payEntry);
        }
        if (pOrderId) {
          capturedPaymentStore.set(pOrderId, payEntry);
          if (!orderPaymentTotals.has(pOrderId)) {
            orderPaymentTotals.set(pOrderId, { amountPaise: 0, count: 0, paymentIds: [] });
          }
          const pTot = orderPaymentTotals.get(pOrderId);
          pTot.amountPaise += amtPaise;
          pTot.count++;
          if (payId) pTot.paymentIds.push(payId);
        }
      }
    }

    for (const st of Object.keys(paymentsByStatus)) {
      paymentsByStatus[st].amountRupees = formatPaiseToRupees(paymentsByStatus[st].amountPaise);
    }

    // Overdue post-delivery orders
    let totalOverduePaise = 0;
    for (const o of overdueOrdersDocs) {
      const orderPaise = resolvePaise(o, 'totalPaise', 'total', 'overdueOrders', dataQualityWarnings);
      if (orderPaise !== null) {
        totalOverduePaise += orderPaise;
      }
    }

    // -------------------------------------------------------------
    // C. REFUNDS (MinuteManRefund) & CHANNEL-SPECIFIC RECONCILIATION
    // -------------------------------------------------------------
    const refundStatusEnums = [
      'REQUESTED',
      'PENDING_APPROVAL',
      'APPROVED',
      'PROCESSING',
      'PROCESSED',
      'FAILED',
      'REJECTED',
      'CANCELLED',
    ];

    const refundsByStatus = {};
    for (const st of refundStatusEnums) {
      refundsByStatus[st] = { count: 0, amountPaise: 0, amountRupees: '0.00' };
    }

    // Population A: Processed refunds by method (sums to totalProcessedPaise & processedCount)
    const processedByMethod = {
      RAZORPAY: { count: 0, amountPaise: 0, amountRupees: '0.00' },
      CASH: { count: 0, amountPaise: 0, amountRupees: '0.00' },
      UPI_DIRECT: { count: 0, amountPaise: 0, amountRupees: '0.00' },
      MANUAL: { count: 0, amountPaise: 0, amountRupees: '0.00' },
    };

    // Population B: All requests by method (sums across all refund statuses)
    const allRequestsByMethod = {
      RAZORPAY: { count: 0, amountPaise: 0, amountRupees: '0.00' },
      CASH: { count: 0, amountPaise: 0, amountRupees: '0.00' },
      UPI_DIRECT: { count: 0, amountPaise: 0, amountRupees: '0.00' },
      MANUAL: { count: 0, amountPaise: 0, amountRupees: '0.00' },
    };

    let totalProcessedRefundsPaise = 0;
    let processedRefundsCount = 0;
    let totalPendingApprovalRefundsPaise = 0;
    let pendingApprovalRefundsCount = 0;
    let totalApprovedPendingDisbursementPaise = 0;
    let approvedPendingDisbursementCount = 0;
    let totalProcessingRefundsPaise = 0;
    let processingRefundsCount = 0;
    let totalReservedRefundsPaise = 0;

    let refundVerifiedCount = 0;
    let refundVerifiedPaise = 0;
    let refundFallbackCount = 0;
    let refundFallbackPaise = 0;
    let refundMissingTimestampCount = 0;
    let refundMissingTimestampPaise = 0;
    let refundUnplaceableCount = 0;
    let refundUnplaceablePaise = 0;

    let processedOfflineRefundsPaise = 0;
    let resolvedOfflineRefundsCount = 0;
    let processedPrepaidRefundsPaise = 0;
    let resolvedPrepaidRefundsCount = 0;
    let unresolvedRefundsPaise = 0;
    let unresolvedRefundsCount = 0;

    const processedRefundIdSet = new Set();
    const sourceTransactionRefundTotals = new Map(); // sourceId -> accumulatedRefundPaise

    for (const r of refundsDocs) {
      const st = r.refundStatus || 'REQUESTED';

      // Event date determination: processed refunds use processedAt; others use approvedAt || createdAt
      let eventTimestamp = null;
      let isVerifiedDate = false;
      let isFallbackDate = false;
      let isMissingDate = false;

      if (st === 'PROCESSED') {
        if (isValidTimestamp(r.processedAt)) {
          eventTimestamp = r.processedAt;
          isVerifiedDate = true;
        } else if (isValidTimestamp(r.createdAt)) {
          dataQualityWarnings.push({
            code: 'EVENT_TIMESTAMP_FALLBACK',
            category: 'refunds',
            message: 'Processed refund missing processedAt timestamp; fell back to createdAt (estimated/uncertain).',
            refundId: r.refundId || r._id,
          });
          eventTimestamp = r.createdAt;
          isFallbackDate = true;
        } else {
          dataQualityWarnings.push({
            code: 'MISSING_EVENT_TIMESTAMP',
            category: 'refunds',
            message: 'Processed refund missing processedAt and createdAt timestamps.',
            refundId: r.refundId || r._id,
          });
          isMissingDate = true;
        }
      } else if (st === 'APPROVED') {
        if (isValidTimestamp(r.approvedAt)) {
          eventTimestamp = r.approvedAt;
        } else if (isValidTimestamp(r.createdAt)) {
          eventTimestamp = r.createdAt;
        } else {
          isMissingDate = true;
        }
      } else {
        if (isValidTimestamp(r.createdAt)) {
          eventTimestamp = r.createdAt;
        } else {
          isMissingDate = true;
        }
      }

      if (isMissingDate) {
        const amtPaise = resolvePaise(r, 'amountPaise', 'amount', 'refunds', dataQualityWarnings);
        refundUnplaceableCount++;
        if (amtPaise !== null) {
          refundUnplaceablePaise += amtPaise;
        }
        if (dateRange) {
          continue; // Exclude unplaceable missing-timestamp records from bounded date filter
        } else {
          refundMissingTimestampCount++;
          if (amtPaise !== null) {
            refundMissingTimestampPaise += amtPaise;
          }
        }
      } else if (!isEventInRange(eventTimestamp, dateRange)) {
        continue;
      }

      const amtPaise = resolvePaise(r, 'amountPaise', 'amount', 'refunds', dataQualityWarnings);
      if (amtPaise === null) {
        continue;
      }

      if (!refundsByStatus[st]) {
        refundsByStatus[st] = { count: 0, amountPaise: 0, amountRupees: '0.00' };
      }
      refundsByStatus[st].count++;
      refundsByStatus[st].amountPaise += amtPaise;

      const m = allRequestsByMethod[r.refundMethod] ? r.refundMethod : 'MANUAL';
      allRequestsByMethod[m].count++;
      allRequestsByMethod[m].amountPaise += amtPaise;

      if (st === 'PROCESSED') {
        // Duplicate refund protection
        const refId = r.refundId || (r._id ? r._id.toString() : null);
        if (refId && processedRefundIdSet.has(refId)) {
          dataQualityWarnings.push({
            code: 'DUPLICATE_REFUND_DETECTED',
            category: 'refunds',
            message: `Duplicate processed refund instance skipped for refundId: ${refId}.`,
          });
          continue;
        }
        if (refId) processedRefundIdSet.add(refId);

        if (isVerifiedDate) {
          refundVerifiedCount++;
          refundVerifiedPaise += amtPaise;
        } else if (isFallbackDate) {
          refundFallbackCount++;
          refundFallbackPaise += amtPaise;
        }

        totalProcessedRefundsPaise += amtPaise;
        processedRefundsCount++;
        processedByMethod[m].count++;
        processedByMethod[m].amountPaise += amtPaise;

        // Channel-specific refund attribution & validation
        let refundSourceClassification = 'UNRESOLVED_SOURCE';
        let sourceRecord = null;
        let sourceId = null;
        let unresolvedReason = null;

        const rCollId = r.collectionId ? r.collectionId.toString() : null;
        const rPayId = r.paymentId ? r.paymentId.toString() : null;
        const rOrderId = r.orderId ? r.orderId.toString() : null;

        // 1. Direct collection ID link
        if (rCollId) {
          if (confirmedCollectionById.has(rCollId)) {
            refundSourceClassification = 'RESOLVED_OFFLINE';
            sourceRecord = confirmedCollectionById.get(rCollId);
            sourceId = rCollId;
          } else {
            refundSourceClassification = 'UNRESOLVED_SOURCE';
            unresolvedReason = 'COLLECTION_NOT_FOUND_OR_DELETED';
          }
        }
        // 2. Direct payment ID link
        else if (rPayId) {
          if (capturedPaymentById.has(rPayId)) {
            refundSourceClassification = 'RESOLVED_PREPAID';
            sourceRecord = capturedPaymentById.get(rPayId);
            sourceId = rPayId;
          } else {
            refundSourceClassification = 'UNRESOLVED_SOURCE';
            unresolvedReason = 'PAYMENT_NOT_FOUND_OR_DELETED';
          }
        }
        // 3. Fallback to orderId ONLY if it resolves to EXACTLY ONE valid originating financial transaction
        else if (rOrderId) {
          const hasColl = confirmedCollectionStore.has(rOrderId);
          const hasPay = capturedPaymentStore.has(rOrderId);

          if (hasColl && hasPay) {
            refundSourceClassification = 'UNRESOLVED_SOURCE';
            unresolvedReason = 'AMBIGUOUS_ORDER_MULTIPLE_CHANNELS';
          } else if (hasColl) {
            refundSourceClassification = 'RESOLVED_OFFLINE';
            sourceRecord = confirmedCollectionStore.get(rOrderId);
            sourceId = sourceRecord.collectionId || rOrderId;
          } else if (hasPay) {
            refundSourceClassification = 'RESOLVED_PREPAID';
            sourceRecord = capturedPaymentStore.get(rOrderId);
            sourceId = sourceRecord.paymentId || rOrderId;
          } else {
            refundSourceClassification = 'UNRESOLVED_SOURCE';
            unresolvedReason = 'NO_ORIGINATING_TRANSACTION_FOR_ORDER';
          }
        } else {
          refundSourceClassification = 'UNRESOLVED_SOURCE';
          unresolvedReason = 'NO_IDENTIFIERS_PROVIDED';
        }

        if (refundSourceClassification === 'RESOLVED_OFFLINE') {
          processedOfflineRefundsPaise += amtPaise;
          resolvedOfflineRefundsCount++;
        } else if (refundSourceClassification === 'RESOLVED_PREPAID') {
          processedPrepaidRefundsPaise += amtPaise;
          resolvedPrepaidRefundsCount++;
        } else {
          unresolvedRefundsPaise += amtPaise;
          unresolvedRefundsCount++;
          dataQualityWarnings.push({
            code: 'UNRESOLVED_REFUND_SOURCE',
            category: 'refunds',
            refundId: refId,
            orderId: rOrderId,
            amountPaise: amtPaise,
            reason: unresolvedReason,
            message: `Processed refund ${refId || 'unknown'} has an unresolved source transaction (${unresolvedReason}) and was excluded from offline and prepaid deductions.`,
          });
          if (unresolvedReason === 'NO_ORIGINATING_TRANSACTION_FOR_ORDER') {
            dataQualityWarnings.push({
              code: 'MISSING_REFUND_SOURCE_TRANSACTION',
              category: 'refunds',
              message: `Processed refund cannot find confirmed source payment or collection in current reporting scope for orderId: ${rOrderId}.`,
            });
          }
        }

        // Source transaction validation & over-refund detection
        if (sourceRecord && sourceId) {
          const currentRefunded = (sourceTransactionRefundTotals.get(sourceId) || 0) + amtPaise;
          sourceTransactionRefundTotals.set(sourceId, currentRefunded);

          if (currentRefunded > sourceRecord.amountPaise) {
            dataQualityWarnings.push({
              code: 'OVER_REFUND_DETECTED',
              category: 'refunds',
              message: `Accumulated refunds (₹${formatPaiseToRupees(currentRefunded)}) exceed source transaction amount (₹${formatPaiseToRupees(sourceRecord.amountPaise)}).`,
              sourceId,
              refundedPaise: currentRefunded,
              sourcePaise: sourceRecord.amountPaise,
            });
          }
        }
      } else if (st === 'REQUESTED' || st === 'PENDING_APPROVAL') {
        totalPendingApprovalRefundsPaise += amtPaise;
        pendingApprovalRefundsCount++;
        totalReservedRefundsPaise += amtPaise;
        const entityKey = r.orderId ? `order:${r.orderId}` : `refund:${r.refundId || r._id}`;
        uniqueActionEntities.add(entityKey);
      } else if (st === 'APPROVED') {
        totalApprovedPendingDisbursementPaise += amtPaise;
        approvedPendingDisbursementCount++;
        totalReservedRefundsPaise += amtPaise;
        const entityKey = r.orderId ? `order:${r.orderId}` : `refund:${r.refundId || r._id}`;
        uniqueActionEntities.add(entityKey);
      } else if (st === 'PROCESSING') {
        totalProcessingRefundsPaise += amtPaise;
        processingRefundsCount++;
        totalReservedRefundsPaise += amtPaise;
      }
    }

    for (const st of Object.keys(refundsByStatus)) {
      refundsByStatus[st].amountRupees = formatPaiseToRupees(refundsByStatus[st].amountPaise);
    }
    for (const m of Object.keys(processedByMethod)) {
      processedByMethod[m].amountRupees = formatPaiseToRupees(processedByMethod[m].amountPaise);
    }
    for (const m of Object.keys(allRequestsByMethod)) {
      allRequestsByMethod[m].amountRupees = formatPaiseToRupees(allRequestsByMethod[m].amountPaise);
    }

    // -------------------------------------------------------------
    // D. PARTNER EARNINGS (MinuteManEarning)
    // -------------------------------------------------------------
    const earningStatusEnums = ['PENDING', 'ELIGIBLE', 'ON_HOLD', 'ALLOCATED', 'SETTLED', 'REVERSED'];
    const earningsByStatus = {};
    for (const st of earningStatusEnums) {
      earningsByStatus[st] = { count: 0, amountPaise: 0, amountRupees: '0.00' };
    }

    let totalAccruedEarningsPaise = 0;
    let totalAccruedEarningsCount = 0;
    let totalEligibleEarningsPaise = 0;
    let eligibleEarningsCount = 0;
    let totalOnHoldEarningsPaise = 0;
    let onHoldEarningsCount = 0;
    let totalAllocatedEarningsPaise = 0;
    let allocatedEarningsCount = 0;
    let totalSettledEarningsPaise = 0;
    let settledEarningsCount = 0;
    let totalReversedEarningsPaise = 0;
    let reversedEarningsCount = 0;

    let earningVerifiedCount = 0;
    let earningVerifiedPaise = 0;
    let earningFallbackCount = 0;
    let earningFallbackPaise = 0;
    let earningMissingTimestampCount = 0;
    let earningMissingTimestampPaise = 0;
    let earningUnplaceableCount = 0;
    let earningUnplaceablePaise = 0;

    const validAccruedStatuses = new Set(['ELIGIBLE', 'ON_HOLD', 'ALLOCATED', 'SETTLED']);

    for (const e of earningsDocs) {
      // Event date determination: earnings use eligibleAt (accrual timestamp)
      let eventTimestamp = null;
      let isVerifiedDate = false;
      let isFallbackDate = false;
      let isMissingDate = false;

      if (isValidTimestamp(e.eligibleAt)) {
        eventTimestamp = e.eligibleAt;
        isVerifiedDate = true;
      } else if (isValidTimestamp(e.createdAt)) {
        dataQualityWarnings.push({
          code: 'EVENT_TIMESTAMP_FALLBACK',
          category: 'partnerEarnings',
          message: 'Partner earning missing eligibleAt timestamp; fell back to createdAt (estimated/uncertain).',
          orderId: e.orderId,
        });
        eventTimestamp = e.createdAt;
        isFallbackDate = true;
      } else {
        dataQualityWarnings.push({
          code: 'MISSING_EVENT_TIMESTAMP',
          category: 'partnerEarnings',
          message: 'Partner earning missing both eligibleAt and createdAt timestamps.',
          orderId: e.orderId,
        });
        isMissingDate = true;
      }

      if (isMissingDate) {
        const amtPaise = resolvePaise(e, 'amountPaise', 'amount', 'partnerEarnings', dataQualityWarnings);
        earningUnplaceableCount++;
        if (amtPaise !== null) {
          earningUnplaceablePaise += amtPaise;
        }
        if (dateRange) {
          continue; // Exclude unplaceable missing-timestamp records from bounded date filter
        } else {
          earningMissingTimestampCount++;
          if (amtPaise !== null) {
            earningMissingTimestampPaise += amtPaise;
          }
        }
      } else if (!isEventInRange(eventTimestamp, dateRange)) {
        continue;
      }

      const amtPaise = resolvePaise(e, 'amountPaise', 'amount', 'partnerEarnings', dataQualityWarnings);
      if (amtPaise === null) {
        continue;
      }

      const st = e.earningStatus || 'PENDING';

      if (!earningsByStatus[st]) {
        earningsByStatus[st] = { count: 0, amountPaise: 0, amountRupees: '0.00' };
      }
      earningsByStatus[st].count++;
      earningsByStatus[st].amountPaise += amtPaise;

      if (validAccruedStatuses.has(st)) {
        if (isVerifiedDate) {
          earningVerifiedCount++;
          earningVerifiedPaise += amtPaise;
        } else if (isFallbackDate) {
          earningFallbackCount++;
          earningFallbackPaise += amtPaise;
        }

        totalAccruedEarningsPaise += amtPaise;
        totalAccruedEarningsCount++;
      }

      if (st === 'ELIGIBLE') {
        totalEligibleEarningsPaise += amtPaise;
        eligibleEarningsCount++;
      } else if (st === 'ON_HOLD') {
        totalOnHoldEarningsPaise += amtPaise;
        onHoldEarningsCount++;
      } else if (st === 'ALLOCATED') {
        totalAllocatedEarningsPaise += amtPaise;
        allocatedEarningsCount++;
      } else if (st === 'SETTLED') {
        totalSettledEarningsPaise += amtPaise;
        settledEarningsCount++;
      } else if (st === 'REVERSED') {
        totalReversedEarningsPaise += amtPaise;
        reversedEarningsCount++;
      }
    }

    for (const st of Object.keys(earningsByStatus)) {
      earningsByStatus[st].amountRupees = formatPaiseToRupees(earningsByStatus[st].amountPaise);
    }

    // -------------------------------------------------------------
    // E. SETTLEMENT BATCHES (MinuteManSettlementBatch)
    // -------------------------------------------------------------
    const batchStatusEnums = ['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'PAID', 'REJECTED', 'CANCELLED', 'REQUIRES_REVIEW'];
    const batchesByStatus = {};
    for (const st of batchStatusEnums) {
      batchesByStatus[st] = { count: 0, netPayablePaise: 0, netPayableRupees: '0.00' };
    }

    let totalDisbursedSettlementPaise = 0;
    let paidBatchesCount = 0;
    let totalPendingReviewBatchPaise = 0;
    let pendingReviewBatchesCount = 0;
    let totalApprovedUnpaidBatchPaise = 0;
    let approvedUnpaidBatchesCount = 0;
    let rejectedBatchesCount = 0;
    let cancelledBatchesCount = 0;

    let batchVerifiedCount = 0;
    let batchVerifiedPaise = 0;
    let batchFallbackCount = 0;
    let batchFallbackPaise = 0;
    let batchMissingTimestampCount = 0;
    let batchMissingTimestampPaise = 0;
    let batchUnplaceableCount = 0;
    let batchUnplaceablePaise = 0;

    for (const b of settlementBatchesDocs) {
      const st = b.batchStatus || 'DRAFT';

      // Event date determination: paid batches use paidAt (disbursement timestamp); others use createdAt
      let eventTimestamp = null;
      let isVerifiedDate = false;
      let isFallbackDate = false;
      let isMissingDate = false;

      if (st === 'PAID') {
        if (isValidTimestamp(b.paidAt)) {
          eventTimestamp = b.paidAt;
          isVerifiedDate = true;
        } else if (isValidTimestamp(b.createdAt)) {
          dataQualityWarnings.push({
            code: 'EVENT_TIMESTAMP_FALLBACK',
            category: 'settlementBatches',
            message: 'Paid batch missing paidAt timestamp; fell back to createdAt (estimated/uncertain).',
            batchId: b.batchId || b._id,
          });
          eventTimestamp = b.createdAt;
          isFallbackDate = true;
        } else {
          dataQualityWarnings.push({
            code: 'MISSING_EVENT_TIMESTAMP',
            category: 'settlementBatches',
            message: 'Paid batch missing paidAt and createdAt timestamps.',
            batchId: b.batchId || b._id,
          });
          isMissingDate = true;
        }
      } else if (st === 'APPROVED') {
        if (isValidTimestamp(b.approvedAt)) {
          eventTimestamp = b.approvedAt;
        } else if (isValidTimestamp(b.createdAt)) {
          eventTimestamp = b.createdAt;
        } else {
          isMissingDate = true;
        }
      } else {
        if (isValidTimestamp(b.createdAt)) {
          eventTimestamp = b.createdAt;
        } else {
          isMissingDate = true;
        }
      }

      if (isMissingDate) {
        const netPaise = resolvePaise(b, 'netPayablePaise', 'netPayable', 'settlementBatches', dataQualityWarnings);
        batchUnplaceableCount++;
        if (netPaise !== null) {
          batchUnplaceablePaise += netPaise;
        }
        if (dateRange) {
          continue; // Exclude unplaceable missing-timestamp records from bounded date filter
        } else {
          batchMissingTimestampCount++;
          if (netPaise !== null) {
            batchMissingTimestampPaise += netPaise;
          }
        }
      } else if (!isEventInRange(eventTimestamp, dateRange)) {
        continue;
      }

      const netPaise = resolvePaise(b, 'netPayablePaise', 'netPayable', 'settlementBatches', dataQualityWarnings);
      if (netPaise === null) {
        continue;
      }

      if (!batchesByStatus[st]) {
        batchesByStatus[st] = { count: 0, netPayablePaise: 0, netPayableRupees: '0.00' };
      }
      batchesByStatus[st].count++;
      batchesByStatus[st].netPayablePaise += netPaise;

      if (st === 'PAID') {
        if (isVerifiedDate) {
          batchVerifiedCount++;
          batchVerifiedPaise += netPaise;
        } else if (isFallbackDate) {
          batchFallbackCount++;
          batchFallbackPaise += netPaise;
        }

        totalDisbursedSettlementPaise += netPaise;
        paidBatchesCount++;
      } else if (st === 'PENDING_REVIEW') {
        totalPendingReviewBatchPaise += netPaise;
        pendingReviewBatchesCount++;
        const entityKey = `batch:${b.batchId || b._id}`;
        uniqueActionEntities.add(entityKey);
      } else if (st === 'APPROVED') {
        totalApprovedUnpaidBatchPaise += netPaise;
        approvedUnpaidBatchesCount++;
      } else if (st === 'REJECTED') {
        rejectedBatchesCount++;
      } else if (st === 'CANCELLED') {
        cancelledBatchesCount++;
      }
    }

    for (const st of Object.keys(batchesByStatus)) {
      batchesByStatus[st].netPayableRupees = formatPaiseToRupees(batchesByStatus[st].netPayablePaise);
    }

    // -------------------------------------------------------------
    // F. FINANCIAL RECONCILIATION (MinuteManReconciliation)
    // -------------------------------------------------------------
    const recStatusEnums = [
      'MATCHED',
      'MISMATCH',
      'MISSING_INTERNAL_RECORD',
      'MISSING_GATEWAY_RECORD',
      'DUPLICATE_GATEWAY_TRANSACTION',
      'POST_CANCELLATION_CAPTURE',
      'REFUND_MISMATCH',
      'REQUIRES_REVIEW',
      'RESOLVED',
    ];

    const reconciliationByStatus = {};
    for (const st of recStatusEnums) {
      reconciliationByStatus[st] = 0;
    }

    let matchedRecCount = 0;
    let openMismatchRecCount = 0;
    let requiresReviewRecCount = 0;
    let resolvedRecCount = 0;

    let recVerifiedCount = 0;
    let recFallbackCount = 0;
    let recMissingTimestampCount = 0;
    let recUnplaceableCount = 0;

    const openMismatchStatuses = new Set([
      'MISMATCH',
      'MISSING_INTERNAL_RECORD',
      'MISSING_GATEWAY_RECORD',
      'DUPLICATE_GATEWAY_TRANSACTION',
      'POST_CANCELLATION_CAPTURE',
      'REFUND_MISMATCH',
    ]);

    for (const r of reconciliationDocs) {
      // Event date determination: reconciliation records use runAt
      let eventTimestamp = null;
      let isVerifiedDate = false;
      let isFallbackDate = false;
      let isMissingDate = false;

      if (isValidTimestamp(r.runAt)) {
        eventTimestamp = r.runAt;
        isVerifiedDate = true;
      } else if (isValidTimestamp(r.createdAt)) {
        dataQualityWarnings.push({
          code: 'EVENT_TIMESTAMP_FALLBACK',
          category: 'reconciliation',
          message: 'Reconciliation record missing runAt timestamp; fell back to createdAt (estimated/uncertain).',
          reconciliationId: r.reconciliationId || r._id,
        });
        eventTimestamp = r.createdAt;
        isFallbackDate = true;
      } else {
        dataQualityWarnings.push({
          code: 'MISSING_EVENT_TIMESTAMP',
          category: 'reconciliation',
          message: 'Reconciliation record missing both runAt and createdAt timestamps.',
          reconciliationId: r.reconciliationId || r._id,
        });
        isMissingDate = true;
      }

      if (isMissingDate) {
        recUnplaceableCount++;
        if (dateRange) {
          continue; // Exclude unplaceable missing-timestamp records from bounded date filter
        } else {
          recMissingTimestampCount++;
        }
      } else if (!isEventInRange(eventTimestamp, dateRange)) {
        continue;
      }

      const st = r.reconciliationStatus || 'REQUIRES_REVIEW';
      if (reconciliationByStatus[st] === undefined) {
        reconciliationByStatus[st] = 0;
      }
      reconciliationByStatus[st]++;

      if (isVerifiedDate) {
        recVerifiedCount++;
      } else if (isFallbackDate) {
        recFallbackCount++;
      }

      if (st === 'MATCHED') {
        matchedRecCount++;
      } else if (openMismatchStatuses.has(st)) {
        openMismatchRecCount++;
        const entityKey = r.orderId ? `order:${r.orderId}` : `rec:${r.reconciliationId || r._id}`;
        uniqueActionEntities.add(entityKey);
      } else if (st === 'REQUIRES_REVIEW') {
        requiresReviewRecCount++;
        const entityKey = r.orderId ? `order:${r.orderId}` : `rec:${r.reconciliationId || r._id}`;
        uniqueActionEntities.add(entityKey);
      } else if (st === 'RESOLVED') {
        resolvedRecCount++;
      }
    }

    // -------------------------------------------------------------
    // CROSS-CHANNEL DOUBLE-COUNTING PREVENTION & NET INFLOW RECONCILIATION
    // -------------------------------------------------------------
    let conflictingChannelOrderCount = 0;
    let conflictingOverlapPaise = 0;
    let channelOverlapAmountMismatchCount = 0;
    let unresolvedOverlapPaise = 0;

    for (const [orderId, collTotal] of orderCollectionTotals.entries()) {
      if (orderPaymentTotals.has(orderId)) {
        conflictingChannelOrderCount++;
        const payTotal = orderPaymentTotals.get(orderId);
        const collAmt = collTotal.amountPaise;
        const payAmt = payTotal.amountPaise;

        if (collAmt === payAmt) {
          conflictingOverlapPaise += collAmt;
        } else {
          channelOverlapAmountMismatchCount++;
          const safeOverlap = Math.min(collAmt, payAmt);
          const discrepancy = Math.abs(collAmt - payAmt);
          conflictingOverlapPaise += safeOverlap;
          unresolvedOverlapPaise += discrepancy;

          dataQualityWarnings.push({
            code: 'CHANNEL_OVERLAP_AMOUNT_MISMATCH',
            category: 'collections_and_payments',
            message: `Order ${orderId} has conflicting gross amounts across channels: offline collection is ₹${formatPaiseToRupees(
              collAmt
            )}, prepaid payment is ₹${formatPaiseToRupees(
              payAmt
            )}. Deduplicated safe common amount of ₹${formatPaiseToRupees(
              safeOverlap
            )}; remaining ₹${formatPaiseToRupees(discrepancy)} flagged for review.`,
            orderId,
            offlineAmountPaise: collAmt,
            prepaidAmountPaise: payAmt,
            deduplicatedOverlapPaise: safeOverlap,
            discrepancyPaise: discrepancy,
          });
        }
      }
    }

    if (conflictingChannelOrderCount > 0) {
      dataQualityWarnings.push({
        code: 'CHANNEL_OVERLAP_DETECTED',
        message: `Detected ${conflictingChannelOrderCount} order(s) recorded in both confirmed offline collections and captured prepaid payments. Conflicting amount (₹${formatPaiseToRupees(
          conflictingOverlapPaise
        )}) deduplicated to protect gross inflow accuracy.`,
        affectedOrderCount: conflictingChannelOrderCount,
        deduplicatedPaise: conflictingOverlapPaise,
        mismatchOrderCount: channelOverlapAmountMismatchCount,
        unresolvedOverlapPaise,
      });
    }

    // Aggregation of event-date confidence across all six financial models
    const totalFallbackCount =
      collFallbackCount + payFallbackCount + refundFallbackCount + earningFallbackCount + batchFallbackCount + recFallbackCount;
    const totalFallbackPaise =
      collFallbackPaise + payFallbackPaise + refundFallbackPaise + earningFallbackPaise + batchFallbackPaise;
    const totalVerifiedCount =
      collVerifiedCount + payVerifiedCount + refundVerifiedCount + earningVerifiedCount + batchVerifiedCount + recVerifiedCount;
    const totalVerifiedPaise =
      collVerifiedPaise + payVerifiedPaise + refundVerifiedPaise + earningVerifiedPaise + batchVerifiedPaise;
    const totalMissingCount =
      collMissingTimestampCount + payMissingTimestampCount + refundMissingTimestampCount + earningMissingTimestampCount + batchMissingTimestampCount + recMissingTimestampCount;
    const totalMissingPaise =
      collMissingTimestampPaise + payMissingTimestampPaise + refundMissingTimestampPaise + earningMissingTimestampPaise + batchMissingTimestampPaise;
    const totalUnplaceableCount =
      collUnplaceableCount + payUnplaceableCount + refundUnplaceableCount + earningUnplaceableCount + batchUnplaceableCount + recUnplaceableCount;
    const totalUnplaceablePaise =
      collUnplaceablePaise + payUnplaceablePaise + refundUnplaceablePaise + earningUnplaceablePaise + batchUnplaceablePaise;

    const eventDateReliability =
      totalFallbackCount > 0 || totalMissingCount > 0 || totalUnplaceableCount > 0 ? 'PARTIAL' : 'VERIFIED';

    // Channel-specific net calculations (unresolved refunds are strictly excluded from offline & prepaid deductions)
    // Source-Attributed Channel Net:
    // netOfflineCollectionsPaise is derived from confirmed collection records (Application-Confirmed Collection Total) minus refunds attributed by collectionId.
    // netPrepaidInflowPaise is derived from captured payment records (Gateway-Captured Payment Total) minus refunds attributed by paymentId.
    // These represent source-attributed channel figures, NOT independently verified or externally settled funds.
    // They do not independently prove external bank settlement, physical cash receipt, or clearing against gateway settlement statements.
    const netOfflineCollectionsPaise = totalConfirmedCollectionsPaise - processedOfflineRefundsPaise;
    const netPrepaidInflowPaise = totalCapturedGrossPaise - processedPrepaidRefundsPaise;

    // Gross collected customer funds (applying estimated overlap deduction: min(C, P) under duplicate-payment hypothesis)
    // Estimated overlap deduction: conflictingOverlapPaise calculates min(C,P) as a mathematical estimate under
    // the duplicate-payment hypothesis. It does not establish that the records represent the same transaction or that funds were duplicated.
    const grossCollectedInflowPaise =
      totalConfirmedCollectionsPaise + totalCapturedGrossPaise - conflictingOverlapPaise;

    // Net known attributed inflow on established channels
    // Exact Arithmetic Identity: netKnownAttributedInflowPaise - netCollectedInflowPaise === unresolvedRefundsPaise
    const netKnownAttributedInflowPaise =
      netOfflineCollectionsPaise + netPrepaidInflowPaise - conflictingOverlapPaise;

    // Net collected inflow: gross collected minus processed refunds (never artificially floored at 0)
    // Exact Arithmetic Identity: netCollectedInflowPaise === grossCollectedInflowPaise - totalProcessedRefundsPaise
    const netCollectedInflowPaise = grossCollectedInflowPaise - totalProcessedRefundsPaise;

    // Estimated deduplicated customer inflow: mathematical intake excluding unresolved cross-channel overlap discrepancies
    // (Note: orderId matching establishes an order relationship, not transaction identity; metric represents conservative baseline estimate)
    const estimatedDeduplicatedCustomerInflowPaise = grossCollectedInflowPaise - unresolvedOverlapPaise;
    const estimatedDeduplicatedNetInflowPaise = netCollectedInflowPaise - unresolvedOverlapPaise;

    // Backward-compatibility aliases (deprecated: does not imply verified transaction reconciliation)
    const reconciledCustomerInflowPaise = estimatedDeduplicatedCustomerInflowPaise;
    const reconciledNetInflowPaise = estimatedDeduplicatedNetInflowPaise;

    // Net inflow reliability assessment
    let netInflowCalculationStatus = 'VERIFIED';
    if (netCollectedInflowPaise < 0 || netOfflineCollectionsPaise < 0 || netPrepaidInflowPaise < 0) {
      netInflowCalculationStatus = 'DEFICIT_DISCREPANCY';
      dataQualityWarnings.push({
        code: 'NEGATIVE_NET_INFLOW_DISCREPANCY',
        message: `Calculated net collected inflow is negative (₹${formatPaiseToRupees(
          netCollectedInflowPaise
        )}). Processed refunds exceed recorded gross collections for this period.`,
      });
    } else if (unresolvedRefundsCount > 0 || channelOverlapAmountMismatchCount > 0) {
      netInflowCalculationStatus = 'REQUIRES_REVIEW';
    } else if (totalFallbackCount > 0 || totalMissingCount > 0 || totalUnplaceableCount > 0) {
      netInflowCalculationStatus = 'PARTIAL';
    } else if (
      dataQualityWarnings.some(
        (w) => w.code === 'OVER_REFUND_DETECTED' || w.code === 'CHANNEL_OVERLAP_DETECTED'
      )
    ) {
      netInflowCalculationStatus = 'PARTIAL_DATA_WARNING';
    }

    // -------------------------------------------------------------
    // ACTION-REQUIRED AUDIT SUMMARY (RECONCILED ARITHMETIC)
    // -------------------------------------------------------------
    const actionCategories = [
      {
        key: 'disputedCollections',
        label: 'Disputed Customer Collections',
        count: disputedCollectionsCount,
        severity: 'HIGH',
        recordsCount: disputedCollectionsCount,
      },
      {
        key: 'awaitingConfirmationCollections',
        label: 'Collections Awaiting Student Confirmation',
        count: awaitingCollectionsCount,
        severity: 'MEDIUM',
        recordsCount: awaitingCollectionsCount,
      },
      {
        key: 'pendingApprovalRefunds',
        label: 'Refund Requests Awaiting Approval',
        count: pendingApprovalRefundsCount,
        severity: 'HIGH',
        recordsCount: pendingApprovalRefundsCount,
      },
      {
        key: 'approvedPendingDisbursementRefunds',
        label: 'Approved Refunds Awaiting Disbursement',
        count: approvedPendingDisbursementCount,
        severity: 'MEDIUM',
        recordsCount: approvedPendingDisbursementCount,
      },
      {
        key: 'batchesPendingReview',
        label: 'Settlement Batches Pending Review',
        count: pendingReviewBatchesCount,
        severity: 'HIGH',
        recordsCount: pendingReviewBatchesCount,
      },
      {
        key: 'unresolvedReconciliationDiscrepancies',
        label: 'Open Reconciliation Discrepancies',
        count: openMismatchRecCount,
        severity: 'HIGH',
        recordsCount: openMismatchRecCount,
      },
      {
        key: 'reconciliationRequiresReview',
        label: 'Reconciliation Records Requiring Review',
        count: requiresReviewRecCount,
        severity: 'MEDIUM',
        recordsCount: requiresReviewRecCount,
      },
    ];

    // Mathematical identity: totalActionRecordsCount === sum of actionCategories.count
    const totalActionRecordsCount = actionCategories.reduce((sum, item) => sum + item.count, 0);
    const uniqueActionCasesCount = uniqueActionEntities.size;

    return {
      success: true,
      timestamp: new Date().toISOString(),
      filters: {
        startDate: startDate || null,
        endDate: endDate || null,
        appliedDateRange: dateRange
          ? {
              start: dateRange.start ? dateRange.start.toISOString() : null,
              end: dateRange.end ? dateRange.end.toISOString() : null,
              boundarySemantics: 'inclusive_start_exclusive_end',
              eventDateMapping: {
                confirmedCollections: 'confirmedAt',
                unconfirmedCollections: 'submittedAt',
                capturedPayments: 'paidAt/verifiedAt',
                processedRefunds: 'processedAt',
                partnerEarnings: 'eligibleAt',
                disbursedSettlementBatches: 'paidAt',
                financialReconciliation: 'runAt',
              },
            }
          : null,
      },
      summary: {
        inflowOverview: {
          grossCollectedInflowPaise,
          grossCollectedInflowRupees: formatPaiseToRupees(grossCollectedInflowPaise),
          estimatedDeduplicatedCustomerInflowPaise,
          estimatedDeduplicatedCustomerInflowRupees: formatPaiseToRupees(estimatedDeduplicatedCustomerInflowPaise),
          estimatedDeduplicatedNetInflowPaise,
          estimatedDeduplicatedNetInflowRupees: formatPaiseToRupees(estimatedDeduplicatedNetInflowPaise),
          // Backward-compatibility aliases (deprecated: orderId match does not establish transaction reconciliation)
          reconciledCustomerInflowPaise,
          reconciledCustomerInflowRupees: formatPaiseToRupees(reconciledCustomerInflowPaise),
          reconciledNetInflowPaise,
          reconciledNetInflowRupees: formatPaiseToRupees(reconciledNetInflowPaise),
          _deprecation: {
            reconciledCustomerInflowPaise: {
              replacement: 'estimatedDeduplicatedCustomerInflowPaise',
              status: 'DEPRECATED',
              message:
                'orderId matching establishes order association, not transaction reconciliation. Use estimatedDeduplicatedCustomerInflowPaise.',
              removalTarget: 'Milestone 8',
            },
            reconciledCustomerInflowRupees: {
              replacement: 'estimatedDeduplicatedCustomerInflowRupees',
              status: 'DEPRECATED',
              message: 'Use estimatedDeduplicatedCustomerInflowRupees.',
              removalTarget: 'Milestone 8',
            },
            reconciledNetInflowPaise: {
              replacement: 'estimatedDeduplicatedNetInflowPaise',
              status: 'DEPRECATED',
              message:
                'Deducts unresolved overlap discrepancy as an estimate. Use estimatedDeduplicatedNetInflowPaise.',
              removalTarget: 'Milestone 8',
            },
            reconciledNetInflowRupees: {
              replacement: 'estimatedDeduplicatedNetInflowRupees',
              status: 'DEPRECATED',
              message: 'Use estimatedDeduplicatedNetInflowRupees.',
              removalTarget: 'Milestone 8',
            },
          },
          confirmedOfflineCollectionsPaise: totalConfirmedCollectionsPaise,
          confirmedOfflineCollectionsRupees: formatPaiseToRupees(totalConfirmedCollectionsPaise),
          capturedPrepaidPaymentsPaise: totalCapturedGrossPaise,
          capturedPrepaidPaymentsRupees: formatPaiseToRupees(totalCapturedGrossPaise),
          totalProcessedRefundsPaise,
          totalProcessedRefundsRupees: formatPaiseToRupees(totalProcessedRefundsPaise),
          netCollectedInflowPaise,
          netCollectedInflowRupees: formatPaiseToRupees(netCollectedInflowPaise),
          netInflowCalculationStatus,
          channelOverlapOrderCount: conflictingChannelOrderCount,
          channelOverlapAmountMismatchCount,
          conflictingOverlapPaise,
          conflictingOverlapRupees: formatPaiseToRupees(conflictingOverlapPaise),
          unresolvedOverlapPaise,
          unresolvedOverlapRupees: formatPaiseToRupees(unresolvedOverlapPaise),
          netOfflineCollectionsPaise,
          netOfflineCollectionsRupees: formatPaiseToRupees(netOfflineCollectionsPaise),
          netPrepaidInflowPaise,
          netPrepaidInflowRupees: formatPaiseToRupees(netPrepaidInflowPaise),
          netKnownAttributedInflowPaise,
          netKnownAttributedInflowRupees: formatPaiseToRupees(netKnownAttributedInflowPaise),
          unresolvedRefundsPaise,
          unresolvedRefundsRupees: formatPaiseToRupees(unresolvedRefundsPaise),
          unresolvedRefundsCount,
          eventDateConfidence: {
            verifiedCount: totalVerifiedCount,
            verifiedPaise: totalVerifiedPaise,
            verifiedRupees: formatPaiseToRupees(totalVerifiedPaise),
            fallbackCount: totalFallbackCount,
            fallbackPaise: totalFallbackPaise,
            fallbackRupees: formatPaiseToRupees(totalFallbackPaise),
            missingTimestampCount: totalMissingCount,
            missingTimestampPaise: totalMissingPaise,
            missingTimestampRupees: formatPaiseToRupees(totalMissingPaise),
            unplaceableTimestampCount: totalUnplaceableCount,
            unplaceableTimestampPaise: totalUnplaceablePaise,
            unplaceableTimestampRupees: formatPaiseToRupees(totalUnplaceablePaise),
            status: eventDateReliability,
          },
        },
        collections: {
          totalConfirmedPaise: totalConfirmedCollectionsPaise,
          totalConfirmedRupees: formatPaiseToRupees(totalConfirmedCollectionsPaise),
          confirmedCount: confirmedCollectionsCount,
          totalDisputedPaise: totalDisputedCollectionsPaise,
          totalDisputedRupees: formatPaiseToRupees(totalDisputedCollectionsPaise),
          disputedCount: disputedCollectionsCount,
          totalAwaitingPaise: totalAwaitingCollectionsPaise,
          totalAwaitingRupees: formatPaiseToRupees(totalAwaitingCollectionsPaise),
          awaitingCount: awaitingCollectionsCount,
          byMethod: collectionsByMethod,
          byStatus: collectionsByStatus,
          eventDateConfidence: {
            verifiedCount: collVerifiedCount,
            verifiedPaise: collVerifiedPaise,
            verifiedRupees: formatPaiseToRupees(collVerifiedPaise),
            fallbackCount: collFallbackCount,
            fallbackPaise: collFallbackPaise,
            fallbackRupees: formatPaiseToRupees(collFallbackPaise),
            missingTimestampCount: collMissingTimestampCount,
            missingTimestampPaise: collMissingTimestampPaise,
            missingTimestampRupees: formatPaiseToRupees(collMissingTimestampPaise),
            unplaceableTimestampCount: collUnplaceableCount,
            unplaceableTimestampPaise: collUnplaceablePaise,
            unplaceableTimestampRupees: formatPaiseToRupees(collUnplaceablePaise),
            status:
              collFallbackCount > 0 || collMissingTimestampCount > 0 || collUnplaceableCount > 0
                ? 'PARTIAL'
                : 'VERIFIED',
          },
        },
        prepaidPayments: {
          totalCapturedGrossPaise,
          totalCapturedGrossRupees: formatPaiseToRupees(totalCapturedGrossPaise),
          capturedCount: totalCapturedCount,
          totalRefundedPaise: totalPrepaidRefundedPaise,
          totalRefundedRupees: formatPaiseToRupees(totalPrepaidRefundedPaise),
          totalRefundReservedPaise: totalPrepaidRefundReservedPaise,
          totalRefundReservedRupees: formatPaiseToRupees(totalPrepaidRefundReservedPaise),
          netPrepaidInflowPaise,
          netPrepaidInflowRupees: formatPaiseToRupees(netPrepaidInflowPaise),
          overdueOrdersCount: overdueOrdersDocs.length,
          totalOverduePaise,
          totalOverdueRupees: formatPaiseToRupees(totalOverduePaise),
          byStatus: paymentsByStatus,
          eventDateConfidence: {
            verifiedCount: payVerifiedCount,
            verifiedPaise: payVerifiedPaise,
            verifiedRupees: formatPaiseToRupees(payVerifiedPaise),
            fallbackCount: payFallbackCount,
            fallbackPaise: payFallbackPaise,
            fallbackRupees: formatPaiseToRupees(payFallbackPaise),
            missingTimestampCount: payMissingTimestampCount,
            missingTimestampPaise: payMissingTimestampPaise,
            missingTimestampRupees: formatPaiseToRupees(payMissingTimestampPaise),
            unplaceableTimestampCount: payUnplaceableCount,
            unplaceableTimestampPaise: payUnplaceablePaise,
            unplaceableTimestampRupees: formatPaiseToRupees(payUnplaceablePaise),
            status:
              payFallbackCount > 0 || payMissingTimestampCount > 0 || payUnplaceableCount > 0
                ? 'PARTIAL'
                : 'VERIFIED',
          },
        },
        refunds: {
          totalProcessedPaise: totalProcessedRefundsPaise,
          totalProcessedRupees: formatPaiseToRupees(totalProcessedRefundsPaise),
          processedCount: processedRefundsCount,
          processedByMethod,
          allRequestsByMethod,
          byStatus: refundsByStatus,
          totalReservedRefundPaise: totalReservedRefundsPaise,
          totalReservedRefundRupees: formatPaiseToRupees(totalReservedRefundsPaise),
          totalPendingApprovalPaise: totalPendingApprovalRefundsPaise,
          totalPendingApprovalRupees: formatPaiseToRupees(totalPendingApprovalRefundsPaise),
          pendingApprovalCount: pendingApprovalRefundsCount,
          totalApprovedPendingDisbursementPaise,
          totalApprovedPendingDisbursementRupees: formatPaiseToRupees(totalApprovedPendingDisbursementPaise),
          approvedPendingDisbursementCount,
          totalProcessingPaise: totalProcessingRefundsPaise,
          totalProcessingRupees: formatPaiseToRupees(totalProcessingRefundsPaise),
          processingCount: processingRefundsCount,
          failedCount: refundsByStatus.FAILED ? refundsByStatus.FAILED.count : 0,
          rejectedCount: refundsByStatus.REJECTED ? refundsByStatus.REJECTED.count : 0,
          cancelledCount: refundsByStatus.CANCELLED ? refundsByStatus.CANCELLED.count : 0,
          unresolvedCount: unresolvedRefundsCount,
          totalUnresolvedPaise: unresolvedRefundsPaise,
          totalUnresolvedRupees: formatPaiseToRupees(unresolvedRefundsPaise),
          sourceResolution: {
            resolvedOfflineCount: resolvedOfflineRefundsCount,
            resolvedOfflinePaise: processedOfflineRefundsPaise,
            resolvedOfflineRupees: formatPaiseToRupees(processedOfflineRefundsPaise),
            resolvedPrepaidCount: resolvedPrepaidRefundsCount,
            resolvedPrepaidPaise: processedPrepaidRefundsPaise,
            resolvedPrepaidRupees: formatPaiseToRupees(processedPrepaidRefundsPaise),
            unresolvedCount: unresolvedRefundsCount,
            unresolvedPaise: unresolvedRefundsPaise,
            unresolvedRupees: formatPaiseToRupees(unresolvedRefundsPaise),
          },
          eventDateConfidence: {
            verifiedCount: refundVerifiedCount,
            verifiedPaise: refundVerifiedPaise,
            verifiedRupees: formatPaiseToRupees(refundVerifiedPaise),
            fallbackCount: refundFallbackCount,
            fallbackPaise: refundFallbackPaise,
            fallbackRupees: formatPaiseToRupees(refundFallbackPaise),
            missingTimestampCount: refundMissingTimestampCount,
            missingTimestampPaise: refundMissingTimestampPaise,
            missingTimestampRupees: formatPaiseToRupees(refundMissingTimestampPaise),
            unplaceableTimestampCount: refundUnplaceableCount,
            unplaceableTimestampPaise: refundUnplaceablePaise,
            unplaceableTimestampRupees: formatPaiseToRupees(refundUnplaceablePaise),
            status:
              refundFallbackCount > 0 || refundMissingTimestampCount > 0 || refundUnplaceableCount > 0
                ? 'PARTIAL'
                : 'VERIFIED',
          },
        },
        partnerEarnings: {
          totalAccruedPaise: totalAccruedEarningsPaise,
          totalAccruedRupees: formatPaiseToRupees(totalAccruedEarningsPaise),
          totalAccruedCount: totalAccruedEarningsCount,
          eligiblePaise: totalEligibleEarningsPaise,
          eligibleRupees: formatPaiseToRupees(totalEligibleEarningsPaise),
          eligibleCount: eligibleEarningsCount,
          onHoldPaise: totalOnHoldEarningsPaise,
          onHoldRupees: formatPaiseToRupees(totalOnHoldEarningsPaise),
          onHoldCount: onHoldEarningsCount,
          allocatedPaise: totalAllocatedEarningsPaise,
          allocatedRupees: formatPaiseToRupees(totalAllocatedEarningsPaise),
          allocatedCount: allocatedEarningsCount,
          settledPaise: totalSettledEarningsPaise,
          settledRupees: formatPaiseToRupees(totalSettledEarningsPaise),
          settledCount: settledEarningsCount,
          reversedPaise: totalReversedEarningsPaise,
          reversedRupees: formatPaiseToRupees(totalReversedEarningsPaise),
          reversedCount: reversedEarningsCount,
          defaultCommissionPolicyPaise: 1500,
          defaultCommissionPolicyRupees: '15.00',
          byStatus: earningsByStatus,
          eventDateConfidence: {
            verifiedCount: earningVerifiedCount,
            verifiedPaise: earningVerifiedPaise,
            verifiedRupees: formatPaiseToRupees(earningVerifiedPaise),
            fallbackCount: earningFallbackCount,
            fallbackPaise: earningFallbackPaise,
            fallbackRupees: formatPaiseToRupees(earningFallbackPaise),
            missingTimestampCount: earningMissingTimestampCount,
            missingTimestampPaise: earningMissingTimestampPaise,
            missingTimestampRupees: formatPaiseToRupees(earningMissingTimestampPaise),
            unplaceableTimestampCount: earningUnplaceableCount,
            unplaceableTimestampPaise: earningUnplaceablePaise,
            unplaceableTimestampRupees: formatPaiseToRupees(earningUnplaceablePaise),
            status:
              earningFallbackCount > 0 || earningMissingTimestampCount > 0 || earningUnplaceableCount > 0
                ? 'PARTIAL'
                : 'VERIFIED',
          },
        },
        settlementBatches: {
          totalDisbursedPaise: totalDisbursedSettlementPaise,
          totalDisbursedRupees: formatPaiseToRupees(totalDisbursedSettlementPaise),
          paidCount: paidBatchesCount,
          totalPendingReviewPaise: totalPendingReviewBatchPaise,
          totalPendingReviewRupees: formatPaiseToRupees(totalPendingReviewBatchPaise),
          pendingReviewCount: pendingReviewBatchesCount,
          totalApprovedUnpaidPaise: totalApprovedUnpaidBatchPaise,
          totalApprovedUnpaidRupees: formatPaiseToRupees(totalApprovedUnpaidBatchPaise),
          approvedUnpaidCount: approvedUnpaidBatchesCount,
          rejectedCount: rejectedBatchesCount,
          cancelledCount: cancelledBatchesCount,
          byStatus: batchesByStatus,
          eventDateConfidence: {
            verifiedCount: batchVerifiedCount,
            verifiedPaise: batchVerifiedPaise,
            verifiedRupees: formatPaiseToRupees(batchVerifiedPaise),
            fallbackCount: batchFallbackCount,
            fallbackPaise: batchFallbackPaise,
            fallbackRupees: formatPaiseToRupees(batchFallbackPaise),
            missingTimestampCount: batchMissingTimestampCount,
            missingTimestampPaise: batchMissingTimestampPaise,
            missingTimestampRupees: formatPaiseToRupees(batchMissingTimestampPaise),
            unplaceableTimestampCount: batchUnplaceableCount,
            unplaceableTimestampPaise: batchUnplaceablePaise,
            unplaceableTimestampRupees: formatPaiseToRupees(batchUnplaceablePaise),
            status:
              batchFallbackCount > 0 || batchMissingTimestampCount > 0 || batchUnplaceableCount > 0
                ? 'PARTIAL'
                : 'VERIFIED',
          },
        },
        reconciliation: {
          totalRecords: reconciliationDocs.length,
          matchedCount: matchedRecCount,
          openMismatchCount: openMismatchRecCount,
          requiresReviewCount: requiresReviewRecCount,
          resolvedCount: resolvedRecCount,
          byStatus: reconciliationByStatus,
          eventDateConfidence: {
            verifiedCount: recVerifiedCount,
            fallbackCount: recFallbackCount,
            missingTimestampCount: recMissingTimestampCount,
            unplaceableTimestampCount: recUnplaceableCount,
            status:
              recFallbackCount > 0 || recMissingTimestampCount > 0 || recUnplaceableCount > 0
                ? 'PARTIAL'
                : 'VERIFIED',
          },
        },
        actionRequired: {
          totalActionItemsCount: totalActionRecordsCount,
          totalActionRecordsCount,
          uniqueActionCasesCount,
          overlappingCasesCount: totalActionRecordsCount - uniqueActionCasesCount,
          deduplicationMethodology:
            'Unique cases deduplicated across collections, refunds, and reconciliation by shared orderId. Distinct batches and unlinked records remain independent.',
          actionCategories,
        },
        transactionCapability: {
          status: 'NOT_CHECKED',
          capable: null,
          message:
            'Transaction capability probe skipped to maintain strict read-only execution. Use GET /api/minuteman/admin/settlements/health for explicit probe.',
          lastCheckedAt: null,
        },
        dataQualityWarnings,
      },
    };
  }
}

module.exports = FinancialOverviewService;
