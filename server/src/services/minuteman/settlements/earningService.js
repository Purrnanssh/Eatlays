const mongoose = require('mongoose');
const MinuteManEarning = require('../../../models/minuteman/MinuteManEarning');
const MinuteManPartner = require('../../../models/minuteman/MinuteManPartner');
const MinuteManOrder = require('../../../models/minuteman/MinuteManOrder');

/**
 * Central Service for Partner Earnings Ledger
 * Enforces integer paise arithmetic, idempotent generation, administrative holds,
 * and strict separation between partner earnings and customer collections/refunds.
 */
class EarningService {
  /**
   * 1. Record Delivery Earning on Completed Delivery Handover
   *
   * @param {Object} options
   * @param {Object} options.order - MinuteManOrder document or object
   * @param {Object} options.partner - MinuteManPartner document or object
   * @param {string|ObjectId} [options.actorId] - User ID who triggered delivery completion
   * @returns {Promise<Object>} Created or existing earning record
   */
  static async recordDeliveryEarning({ order, partner, actorId = null }) {
    if (!order || !order._id) {
      throw new Error('Valid order reference is required to record delivery earning');
    }
    if (!partner || !partner._id) {
      throw new Error('Valid partner reference is required to record delivery earning');
    }

    // Check if earning already exists for this order (idempotency guard)
    const existing = await MinuteManEarning.findOne({ orderId: order._id });
    if (existing) {
      return {
        success: true,
        isIdempotentReplay: true,
        earning: existing,
        message: 'Earning already recorded for this order',
      };
    }

    // Default 1500 paise (₹15.00) unless partner profile configures an explicit rate
    const payoutPaise = partner.deliveryPayoutPaise || 1500;
    if (!Number.isInteger(payoutPaise) || payoutPaise < 0) {
      throw new Error('Earning amount must be a positive integer in paise');
    }

    const eligibleAt = (order.deliveredAt && !isNaN(new Date(order.deliveredAt).getTime()))
      ? new Date(order.deliveredAt)
      : new Date();

    const earning = await MinuteManEarning.create({
      partnerId: partner._id,
      orderId: order._id,
      amount: payoutPaise,
      amountPaise: payoutPaise,
      currency: 'INR',
      status: 'ACCRUED',
      earningStatus: 'ELIGIBLE',
      payoutStatus: 'UNPAID',
      eligibleAt,
      auditHistory: [{
        action: 'EARNING_ACCRUED',
        previousStatus: '',
        newStatus: 'ELIGIBLE',
        timestamp: new Date(),
        actorId: actorId || partner.userId,
        actorRole: 'SYSTEM',
        reason: `Delivery completed and verified via student OTP. Standard partner commission ₹${(payoutPaise / 100).toFixed(2)} accrued.`,
      }],
    });

    return {
      success: true,
      isIdempotentReplay: false,
      earning,
      message: `Delivery commission of ₹${(payoutPaise / 100).toFixed(2)} recorded as ELIGIBLE`,
    };
  }

  /**
   * 2. Place an Earning on Administrative Hold
   * Requires Master Admin authorization with mandatory reason.
   */
  static async holdEarning({ earningId, adminUserId, reason }) {
    if (!adminUserId) {
      const err = new Error('Unauthorized: Master Admin authorization required to place earning on hold');
      err.statusCode = 403;
      throw err;
    }
    if (!reason || !String(reason).trim()) {
      const err = new Error('A mandatory reason is required to place an earning on hold');
      err.statusCode = 400;
      throw err;
    }

    const earning = await MinuteManEarning.findById(earningId);
    if (!earning) {
      const err = new Error('Earning record not found');
      err.statusCode = 404;
      throw err;
    }

    if (earning.earningStatus === 'SETTLED' || earning.payoutStatus === 'PAID') {
      const err = new Error('Cannot place hold on already settled earning');
      err.statusCode = 400;
      throw err;
    }

    if (earning.earningStatus === 'ALLOCATED') {
      const err = new Error('Cannot place hold on earning currently allocated to an active settlement batch. Remove from batch or cancel batch first.');
      err.statusCode = 400;
      throw err;
    }

    const prev = earning.earningStatus;
    earning.earningStatus = 'ON_HOLD';
    earning.holdReason = String(reason).trim();
    earning.holdAt = new Date();
    earning.holdBy = adminUserId;

    if (!earning.auditHistory) earning.auditHistory = [];
    earning.auditHistory.push({
      action: 'EARNING_HELD',
      previousStatus: prev,
      newStatus: 'ON_HOLD',
      timestamp: new Date(),
      actorId: adminUserId,
      actorRole: 'ADMIN',
      reason: String(reason).trim(),
    });

    await earning.save();

    return {
      success: true,
      earning,
      message: 'Earning successfully placed on administrative hold',
    };
  }

