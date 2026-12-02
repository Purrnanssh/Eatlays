const mongoose = require('mongoose');
const MinuteManReconciliation = require('../../../models/minuteman/MinuteManReconciliation');
const MinuteManPayment = require('../../../models/minuteman/MinuteManPayment');
const MinuteManOrder = require('../../../models/minuteman/MinuteManOrder');
const MinuteManRefund = require('../../../models/minuteman/MinuteManRefund');
const MinuteManCollection = require('../../../models/minuteman/MinuteManCollection');
const GatewayFactory = require('./gateways/gatewayFactory');
const socketService = require('../socketService');

/**
 * EatLays Minute Man - Central Payment & Financial Reconciliation Service
 * Detects discrepancies between Gateway settlements, Internal Payment records, and Offline Collections.
 */
class PaymentReconciliationService {
  /**
   * 1. Start Reconciliation Run (Gateway & Internal Transactions)
   */
  static async startReconciliation({
    startDate,
    endDate,
    gatewayProvider = 'RAZORPAY',
    gatewayTransactions = null, // Can accept pre-fetched or simulated batch
    adminUserId = null,
  }) {
    const periodStart = startDate ? new Date(startDate) : new Date(Date.now() - 24 * 60 * 60 * 1000);
    const periodEnd = endDate ? new Date(endDate) : new Date();

    if (isNaN(periodStart.getTime()) || isNaN(periodEnd.getTime())) {
      const err = new Error('Invalid date parameters for reconciliation period');
      err.statusCode = 400;
      throw err;
    }

    if (periodStart > periodEnd) {
      const err = new Error('periodStart cannot be after periodEnd');
      err.statusCode = 400;
      throw err;
    }

    const gateway = GatewayFactory.getGateway();
    const providerName = gatewayProvider || gateway.getProviderName();

    // 1. Fetch internal prepaid payments created or updated in this window
    const internalPayments = await MinuteManPayment.find({
      paymentMode: 'PREPAID',
      createdAt: { $gte: periodStart, $lte: periodEnd },
    }).populate('orderId');

    // 2. Obtain gateway transactions
    const gatewayTxList = gatewayTransactions || [];

    const results = {
      periodStart,
      periodEnd,
      gatewayProvider: providerName,
      totalGatewayTransactions: gatewayTxList.length,
      totalInternalPayments: internalPayments.length,
      matchedCount: 0,
      discrepancyCount: 0,
      records: [],
    };

    const matchedInternalPaymentIds = new Set();
    const seenGatewayPaymentIds = new Map(); // gatewayPaymentId -> count

    // Track duplicate gateway transactions
    for (const gTx of gatewayTxList) {
      const count = seenGatewayPaymentIds.get(gTx.id) || 0;
      seenGatewayPaymentIds.set(gTx.id, count + 1);
    }

    // 3. Match each Gateway Transaction against Internal Payments
    for (const gTx of gatewayTxList) {
      const gPaymentId = gTx.id;
      const gAmountPaise = Number(gTx.amount || 0);
      const gCurrency = (gTx.currency || 'INR').toUpperCase();
      const isDuplicateAtGateway = (seenGatewayPaymentIds.get(gPaymentId) || 0) > 1;

      // Find matching internal payment by gatewayPaymentId
      const matchingInternal = internalPayments.find(
        (p) => p.gatewayPaymentId && p.gatewayPaymentId === gPaymentId
      );

      if (!matchingInternal) {
        // Discrepancy: Gateway captured payment exists but no internal record!
        const rec = await this._recordDiscrepancy({
          reconciliationType: 'GATEWAY_BATCH',
          gatewayProvider: providerName,
          periodStart,
          periodEnd,
          gatewayPaymentId: gPaymentId,
          gatewayOrderId: gTx.orderId || null,
          gatewayAmountPaise: gAmountPaise,
          currency: gCurrency,
          reconciliationStatus: 'MISSING_INTERNAL_RECORD',
          discrepancyType: 'MISSING_INTERNAL_RECORD',
          discrepancyDetails: `Captured gateway payment ${gPaymentId} (₹${(gAmountPaise / 100).toFixed(2)}) is absent from internal MinuteManPayment records`,
          adminUserId,
        });
        results.discrepancyCount++;
        results.records.push(rec);
        continue;
      }

      matchedInternalPaymentIds.add(matchingInternal._id.toString());
      const intAmountPaise = Number(matchingInternal.amount);
      const intCurrency = (matchingInternal.currency || 'INR').toUpperCase();

      // Check for Post-Cancellation Capture
      const order = matchingInternal.orderId;
      if (order && order.orderStatus === 'CANCELLED') {
        const rec = await this._recordDiscrepancy({
          reconciliationType: 'GATEWAY_BATCH',
          gatewayProvider: providerName,
          periodStart,
          periodEnd,
          internalPaymentId: matchingInternal._id,
          orderId: order._id,
          gatewayPaymentId: gPaymentId,
          internalAmountPaise: intAmountPaise,
          gatewayAmountPaise: gAmountPaise,
          reconciliationStatus: 'POST_CANCELLATION_CAPTURE',
          discrepancyType: 'POST_CANCELLATION_CAPTURE',
          discrepancyDetails: `Payment ${gPaymentId} was captured at gateway for CANCELLED order ${order.orderNumber}. Requires review or refund!`,
          adminUserId,
        });
        results.discrepancyCount++;
        results.records.push(rec);
        continue;
      }

      // Check for Duplicate Gateway Transaction ID
      if (isDuplicateAtGateway) {
        const rec = await this._recordDiscrepancy({
          reconciliationType: 'GATEWAY_BATCH',
          gatewayProvider: providerName,
          periodStart,
          periodEnd,
          internalPaymentId: matchingInternal._id,
          orderId: order?._id,
          gatewayPaymentId: gPaymentId,
          internalAmountPaise: intAmountPaise,
          gatewayAmountPaise: gAmountPaise,
          reconciliationStatus: 'DUPLICATE_GATEWAY_TRANSACTION',
          discrepancyType: 'DUPLICATE_TRANSACTION',
          discrepancyDetails: `Duplicate gateway transaction ID ${gPaymentId} detected multiple times in settlement batch`,
          adminUserId,
        });
        results.discrepancyCount++;
        results.records.push(rec);
        continue;
      }

      // Check for Amount Mismatch
      if (intAmountPaise !== gAmountPaise) {
        const diff = Math.abs(gAmountPaise - intAmountPaise);
        const rec = await this._recordDiscrepancy({
          reconciliationType: 'GATEWAY_BATCH',
          gatewayProvider: providerName,
          periodStart,
          periodEnd,
          internalPaymentId: matchingInternal._id,
          orderId: order?._id,
          gatewayPaymentId: gPaymentId,
          internalAmountPaise: intAmountPaise,
          gatewayAmountPaise: gAmountPaise,
          differencePaise: diff,
          reconciliationStatus: 'MISMATCH',
          discrepancyType: 'AMOUNT_MISMATCH',
          discrepancyDetails: `Amount mismatch: Internal record ₹${(intAmountPaise / 100).toFixed(2)} vs Gateway ₹${(gAmountPaise / 100).toFixed(2)} (Diff: ₹${(diff / 100).toFixed(2)})`,
          adminUserId,
        });
        results.discrepancyCount++;
        results.records.push(rec);
        continue;
      }

      // Check for Currency Mismatch
      if (intCurrency !== gCurrency) {
        const rec = await this._recordDiscrepancy({
          reconciliationType: 'GATEWAY_BATCH',
          gatewayProvider: providerName,
          periodStart,
          periodEnd,
          internalPaymentId: matchingInternal._id,
          orderId: order?._id,
          gatewayPaymentId: gPaymentId,
          internalAmountPaise: intAmountPaise,
          gatewayAmountPaise: gAmountPaise,
          reconciliationStatus: 'MISMATCH',
          discrepancyType: 'CURRENCY_MISMATCH',
          discrepancyDetails: `Currency mismatch: Internal '${intCurrency}' vs Gateway '${gCurrency}'`,
          adminUserId,
        });
        results.discrepancyCount++;
        results.records.push(rec);
        continue;
      }

      // Exact Match!
      const rec = await this._recordDiscrepancy({
        reconciliationType: 'GATEWAY_BATCH',
        gatewayProvider: providerName,
        periodStart,
        periodEnd,
        internalPaymentId: matchingInternal._id,
        orderId: order?._id,
        gatewayPaymentId: gPaymentId,
        internalAmountPaise: intAmountPaise,
        gatewayAmountPaise: gAmountPaise,
        differencePaise: 0,
        reconciliationStatus: 'MATCHED',
        discrepancyType: 'NONE',
        discrepancyDetails: 'Transaction matched perfectly with gateway settlement',
        adminUserId,
      });
      matchingInternal.reconciliationStatus = 'MATCHED';
      matchingInternal.reconciledAt = new Date();
      await matchingInternal.save();

      results.matchedCount++;
      results.records.push(rec);
    }

    // 4. Check for Internal PAID payments missing in Gateway settlement
    for (const intPay of internalPayments) {
      if (
        intPay.status === 'PAID' &&
        intPay.gatewayPaymentId &&
        !matchedInternalPaymentIds.has(intPay._id.toString())
      ) {
        const rec = await this._recordDiscrepancy({
          reconciliationType: 'GATEWAY_BATCH',
          gatewayProvider: providerName,
          periodStart,
          periodEnd,
          internalPaymentId: intPay._id,
          orderId: intPay.orderId?._id || intPay.orderId,
          gatewayPaymentId: intPay.gatewayPaymentId,
          internalAmountPaise: intPay.amount,
          gatewayAmountPaise: 0,
          differencePaise: intPay.amount,
          reconciliationStatus: 'MISSING_GATEWAY_RECORD',
          discrepancyType: 'MISSING_GATEWAY_RECORD',
          discrepancyDetails: `Internal payment ${intPay._id} is marked PAID, but transaction ${intPay.gatewayPaymentId} was not found in gateway batch`,
          adminUserId,
        });
        intPay.reconciliationStatus = 'MISMATCH';
        await intPay.save();

        results.discrepancyCount++;
        results.records.push(rec);
      }
    }

    return results;
  }