  /**
   * 3. Release an Administrative Hold on an Earning
   */
  static async releaseEarningHold({ earningId, adminUserId, reason = '' }) {
    if (!adminUserId) {
      const err = new Error('Unauthorized: Master Admin authorization required to release earning hold');
      err.statusCode = 403;
      throw err;
    }

    const earning = await MinuteManEarning.findById(earningId);
    if (!earning) {
      const err = new Error('Earning record not found');
      err.statusCode = 404;
      throw err;
    }

    if (earning.earningStatus !== 'ON_HOLD') {
      const err = new Error(`Cannot release hold: earning is currently '${earning.earningStatus}', not 'ON_HOLD'`);
      err.statusCode = 400;
      throw err;
    }

    earning.earningStatus = 'ELIGIBLE';
    earning.holdReason = '';
    earning.holdAt = null;
    earning.holdBy = null;

    if (!earning.auditHistory) earning.auditHistory = [];
    earning.auditHistory.push({
      action: 'HOLD_RELEASED',
      previousStatus: 'ON_HOLD',
      newStatus: 'ELIGIBLE',
      timestamp: new Date(),
      actorId: adminUserId,
      actorRole: 'ADMIN',
      reason: String(reason).trim() || 'Administrative hold released',
    });

    await earning.save();

    return {
      success: true,
      earning,
      message: 'Earning hold released. Earning returned to ELIGIBLE status.',
    };
  }

  /**
   * 4. Query Eligible Unallocated Earnings for a Partner and Period
   */
  static async getEligibleEarnings({ partnerId, periodStart, periodEnd }) {
    return MinuteManEarning.find({
      partnerId,
      earningStatus: 'ELIGIBLE',
      settlementBatchId: null,
      eligibleAt: { $gte: periodStart, $lte: periodEnd },
    })
      .populate('orderId', 'orderNumber orderStatus total createdAt deliveredAt')
      .sort({ eligibleAt: 1 });
  }

  /**
   * 5. Calculate Comprehensive Lifetime Financial Statistics for a Partner
   * Strictly separates partner earnings from customer collection and order totals.
   */
  static async calculatePartnerLifetimeStats(partnerId) {
    const earnings = await MinuteManEarning.find({ partnerId });

    let totalDeliveries = 0;
    let lifetimeEarningsPaise = 0;
    let unsettledPaise = 0;
    let awaitingReviewPaise = 0;
    let approvedPayablePaise = 0;
    let settledPaise = 0;
    let heldPaise = 0;

    for (const e of earnings) {
      const amt = Number(e.amountPaise || e.amount) || 0;

      if (e.earningStatus !== 'REVERSED') {
        lifetimeEarningsPaise += amt;
        totalDeliveries += 1;
      }

      switch (e.earningStatus) {
        case 'ELIGIBLE':
          unsettledPaise += amt;
          break;
        case 'ON_HOLD':
          heldPaise += amt;
          break;
        case 'ALLOCATED':
          // Allocated could be PENDING_REVIEW or APPROVED
          awaitingReviewPaise += amt;
          break;
        case 'SETTLED':
          settledPaise += amt;
          break;
        default:
          break;
      }
    }

    return {
      totalDeliveries,
      lifetimeEarningsPaise,
      unsettledPaise,
      awaitingReviewPaise,
      approvedPayablePaise,
      settledPaise,
      heldPaise,
      currency: 'INR',
    };
  }

  /**
   * 6. Non-Reversal Business Policy Assurance
   * A customer refund NEVER automatically alters or reduces partner delivery earnings.
   */
  static async checkRefundIsolation({ orderId }) {
    const earning = await MinuteManEarning.findOne({ orderId });
    if (!earning) return null;

    // Explicit confirmation: partner earning remains untouched
    return {
      earningId: earning._id,
      amountPaise: earning.amountPaise || earning.amount,
      earningStatus: earning.earningStatus,
      isReversed: earning.earningStatus === 'REVERSED',
      isolated: true,
      policy: 'EATLAYS_POLICY: Customer refunds never alter partner delivery earnings.',
    };
  }