  /**
   * 2. Reconcile Refunds (Internal vs Gateway Refunds)
   */
  static async reconcileRefunds({
    startDate,
    endDate,
    gatewayRefunds = [],
    adminUserId = null,
  }) {
    const periodStart = startDate ? new Date(startDate) : new Date(Date.now() - 24 * 60 * 60 * 1000);
    const periodEnd = endDate ? new Date(endDate) : new Date();

    const internalRefunds = await MinuteManRefund.find({
      refundMethod: 'RAZORPAY',
      createdAt: { $gte: periodStart, $lte: periodEnd },
    });

    const results = {
      totalInternalRefunds: internalRefunds.length,
      totalGatewayRefunds: gatewayRefunds.length,
      matchedCount: 0,
      discrepancyCount: 0,
      records: [],
    };

    const matchedRefundIds = new Set();

    for (const gRef of gatewayRefunds) {
      const gRefId = gRef.id;
      const gAmount = Number(gRef.amount || 0);

      const matchingInternal = internalRefunds.find(
        (r) => r.gatewayRefundId && r.gatewayRefundId === gRefId
      );

      if (!matchingInternal) {
        // Refund at gateway not found internally
        const rec = await this._recordDiscrepancy({
          reconciliationType: 'REFUND_AUDIT',
          periodStart,
          periodEnd,
          gatewayRefundId: gRefId,
          gatewayAmountPaise: gAmount,
          reconciliationStatus: 'REFUND_MISMATCH',
          discrepancyType: 'REFUND_MISMATCH',
          discrepancyDetails: `Gateway refund ${gRefId} (₹${(gAmount / 100).toFixed(2)}) is missing from internal MinuteManRefund records`,
          adminUserId,
        });
        results.discrepancyCount++;
        results.records.push(rec);
        continue;
      }

      matchedRefundIds.add(matchingInternal._id.toString());
      const intAmount = Number(matchingInternal.amountPaise);

      if (intAmount !== gAmount) {
        const diff = Math.abs(gAmount - intAmount);
        const rec = await this._recordDiscrepancy({
          reconciliationType: 'REFUND_AUDIT',
          periodStart,
          periodEnd,
          internalRefundId: matchingInternal._id,
          gatewayRefundId: gRefId,
          internalAmountPaise: intAmount,
          gatewayAmountPaise: gAmount,
          differencePaise: diff,
          reconciliationStatus: 'REFUND_MISMATCH',
          discrepancyType: 'REFUND_MISMATCH',
          discrepancyDetails: `Refund amount mismatch: Internal ₹${(intAmount / 100).toFixed(2)} vs Gateway ₹${(gAmount / 100).toFixed(2)}`,
          adminUserId,
        });
        results.discrepancyCount++;
        results.records.push(rec);
      } else {
        const rec = await this._recordDiscrepancy({
          reconciliationType: 'REFUND_AUDIT',
          periodStart,
          periodEnd,
          internalRefundId: matchingInternal._id,
          gatewayRefundId: gRefId,
          internalAmountPaise: intAmount,
          gatewayAmountPaise: gAmount,
          differencePaise: 0,
          reconciliationStatus: 'MATCHED',
          discrepancyType: 'NONE',
          discrepancyDetails: 'Refund successfully matched with gateway settlement',
          adminUserId,
        });
        results.matchedCount++;
        results.records.push(rec);
      }
    }

    // Check for internal processed refunds missing at gateway
    for (const intRef of internalRefunds) {
      if (intRef.refundStatus === 'PROCESSED' && !matchedRefundIds.has(intRef._id.toString())) {
        const rec = await this._recordDiscrepancy({
          reconciliationType: 'REFUND_AUDIT',
          periodStart,
          periodEnd,
          internalRefundId: intRef._id,
          gatewayRefundId: intRef.gatewayRefundId || null,
          internalAmountPaise: intRef.amountPaise,
          gatewayAmountPaise: 0,
          differencePaise: intRef.amountPaise,
          reconciliationStatus: 'REFUND_MISMATCH',
          discrepancyType: 'REFUND_MISMATCH',
          discrepancyDetails: `Internal refund ${intRef.refundId} is marked PROCESSED, but not found in gateway refund batch`,
          adminUserId,
        });
        results.discrepancyCount++;
        results.records.push(rec);
      }
    }

    return results;
  }

  /**
   * 3. Reconcile Offline Collections (Cash & UPI Direct)
   * Dedicated workflow for residential hostel collections:
   * Compares Order Total, Partner-Submitted Collection, and Student Confirmation Status.
   */
  static async reconcileOfflineCollections({
    startDate,
    endDate,
    adminUserId = null,
  }) {
    const periodStart = startDate ? new Date(startDate) : new Date(Date.now() - 24 * 60 * 60 * 1000);
    const periodEnd = endDate ? new Date(endDate) : new Date();

    const collections = await MinuteManCollection.find({
      createdAt: { $gte: periodStart, $lte: periodEnd },
    }).populate('orderId');

    const results = {
      periodStart,
      periodEnd,
      totalCollections: collections.length,
      matchedCount: 0,
      discrepancyCount: 0,
      records: [],
    };

    for (const coll of collections) {
      const order = coll.orderId;
      if (!order) continue;

      const expectedAmount = Number(order.total);
      const submittedAmount = Number(coll.amountPaise);

      // Check 1: Disputed collection
      if (coll.collectionStatus === 'DISPUTED') {
        const rec = await this._recordDiscrepancy({
          reconciliationType: 'COLLECTION_AUDIT',
          gatewayProvider: 'OFFLINE_COLLECTION',
          periodStart,
          periodEnd,
          orderId: order._id,
          collectionId: coll._id,
          internalAmountPaise: submittedAmount,
          gatewayAmountPaise: expectedAmount,
          differencePaise: 0,
          reconciliationStatus: 'REQUIRES_REVIEW',
          discrepancyType: 'DISPUTED_COLLECTION',
          discrepancyDetails: `Student disputed handover collection (${coll.collectionMethod}): ${coll.disputeNotes || 'No notes'}`,
          adminUserId,
        });
        results.discrepancyCount++;
        results.records.push(rec);
        continue;
      }

      // Check 2: Amount Mismatch between collection and order total
      if (submittedAmount !== expectedAmount) {
        const diff = Math.abs(expectedAmount - submittedAmount);
        const rec = await this._recordDiscrepancy({
          reconciliationType: 'COLLECTION_AUDIT',
          gatewayProvider: 'OFFLINE_COLLECTION',
          periodStart,
          periodEnd,
          orderId: order._id,
          collectionId: coll._id,
          internalAmountPaise: submittedAmount,
          gatewayAmountPaise: expectedAmount,
          differencePaise: diff,
          reconciliationStatus: 'MISMATCH',
          discrepancyType: 'COLLECTION_MISMATCH',
          discrepancyDetails: `Collection amount ₹${(submittedAmount / 100).toFixed(2)} does not match order total ₹${(expectedAmount / 100).toFixed(2)}`,
          adminUserId,
        });
        results.discrepancyCount++;
        results.records.push(rec);
        continue;
      }

      // Check 3: Confirmed collection match
      if (coll.collectionStatus === 'CONFIRMED') {
        const rec = await this._recordDiscrepancy({
          reconciliationType: 'COLLECTION_AUDIT',
          gatewayProvider: 'OFFLINE_COLLECTION',
          periodStart,
          periodEnd,
          orderId: order._id,
          collectionId: coll._id,
          internalAmountPaise: submittedAmount,
          gatewayAmountPaise: expectedAmount,
          differencePaise: 0,
          reconciliationStatus: 'MATCHED',
          discrepancyType: 'NONE',
          discrepancyDetails: `Offline ${coll.collectionMethod} collection verified and matched with order total`,
          adminUserId,
        });
        results.matchedCount++;
        results.records.push(rec);
      }
    }

    return results;
  }