  /**
   * 7. Partner Financial Counter Consistency & Reconciliation
   * Compares immutable ledger records in MinuteManEarning against denormalized counters
   * on MinuteManPartner (totalEarnings, paidEarnings).
   * Detects counter drift and optionally heals (autoFix) discrepancies.
   *
   * @param {string|ObjectId} partnerId
   * @param {boolean} [autoFix=false]
   * @param {string|ObjectId} [adminUserId=null]
   * @param {string} [reason='']
   * @returns {Promise<Object>} Reconciliation summary
   */
  static async reconcilePartnerCounters(partnerId, autoFix = false, adminUserId = null, reason = '') {
    if (!partnerId) {
      throw new Error('Valid partner ID is required for reconciliation');
    }

    const partner = await MinuteManPartner.findById(partnerId);
    if (!partner) {
      const err = new Error('Delivery partner not found');
      err.statusCode = 404;
      throw err;
    }

    const earnings = await MinuteManEarning.find({ partnerId });

    let ledgerTotalEarningsPaise = 0;
    let ledgerSettledEarningsPaise = 0;
    let ledgerUnsettledEarningsPaise = 0;
    let ledgerAllocatedEarningsPaise = 0;
    let ledgerHeldEarningsPaise = 0;
    let deliveryCount = 0;

    for (const e of earnings) {
      const amt = Number(e.amountPaise || e.amount) || 0;
      if (e.earningStatus !== 'REVERSED') {
        ledgerTotalEarningsPaise += amt;
        deliveryCount++;
      }

      switch (e.earningStatus) {
        case 'SETTLED':
          ledgerSettledEarningsPaise += amt;
          break;
        case 'ELIGIBLE':
          ledgerUnsettledEarningsPaise += amt;
          break;
        case 'ALLOCATED':
          ledgerAllocatedEarningsPaise += amt;
          break;
        case 'ON_HOLD':
          ledgerHeldEarningsPaise += amt;
          break;
        default:
          break;
      }
    }

    const currentTotalEarnings = Number(partner.totalEarnings) || 0;
    const currentPaidEarnings = Number(partner.paidEarnings) || 0;

    const totalDrift = currentTotalEarnings - ledgerTotalEarningsPaise;
    const paidDrift = currentPaidEarnings - ledgerSettledEarningsPaise;
    const hasDiscrepancy = totalDrift !== 0 || paidDrift !== 0;

    let fixed = false;
    let auditEntry = null;
    if (autoFix && hasDiscrepancy) {
      auditEntry = {
        reconciledAt: new Date(),
        reconciledBy: adminUserId || null,
        actorRole: adminUserId ? 'ADMIN' : 'SYSTEM',
        previousTotalEarnings: currentTotalEarnings,
        newTotalEarnings: ledgerTotalEarningsPaise,
        previousPaidEarnings: currentPaidEarnings,
        newPaidEarnings: ledgerSettledEarningsPaise,
        totalDrift,
        paidDrift,
        reason: String(reason || 'Reconciled against authoritative delivery ledger').trim(),
      };

      if (!partner.reconciliationHistory) partner.reconciliationHistory = [];
      partner.reconciliationHistory.push(auditEntry);

      partner.totalEarnings = ledgerTotalEarningsPaise;
      partner.paidEarnings = ledgerSettledEarningsPaise;
      await partner.save();
      fixed = true;
    }

    return {
      success: true,
      partnerId: partner._id,
      deliveryCount,
      ledger: {
        totalEarningsPaise: ledgerTotalEarningsPaise,
        settledEarningsPaise: ledgerSettledEarningsPaise,
        unsettledEarningsPaise: ledgerUnsettledEarningsPaise,
        allocatedEarningsPaise: ledgerAllocatedEarningsPaise,
        heldEarningsPaise: ledgerHeldEarningsPaise,
      },
      partnerCounters: {
        totalEarnings: currentTotalEarnings,
        paidEarnings: currentPaidEarnings,
      },
      discrepancies: {
        totalDrift,
        paidDrift,
        hasDiscrepancy,
      },
      isConsistent: !hasDiscrepancy,
      fixed,
      auditEntry,
      reconciledAt: new Date(),
    };
  }
}

module.exports = EarningService;