  /**
   * 4. Master Admin Resolves Discrepancy
   */
  static async resolveDiscrepancy({
    reconciliationId,
    adminUserId,
    resolutionNotes = '',
    resolutionStatus = 'RESOLVED',
  }) {
    if (!adminUserId) {
      const err = new Error('Unauthorized: Master Admin user ID is required');
      err.statusCode = 403;
      throw err;
    }

    const rec = typeof reconciliationId === 'string' && reconciliationId.startsWith('MM-REC')
      ? await MinuteManReconciliation.findOne({ reconciliationId })
      : await MinuteManReconciliation.findById(reconciliationId);

    if (!rec) {
      const err = new Error('Reconciliation record not found');
      err.statusCode = 404;
      throw err;
    }

    const prev = rec.reconciliationStatus;
    rec.reconciliationStatus = resolutionStatus;
    rec.resolutionNotes = resolutionNotes ? String(resolutionNotes).trim() : 'Resolved by Master Admin';
    rec.resolvedBy = adminUserId;
    rec.resolvedAt = new Date();

    if (!rec.statusHistory) rec.statusHistory = [];
    rec.statusHistory.push({
      status: resolutionStatus,
      previousStatus: prev,
      changedAt: new Date(),
      changedBy: adminUserId,
      notes: rec.resolutionNotes,
    });

    await rec.save();

    // If linked to payment, update payment reconciliationStatus
    if (rec.internalPaymentId) {
      const payment = await MinuteManPayment.findById(rec.internalPaymentId);
      if (payment) {
        payment.reconciliationStatus = resolutionStatus;
        payment.reconciliationNotes = rec.resolutionNotes;
        payment.reconciledAt = new Date();
        await payment.save();
      }
    }

    return {
      success: true,
      record: rec,
      message: `Reconciliation discrepancy ${rec.reconciliationId} marked as ${resolutionStatus}.`,
    };
  }

  /**
   * 5. Get Reconciliation Summary
   */
  static async getReconciliationSummary({ periodStart, periodEnd }) {
    const filter = {};
    if (periodStart && periodEnd) {
      filter.periodStart = { $gte: new Date(periodStart) };
      filter.periodEnd = { $lte: new Date(periodEnd) };
    }

    const records = await MinuteManReconciliation.find(filter);

    const summary = {
      totalRuns: records.length,
      matched: records.filter((r) => r.reconciliationStatus === 'MATCHED').length,
      mismatches: records.filter((r) => r.reconciliationStatus === 'MISMATCH').length,
      missingInternal: records.filter((r) => r.reconciliationStatus === 'MISSING_INTERNAL_RECORD').length,
      missingGateway: records.filter((r) => r.reconciliationStatus === 'MISSING_GATEWAY_RECORD').length,
      postCancellation: records.filter((r) => r.reconciliationStatus === 'POST_CANCELLATION_CAPTURE').length,
      duplicateGateway: records.filter((r) => r.reconciliationStatus === 'DUPLICATE_GATEWAY_TRANSACTION').length,
      requiresReview: records.filter((r) => r.reconciliationStatus === 'REQUIRES_REVIEW').length,
      resolved: records.filter((r) => r.reconciliationStatus === 'RESOLVED').length,
    };

    return {
      success: true,
      summary,
    };
  }

  /**
   * 6. Reconcile Uncertain In-Flight Refunds
   * Audits refunds in PROCESSING due to earlier network/gateway timeouts.
   * Confirms whether the gateway actually executed the refund and updates records safely.
   */
  static async reconcileUncertainRefunds({
    gatewayRefunds = [],
    adminUserId = null,
  }) {
    const MinuteManRefund = require('../../../models/minuteman/MinuteManRefund');
    const RefundService = require('./refundService');

    const uncertainRefunds = await MinuteManRefund.find({
      refundStatus: 'PROCESSING',
    });

    const results = {
      totalUncertain: uncertainRefunds.length,
      resolvedCount: 0,
      stillPendingCount: 0,
      records: [],
    };

    for (const ref of uncertainRefunds) {
      const matchedGatewayRefund = gatewayRefunds.find(
        (g) =>
          (ref.gatewayRefundId && g.id === ref.gatewayRefundId) ||
          (g.notes && g.notes.refundId === ref.refundId) ||
          (g.paymentId && ref.gatewayPaymentId && g.paymentId === ref.gatewayPaymentId && Number(g.amount) === Number(ref.amountPaise))
      );

      if (matchedGatewayRefund) {
        const resolveRes = await RefundService.reconcileRefundStatus({
          refundId: ref._id,
          gatewayRefundResult: matchedGatewayRefund,
        });

        const rec = await this._recordDiscrepancy({
          reconciliationType: 'REFUND_AUDIT',
          periodStart: ref.createdAt,
          periodEnd: new Date(),
          internalRefundId: ref._id,
          gatewayRefundId: matchedGatewayRefund.id,
          internalAmountPaise: ref.amountPaise,
          gatewayAmountPaise: Number(matchedGatewayRefund.amount || ref.amountPaise),
          reconciliationStatus: 'RESOLVED',
          discrepancyType: 'NONE',
          discrepancyDetails: `Late gateway refund success verified via reconciliation (${matchedGatewayRefund.id})`,
          adminUserId,
        });

        results.resolvedCount++;
        results.records.push({ refund: resolveRes.refund, record: rec });
      } else {
        results.stillPendingCount++;
      }
    }

    return results;
  }

  /**
   * Internal Helper: Record or update discrepancy idempotently
   * Enforces:
   * 1. Repeated runs do not create duplicate discrepancies.
   * 2. Previously RESOLVED discrepancies are preserved and not reset.
   * 3. New evidence updates existing discrepancy with audit trail.
   */
  static async _recordDiscrepancy(data) {
    const query = {
      reconciliationType: data.reconciliationType || 'GATEWAY_BATCH',
      discrepancyType: data.discrepancyType || 'NONE',
    };

    if (data.gatewayPaymentId) query.gatewayPaymentId = data.gatewayPaymentId;
    else if (data.collectionId) query.collectionId = data.collectionId;
    else if (data.internalPaymentId) query.internalPaymentId = data.internalPaymentId;
    else if (data.orderId) query.orderId = data.orderId;
    else if (data.gatewayRefundId) query.gatewayRefundId = data.gatewayRefundId;
    else if (data.internalRefundId) query.internalRefundId = data.internalRefundId;

    const existing = await MinuteManReconciliation.findOne(query);

    if (existing) {
      // PRESERVATION OF RESOLVED DISCREPANCIES:
      // Previously resolved records must NEVER be silently reset to unresolved!
      if (existing.reconciliationStatus === 'RESOLVED') {
        return existing;
      }

      // Update existing record with latest evidence and audit history
      existing.differencePaise = data.differencePaise !== undefined ? data.differencePaise : existing.differencePaise;
      existing.discrepancyDetails = data.discrepancyDetails || existing.discrepancyDetails;
      existing.periodEnd = data.periodEnd || existing.periodEnd;
      if (!existing.statusHistory) existing.statusHistory = [];
      existing.statusHistory.push({
        status: existing.reconciliationStatus,
        previousStatus: existing.reconciliationStatus,
        changedAt: new Date(),
        changedBy: data.adminUserId || null,
        notes: `Reconciliation re-run updated evidence: ${data.discrepancyDetails || 'No additional details'}`,
      });
      await existing.save();
      return existing;
    }

    const recId = `MM-REC-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const record = await MinuteManReconciliation.create({
      reconciliationId: recId,
      reconciliationType: data.reconciliationType || 'GATEWAY_BATCH',
      gatewayProvider: data.gatewayProvider || 'RAZORPAY',
      periodStart: data.periodStart,
      periodEnd: data.periodEnd,
      internalPaymentId: data.internalPaymentId || null,
      orderId: data.orderId || null,
      collectionId: data.collectionId || null,
      gatewayPaymentId: data.gatewayPaymentId || null,
      gatewayOrderId: data.gatewayOrderId || null,
      internalRefundId: data.internalRefundId || null,
      gatewayRefundId: data.gatewayRefundId || null,
      internalAmountPaise: data.internalAmountPaise || 0,
      gatewayAmountPaise: data.gatewayAmountPaise || 0,
      differencePaise: data.differencePaise || 0,
      currency: data.currency || 'INR',
      reconciliationStatus: data.reconciliationStatus || 'MATCHED',
      discrepancyType: data.discrepancyType || 'NONE',
      discrepancyDetails: data.discrepancyDetails || '',
      statusHistory: [
        {
          status: data.reconciliationStatus || 'MATCHED',
          previousStatus: null,
          changedAt: new Date(),
          changedBy: data.adminUserId || null,
          notes: data.discrepancyDetails || '',
        },
      ],
    });

    return record;
  }
}

module.exports = PaymentReconciliationService;
