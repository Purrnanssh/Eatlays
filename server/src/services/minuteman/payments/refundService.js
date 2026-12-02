const mongoose = require('mongoose');
const MinuteManRefund = require('../../../models/minuteman/MinuteManRefund');
const MinuteManPayment = require('../../../models/minuteman/MinuteManPayment');
const MinuteManOrder = require('../../../models/minuteman/MinuteManOrder');
const MinuteManCollection = require('../../../models/minuteman/MinuteManCollection');
const MinuteManPartner = require('../../../models/minuteman/MinuteManPartner');
const GatewayFactory = require('./gateways/gatewayFactory');
const { PaymentStateMachine } = require('./paymentStateMachine');
const socketService = require('../socketService');

/**
 * EatLays Minute Man - Central Refund Management Service (Audited & Hardened)
 * Supports full and partial refunds for Prepaid Razorpay and Pay-after-Delivery (Cash/UPI) orders.
 * Enforces atomic database reservations, uncertain gateway outcome protection, and ledger separation.
 */
class RefundService {
  /**
   * 1. Calculate Remaining Refundable Balance
   * Available balance = Eligible original source amount - Processed refunds - Active refund reservations
   */
  static async calculateRefundableBalance(param) {
    let paymentId = null;
    let collectionId = null;
    let orderId = null;

    if (param) {
      if (
        typeof param === 'string' ||
        param._bsontype === 'ObjectId' ||
        param instanceof mongoose.Types.ObjectId ||
        (typeof param === 'object' && !param.paymentId && !param.collectionId && !param.orderId)
      ) {
        paymentId = param;
      } else if (typeof param === 'object') {
        paymentId = param.paymentId || null;
        collectionId = param.collectionId || null;
        orderId = param.orderId || null;
      }
    }

    let payment = null;
    let collection = null;

    if (paymentId) {
      payment = await MinuteManPayment.findById(paymentId);
    }
    if (collectionId) {
      collection = await MinuteManCollection.findById(collectionId);
    }
    if (!payment && !collection && orderId) {
      payment = await MinuteManPayment.findOne({ orderId });
      collection = await MinuteManCollection.findOne({ orderId, collectionStatus: 'CONFIRMED' });
    }

    if (!payment && !collection) {
      const err = new Error('No confirmed payment or collection record found to calculate balance');
      err.statusCode = 404;
      throw err;
    }

    // If Offline Collection (Cash / Direct UPI)
    if (collection && (!payment || payment.paymentMode === 'PAY_AFTER_DELIVERY')) {
      const totalEligiblePaise = Number(collection.amountPaise);
      const refundedPaise = Number(collection.amountRefundedPaise || 0);
      const reservedPaise = Number(collection.amountRefundReservedPaise || 0);

      // Verify active in-flight refunds in DB for safety
      const activeRefunds = await MinuteManRefund.find({
        collectionId: collection._id,
        refundStatus: { $in: ['PROCESSED', 'APPROVED', 'PROCESSING', 'REQUESTED', 'PENDING_APPROVAL'] },
      });

      let sumProcessed = 0;
      let sumReserved = 0;
      for (const r of activeRefunds) {
        if (r.refundStatus === 'PROCESSED') sumProcessed += Number(r.amountPaise);
        else sumReserved += Number(r.amountPaise);
      }

      const effectiveProcessed = Math.max(refundedPaise, sumProcessed);
      const effectiveReserved = Math.max(reservedPaise, sumReserved);
      const availableRefundablePaise = Math.max(0, totalEligiblePaise - (effectiveProcessed + effectiveReserved));

      return {
        sourceType: 'COLLECTION',
        collectionId: collection._id,
        paymentId: payment ? payment._id : null,
        totalPaidPaise: totalEligiblePaise,
        processedPaise: effectiveProcessed,
        reservedPaise: effectiveReserved,
        availableRefundablePaise,
        currency: collection.currency || 'INR',
      };
    }

    // Prepaid Payment (Razorpay / Mock)
    const totalPaidPaise = Number(payment.amount);
    const refundedPaise = Number(payment.amountRefundedPaise || 0);
    const reservedPaise = Number(payment.amountRefundReservedPaise || 0);

    const activeRefunds = await MinuteManRefund.find({
      paymentId: payment._id,
      refundStatus: { $in: ['PROCESSED', 'APPROVED', 'PROCESSING', 'REQUESTED', 'PENDING_APPROVAL'] },
    });

    let sumProcessed = 0;
    let sumReserved = 0;
    for (const r of activeRefunds) {
      if (r.refundStatus === 'PROCESSED') sumProcessed += Number(r.amountPaise);
      else sumReserved += Number(r.amountPaise);
    }

    const effectiveProcessed = Math.max(refundedPaise, sumProcessed);
    const effectiveReserved = Math.max(reservedPaise, sumReserved);
    const availableRefundablePaise = Math.max(0, totalPaidPaise - (effectiveProcessed + effectiveReserved));

    return {
      sourceType: 'PAYMENT',
      paymentId: payment._id,
      collectionId: collection ? collection._id : null,
      totalPaidPaise,
      processedPaise: effectiveProcessed,
      reservedPaise: effectiveReserved,
      availableRefundablePaise,
      currency: payment.currency || 'INR',
    };
  }

  /**
   * 2. Validate Refund Eligibility
   */
  static async validateRefundEligibility({ orderId, paymentId, collectionId, amountPaise }) {
    let payment = null;
    let collection = null;

    if (collectionId) {
      collection = await MinuteManCollection.findById(collectionId);
    }
    if (paymentId) {
      payment = await MinuteManPayment.findById(paymentId);
    } else if (orderId) {
      payment = await MinuteManPayment.findOne({ orderId });
      if (!collection) {
        collection = await MinuteManCollection.findOne({ orderId });
      }
    }

    // For Pay-after-Delivery orders: can validate against confirmed collection
    if (collection && (!payment || payment.paymentMode === 'PAY_AFTER_DELIVERY')) {
      if (collection.collectionStatus === 'DISPUTED') {
        const err = new Error('Cannot refund order with a DISPUTED collection. Dispute must be resolved first.');
        err.statusCode = 400;
        throw err;
      }
      if (collection.collectionStatus !== 'CONFIRMED') {
        const err = new Error('Cannot refund pay-after-delivery collection that is not CONFIRMED.');
        err.statusCode = 400;
        throw err;
      }

      if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
        const err = new Error('Refund amount must be a positive integer in paise');
        err.statusCode = 400;
        throw err;
      }

      if (amountPaise > collection.amountPaise) {
        const err = new Error(
          `Refund amount (₹${(amountPaise / 100).toFixed(2)}) cannot exceed original collection (₹${(collection.amountPaise / 100).toFixed(2)})`
        );
        err.statusCode = 400;
        throw err;
      }

      const balance = await this.calculateRefundableBalance({ collectionId: collection._id, paymentId: payment?._id });
      if (amountPaise > balance.availableRefundablePaise) {
        const err = new Error(
          `Refund amount (₹${(amountPaise / 100).toFixed(2)}) exceeds available refundable balance (₹${(balance.availableRefundablePaise / 100).toFixed(2)}). Already refunded: ₹${(balance.processedPaise / 100).toFixed(2)}, in-flight/reserved: ₹${(balance.reservedPaise / 100).toFixed(2)}`
        );
        err.statusCode = 400;
        throw err;
      }

      return { eligible: true, collection, payment, balance };
    }

    if (!payment) {
      const err = new Error('Cannot issue refund: Payment record not found');
      err.statusCode = 404;
      throw err;
    }

    // Must be in a paid/partially refunded state
    const eligiblePaymentStates = ['PAID', 'PARTIALLY_REFUNDED', 'VERIFIED'];
    if (!eligiblePaymentStates.includes(payment.status)) {
      const err = new Error(
        `Cannot refund payment in status '${payment.status}'. Only confirmed paid payments can be refunded.`
      );
      err.statusCode = 400;
      throw err;
    }

    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      const err = new Error('Refund amount must be a positive integer in paise');
      err.statusCode = 400;
      throw err;
    }

    if (amountPaise > payment.amount) {
      const err = new Error(
        `Refund amount (₹${(amountPaise / 100).toFixed(2)}) cannot exceed original payment (₹${(payment.amount / 100).toFixed(2)})`
      );
      err.statusCode = 400;
      throw err;
    }

    const balance = await this.calculateRefundableBalance({ paymentId: payment._id });
    if (amountPaise > balance.availableRefundablePaise) {
      const err = new Error(
        `Refund amount (₹${(amountPaise / 100).toFixed(2)}) exceeds available refundable balance (₹${(balance.availableRefundablePaise / 100).toFixed(2)}). Already refunded: ₹${(balance.processedPaise / 100).toFixed(2)}, in-flight/reserved: ₹${(balance.reservedPaise / 100).toFixed(2)}`
      );
      err.statusCode = 400;
      throw err;
    }

    return { eligible: true, payment, balance };
  }

  /**
   * 3. Request a Refund (Atomic Reservation)
   */
  static async requestRefund({
    orderId,
    paymentId,
    collectionId = null,
    amountPaise,
    reason = 'Customer requested refund',
    idempotencyKey = null,
    initiatedBy,
    initiatedByRole = 'STUDENT',
  }) {
    // 1. Idempotency check: replay if key already exists
    if (idempotencyKey) {
      const existingRefund = await MinuteManRefund.findOne({ idempotencyKey });
      if (existingRefund) {
        return {
          success: true,
          isIdempotentReplay: true,
          refund: existingRefund,
          message: 'Refund request already submitted (idempotent replay)',
        };
      }
    }

    // 2. Validate eligibility
    const { payment, collection, balance } = await this.validateRefundEligibility({
      orderId,
      paymentId,
      collectionId,
      amountPaise,
    });

    // 3. Security: Student ownership check
    const order = await MinuteManOrder.findById(payment ? payment.orderId : collection.orderId);
    if (!order) {
      const err = new Error('Associated order not found');
      err.statusCode = 404;
      throw err;
    }

    if (initiatedByRole === 'STUDENT') {
      const studentOwnerId = payment?.studentId || collection?.studentId || order?.studentId;
      if (studentOwnerId && studentOwnerId.toString() !== initiatedBy.toString()) {
        const err = new Error('Unauthorized: You can only request refunds for your own orders');
        err.statusCode = 403;
        throw err;
      }
    }

    // 4. ATOMIC DATABASE RESERVATION:
    // Reserves refundable balance in the database document using atomic conditional operations
    await this._atomicReserve({ payment, collection, amountPaise });

    // 5. Determine refund method
    let refundMethod = 'MANUAL';
    let gatewayProvider = 'NONE';
    if (payment && payment.paymentMode === 'PREPAID') {
      refundMethod = payment.gatewayProvider === 'MOCK' ? 'RAZORPAY' : (payment.gatewayProvider || 'RAZORPAY');
      gatewayProvider = payment.gatewayProvider || 'RAZORPAY';
    } else if (collection || (payment && payment.paymentMode === 'PAY_AFTER_DELIVERY')) {
      const collMethod = collection?.collectionMethod || payment?.collectionMethod;
      refundMethod = collMethod === 'CASH' ? 'CASH' : 'UPI_DIRECT';
      gatewayProvider = 'NONE';
    }

    const refundIdStr = `MM-RFND-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    let refund;
    try {
      refund = await MinuteManRefund.create({
        refundId: refundIdStr,
        orderId: order._id,
        paymentId: payment ? payment._id : null,
        collectionId: collection ? collection._id : null,
        studentId: order.studentId,
        amountPaise,
        currency: payment?.currency || collection?.currency || 'INR',
        refundMethod,
        refundReason: reason,
        refundStatus: 'PENDING_APPROVAL',
        gatewayProvider,
        gatewayPaymentId: payment?.gatewayPaymentId || null,
        idempotencyKey: idempotencyKey || null,
        initiatedBy,
        initiatedByRole,
        statusHistory: [
          {
            status: 'PENDING_APPROVAL',
            previousStatus: 'REQUESTED',
            changedAt: new Date(),
            changedBy: initiatedBy,
            role: initiatedByRole,
            reason: `Refund requested: ${reason}`,
          },
        ],
      });
    } catch (createErr) {
      // Rollback atomic reservation if create failed
      await this._atomicRelease({ payment, collection, amountPaise });

      if (createErr.code === 11000 && idempotencyKey) {
        const replay = await MinuteManRefund.findOne({ idempotencyKey });
        if (replay) {
          return {
            success: true,
            isIdempotentReplay: true,
            refund: replay,
            message: 'Refund request already recorded (concurrent replay)',
          };
        }
      }
      throw createErr;
    }

    // Emit Socket Notifications
    socketService.sendToAdmin('refund:requested', {
      refundId: refund.refundId,
      orderId: order._id,
      orderNumber: order.orderNumber,
      amountPaise,
      amountRupees: (amountPaise / 100).toFixed(2),
      refundMethod,
      requestedAt: refund.createdAt,
    });

    socketService.sendToUser(order.studentId, 'refund:requested', {
      refundId: refund.refundId,
      orderId: order._id,
      amountPaise,
      amountRupees: (amountPaise / 100).toFixed(2),
      status: 'PENDING_APPROVAL',
    });

    return {
      success: true,
      isIdempotentReplay: false,
      refund,
      message: `Refund of ₹${(amountPaise / 100).toFixed(2)} requested and submitted for admin approval.`,
    };
  }

  /**
   * 4. Master Admin Approves Refund
   */
  static async approveRefund({ refundId, adminUserId, approvalNotes = '' }) {
    if (!adminUserId) {
      const err = new Error('Unauthorized: Admin user ID is required');
      err.statusCode = 403;
      throw err;
    }

    // Security check: delivery partners cannot approve refunds
    const partner = await MinuteManPartner.findOne({ userId: adminUserId });
    if (partner) {
      const err = new Error('Unauthorized: Delivery partners cannot approve or process customer refunds');
      err.statusCode = 403;
      throw err;
    }

    const refund = typeof refundId === 'string' && refundId.startsWith('MM-RFND')
      ? await MinuteManRefund.findOne({ refundId })
      : await MinuteManRefund.findById(refundId);

    if (!refund) {
      const err = new Error('Refund record not found');
      err.statusCode = 404;
      throw err;
    }

    if (!['REQUESTED', 'PENDING_APPROVAL'].includes(refund.refundStatus)) {
      const err = new Error(
        `Cannot approve refund in status '${refund.refundStatus}'. Must be in REQUESTED or PENDING_APPROVAL.`
      );
      err.statusCode = 400;
      throw err;
    }

    const prev = refund.refundStatus;
    refund.refundStatus = 'APPROVED';
    refund.approvedBy = adminUserId;
    refund.approvedAt = new Date();
    refund.approvalNotes = approvalNotes ? String(approvalNotes).trim() : 'Approved by Master Admin';

    if (!refund.statusHistory) refund.statusHistory = [];
    refund.statusHistory.push({
      status: 'APPROVED',
      previousStatus: prev,
      changedAt: new Date(),
      changedBy: adminUserId,
      role: 'ADMIN',
      reason: refund.approvalNotes,
    });

    await refund.save();

    socketService.sendToUser(refund.studentId, 'refund:approved', {
      refundId: refund.refundId,
      orderId: refund.orderId,
      amountPaise: refund.amountPaise,
      approvedAt: refund.approvedAt,
    });

    return {
      success: true,
      refund,
      message: 'Refund approved by Master Admin. Ready for gateway or manual processing.',
    };
  }

  /**
   * 5. Master Admin Rejects Refund (Releases Atomic Reservation)
   */
  static async rejectRefund({ refundId, adminUserId, rejectionReason = '' }) {
    if (!adminUserId) {
      const err = new Error('Unauthorized: Admin user ID is required');
      err.statusCode = 403;
      throw err;
    }

    const partner = await MinuteManPartner.findOne({ userId: adminUserId });
    if (partner) {
      const err = new Error('Unauthorized: Delivery partners cannot reject customer refunds');
      err.statusCode = 403;
      throw err;
    }

    const refund = typeof refundId === 'string' && refundId.startsWith('MM-RFND')
      ? await MinuteManRefund.findOne({ refundId })
      : await MinuteManRefund.findById(refundId);

    if (!refund) {
      const err = new Error('Refund record not found');
      err.statusCode = 404;
      throw err;
    }

    if (['PROCESSED', 'REJECTED', 'CANCELLED'].includes(refund.refundStatus)) {
      const err = new Error(`Cannot reject refund already in '${refund.refundStatus}' state`);
      err.statusCode = 400;
      throw err;
    }

    const prev = refund.refundStatus;
    refund.refundStatus = 'REJECTED';
    refund.rejectedBy = adminUserId;
    refund.rejectionReason = rejectionReason ? String(rejectionReason).trim() : 'Rejected by Master Admin';

    if (!refund.statusHistory) refund.statusHistory = [];
    refund.statusHistory.push({
      status: 'REJECTED',
      previousStatus: prev,
      changedAt: new Date(),
      changedBy: adminUserId,
      role: 'ADMIN',
      reason: refund.rejectionReason,
    });

    await refund.save();

    // Release atomic reservation
    await this._atomicReleaseForRefund(refund);

    socketService.sendToUser(refund.studentId, 'refund:rejected', {
      refundId: refund.refundId,
      orderId: refund.orderId,
      amountPaise: refund.amountPaise,
      rejectionReason: refund.rejectionReason,
    });

    return {
      success: true,
      refund,
      message: 'Refund rejected by Master Admin. Reserved balance released.',
    };
  }

  /**
   * 6. Process Prepaid Gateway Refund with Uncertain Outcome Protection
   */
  static async processGatewayRefund({ refundId, adminUserId, gatewayOverride = null }) {
    const refund = typeof refundId === 'string' && refundId.startsWith('MM-RFND')
      ? await MinuteManRefund.findOne({ refundId })
      : await MinuteManRefund.findById(refundId);

    if (!refund) {
      const err = new Error('Refund record not found');
      err.statusCode = 404;
      throw err;
    }

    // Idempotency: if already processed, return safely without double executing
    if (refund.refundStatus === 'PROCESSED') {
      return {
        success: true,
        isIdempotentReplay: true,
        refund,
        message: 'Refund was already processed successfully (idempotent replay)',
      };
    }

    // Must be APPROVED or PROCESSING
    if (!['APPROVED', 'PROCESSING'].includes(refund.refundStatus)) {
      const err = new Error(
        `Refund cannot be processed in '${refund.refundStatus}' status. Must be APPROVED first.`
      );
      err.statusCode = 400;
      throw err;
    }

    if (['CASH', 'UPI_DIRECT'].includes(refund.refundMethod)) {
      const err = new Error(
        `Cannot dispatch gateway refund for offline '${refund.refundMethod}' collection. Use recordManualRefund instead.`
      );
      err.statusCode = 400;
      throw err;
    }

    const payment = await MinuteManPayment.findById(refund.paymentId);
    if (!payment) {
      const err = new Error('Payment record associated with refund not found');
      err.statusCode = 404;
      throw err;
    }

    if (!payment.gatewayPaymentId) {
      const err = new Error('Cannot process gateway refund: payment has no gatewayPaymentId');
      err.statusCode = 400;
      throw err;
    }

    const gateway = gatewayOverride || GatewayFactory.getGateway();

    // Mark as PROCESSING
    refund.refundStatus = 'PROCESSING';
    refund.processedAt = new Date();
    await refund.save();

    try {
      const gatewayRes = await gateway.createRefund({
        paymentId: payment.gatewayPaymentId,
        amountPaise: refund.amountPaise,
        reason: refund.refundReason || 'Customer refund',
        notes: {
          refundId: refund.refundId,
          orderId: refund.orderId ? refund.orderId.toString() : '',
        },
      });

      refund.gatewayRefundId = gatewayRes.refundId;
      refund.gatewayProvider = gateway.getProviderName();

      if (gatewayRes.status === 'processed' || gatewayRes.success) {
        refund.refundStatus = 'PROCESSED';
        refund.completedAt = new Date();
        refund.failureReason = '';
        if (!refund.statusHistory) refund.statusHistory = [];
        refund.statusHistory.push({
          status: 'PROCESSED',
          previousStatus: 'PROCESSING',
          changedAt: new Date(),
          changedBy: adminUserId,
          role: 'SYSTEM',
          reason: `Gateway refund executed successfully (${gatewayRes.refundId})`,
        });
        await refund.save();

        // Atomically commit reservation to processed refund
        await this._atomicCommitForRefund(refund);
        await this._syncPaymentAndOrderRefund(payment, refund.amountPaise);
      } else {
        // Pending / in-flight status at gateway (e.g. inter-bank clearing)
        refund.refundStatus = 'PROCESSING';
        await refund.save();
      }

      socketService.sendToUser(refund.studentId, 'refund:processed', {
        refundId: refund.refundId,
        amountPaise: refund.amountPaise,
        gatewayRefundId: refund.gatewayRefundId,
        status: refund.refundStatus,
      });

      return {
        success: true,
        refund,
        gatewayResponse: gatewayRes,
        message: `Gateway refund processed successfully (${gatewayRes.refundId || 'PENDING'}).`,
      };
    } catch (gwErr) {
      // UNCERTAIN OUTCOME VS DEFINITIVE FAILURE DETECTION:
      const errMsg = gwErr.message || '';
      const isUncertain = /timeout|timed out|ETIMEDOUT|ESOCKETTIMEDOUT|ECONNRESET|ECONNREFUSED|ENOTFOUND|504|502|503|uncertain|network/i.test(errMsg);

      if (isUncertain) {
        // UNCERTAIN OUTCOME:
        // Do NOT mark FAILED! Do NOT release reserved balance!
        // Move refund to PROCESSING with UNCERTAIN_GATEWAY_OUTCOME flag.
        refund.refundStatus = 'PROCESSING';
        refund.failureReason = `UNCERTAIN_GATEWAY_OUTCOME: ${errMsg}`;
        if (!refund.statusHistory) refund.statusHistory = [];
        refund.statusHistory.push({
          status: 'PROCESSING',
          previousStatus: 'PROCESSING',
          changedAt: new Date(),
          changedBy: adminUserId,
          role: 'SYSTEM',
          reason: `Gateway outcome uncertain due to network/timeout error: ${errMsg}. Refundable balance remains reserved.`,
        });
        await refund.save();

        return {
          success: false,
          uncertain: true,
          refund,
          error: errMsg,
          message: `Gateway refund outcome is uncertain (${errMsg}). Refund remains in PROCESSING and balance remains protected until reconciled.`,
        };
      } else {
        // DEFINITIVE FAILURE (e.g. 400 Bad Request, invalid payment, amount rejected):
        refund.refundStatus = 'FAILED';
        refund.failureReason = errMsg;
        if (!refund.statusHistory) refund.statusHistory = [];
        refund.statusHistory.push({
          status: 'FAILED',
          previousStatus: 'PROCESSING',
          changedAt: new Date(),
          changedBy: adminUserId,
          role: 'SYSTEM',
          reason: `Gateway definitively rejected refund: ${errMsg}`,
        });
        await refund.save();

        // Release atomic reservation
        await this._atomicReleaseForRefund(refund);

        return {
          success: false,
          uncertain: false,
          refund,
          error: errMsg,
          message: `Gateway refund failed: ${errMsg}. Reserved balance released.`,
        };
      }
    }
  }

  /**
   * 7. Record Manual Pay-after-Delivery Refund (Cash or Direct UPI)
   */
  static async recordManualRefund({
    refundId,
    adminUserId,
    recipientReference = '',
    notes = '',
  }) {
    if (!adminUserId) {
      const err = new Error('Unauthorized: Master Admin authorization required for manual refunds');
      err.statusCode = 403;
      throw err;
    }

    const partner = await MinuteManPartner.findOne({ userId: adminUserId });
    if (partner) {
      const err = new Error('Unauthorized: Delivery partners cannot authorize or process refunds');
      err.statusCode = 403;
      throw err;
    }

    const refund = typeof refundId === 'string' && refundId.startsWith('MM-RFND')
      ? await MinuteManRefund.findOne({ refundId })
      : await MinuteManRefund.findById(refundId);

    if (!refund) {
      const err = new Error('Refund record not found');
      err.statusCode = 404;
      throw err;
    }

    // Idempotency
    if (refund.refundStatus === 'PROCESSED') {
      return {
        success: true,
        isIdempotentReplay: true,
        refund,
        message: 'Manual refund was already processed successfully (idempotent replay)',
      };
    }

    if (!['APPROVED', 'REQUESTED', 'PENDING_APPROVAL'].includes(refund.refundStatus)) {
      const err = new Error(
        `Cannot record manual refund in status '${refund.refundStatus}'`
      );
      err.statusCode = 400;
      throw err;
    }

    const payment = refund.paymentId ? await MinuteManPayment.findById(refund.paymentId) : null;
    const collection = refund.collectionId ? await MinuteManCollection.findById(refund.collectionId) : null;

    const prev = refund.refundStatus;
    refund.refundStatus = 'PROCESSED';
    refund.approvedBy = adminUserId;
    refund.approvedAt = refund.approvedAt || new Date();
    refund.processedAt = new Date();
    refund.completedAt = new Date();
    refund.manualRecipientConfirmation = {
      confirmed: true,
      reference: recipientReference ? String(recipientReference).trim() : 'CASH_HANDOVER_CONFIRMED',
      confirmedAt: new Date(),
      notes: notes ? String(notes).trim() : 'Manual refund confirmed by Master Admin',
    };

    if (!refund.statusHistory) refund.statusHistory = [];
    refund.statusHistory.push({
      status: 'PROCESSED',
      previousStatus: prev,
      changedAt: new Date(),
      changedBy: adminUserId,
      role: 'ADMIN',
      reason: `Manual ${refund.refundMethod} refund recorded by Master Admin: ${notes || recipientReference || 'Completed'}`,
    });

    await refund.save();

    // Commit atomic reservation
    await this._atomicCommitForRefund(refund);

    // Sync payment and order
    if (payment) {
      await this._syncPaymentAndOrderRefund(payment, refund.amountPaise);
    } else if (collection) {
      collection.amountRefundReservedPaise = Math.max(
        0,
        (Number(collection.amountRefundReservedPaise) || 0) - refund.amountPaise
      );
      collection.amountRefundedPaise = (Number(collection.amountRefundedPaise) || 0) + refund.amountPaise;
      await collection.save();

      const order = await MinuteManOrder.findById(refund.orderId);
      if (order) {
        order.paymentStatus = collection.amountRefundedPaise >= collection.amountPaise ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
        await order.save();
      }
    }

    socketService.sendToUser(refund.studentId, 'refund:processed', {
      refundId: refund.refundId,
      amountPaise: refund.amountPaise,
      method: refund.refundMethod,
      status: 'PROCESSED',
    });

    return {
      success: true,
      refund,
      message: `Manual ${refund.refundMethod} refund of ₹${(refund.amountPaise / 100).toFixed(2)} recorded and settled.`,
    };
  }

  /**
   * 8. Reconcile Uncertain Refund Status
   * Resolves a refund in PROCESSING with uncertain gateway outcome.
   */
  static async reconcileRefundStatus({ refundId, gatewayRefundResult = null, gatewayOverride = null }) {
    const refund = typeof refundId === 'string' && refundId.startsWith('MM-RFND')
      ? await MinuteManRefund.findOne({ refundId })
      : await MinuteManRefund.findById(refundId);

    if (!refund) {
      throw new Error('Refund not found');
    }

    if (refund.refundStatus === 'PROCESSED') {
      return { success: true, isIdempotentReplay: true, refund };
    }

    const payment = await MinuteManPayment.findById(refund.paymentId);

    if (gatewayRefundResult && (gatewayRefundResult.status === 'processed' || gatewayRefundResult.success)) {
      // Late gateway success confirmed!
      refund.refundStatus = 'PROCESSED';
      refund.gatewayRefundId = gatewayRefundResult.id || gatewayRefundResult.refundId || refund.gatewayRefundId;
      refund.completedAt = new Date();
      refund.failureReason = '';
      if (!refund.statusHistory) refund.statusHistory = [];
      refund.statusHistory.push({
        status: 'PROCESSED',
        previousStatus: 'PROCESSING',
        changedAt: new Date(),
        role: 'SYSTEM',
        reason: 'Late gateway success confirmed via reconciliation',
      });
      await refund.save();

      await this._atomicCommitForRefund(refund);
      if (payment) await this._syncPaymentAndOrderRefund(payment, refund.amountPaise);

      return { success: true, refund, message: 'Late gateway success verified and settled.' };
    }

    if (gatewayRefundResult && gatewayRefundResult.status === 'failed') {
      // Confirmed gateway failure
      refund.refundStatus = 'FAILED';
      refund.failureReason = gatewayRefundResult.error || 'Gateway confirmed failure';
      await refund.save();
      await this._atomicReleaseForRefund(refund);
      return { success: false, refund, message: 'Gateway confirmed refund failure. Reserved balance released.' };
    }

    return { success: true, refund, message: 'Refund status remains in current state.' };
  }

  /**
   * 9. Synchronize Payment and Order Refund State
   */
  static async _syncPaymentAndOrderRefund(payment, processedPaise) {
    payment.amountRefundedPaise = (Number(payment.amountRefundedPaise) || 0) + processedPaise;
    payment.amountRefundReservedPaise = Math.max(
      0,
      (Number(payment.amountRefundReservedPaise) || 0) - processedPaise
    );

    if (payment.amountRefundedPaise >= payment.amount) {
      payment.status = 'REFUNDED';
    } else {
      payment.status = 'PARTIALLY_REFUNDED';
    }

    await payment.save();

    const order = await MinuteManOrder.findById(payment.orderId);
    if (order) {
      order.paymentStatus = payment.status === 'REFUNDED' ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
      if (!order.statusHistory) order.statusHistory = [];
      order.statusHistory.push({
        status: order.orderStatus, // Delivery status UNCHANGED!
        previousStatus: order.orderStatus,
        timestamp: new Date(),
        actorRole: 'SYSTEM',
        reason: `Payment refund processed: ${payment.status} (Refunded: ₹${(payment.amountRefundedPaise / 100).toFixed(2)})`,
      });
      await order.save();
    }
  }

  /**
   * 10. Atomic Reservation Database Helpers
   */
  static async _atomicReserve({ payment, collection, amountPaise }) {
    if (collection) {
      const updated = await MinuteManCollection.findOneAndUpdate(
        {
          _id: collection._id,
          collectionStatus: 'CONFIRMED',
          $expr: {
            $lte: [
              {
                $add: [
                  { $ifNull: ['$amountRefundedPaise', 0] },
                  { $ifNull: ['$amountRefundReservedPaise', 0] },
                  amountPaise,
                ],
              },
              '$amountPaise',
            ],
          },
        },
        { $inc: { amountRefundReservedPaise: amountPaise } },
        { new: true }
      );
      if (!updated) {
        throw new Error(
          `Refund amount (₹${(amountPaise / 100).toFixed(2)}) exceeds available refundable balance on collection`
        );
      }
    }

    if (payment) {
      const updated = await MinuteManPayment.findOneAndUpdate(
        {
          _id: payment._id,
          status: { $in: ['PAID', 'PARTIALLY_REFUNDED', 'VERIFIED'] },
          $expr: {
            $lte: [
              {
                $add: [
                  { $ifNull: ['$amountRefundedPaise', 0] },
                  { $ifNull: ['$amountRefundReservedPaise', 0] },
                  amountPaise,
                ],
              },
              '$amount',
            ],
          },
        },
        { $inc: { amountRefundReservedPaise: amountPaise } },
        { new: true }
      );
      if (!updated && !collection) {
        throw new Error(
          `Refund amount (₹${(amountPaise / 100).toFixed(2)}) exceeds available refundable balance on payment`
        );
      }
    }
  }

  static async _atomicRelease({ payment, collection, amountPaise }) {
    if (payment) {
      await MinuteManPayment.findByIdAndUpdate(payment._id, {
        $inc: { amountRefundReservedPaise: -amountPaise },
      });
    }
    if (collection) {
      await MinuteManCollection.findByIdAndUpdate(collection._id, {
        $inc: { amountRefundReservedPaise: -amountPaise },
      });
    }
  }

  static async _atomicReleaseForRefund(refund) {
    if (refund.paymentId) {
      await MinuteManPayment.findByIdAndUpdate(refund.paymentId, {
        $inc: { amountRefundReservedPaise: -refund.amountPaise },
      });
    }
    if (refund.collectionId) {
      await MinuteManCollection.findByIdAndUpdate(refund.collectionId, {
        $inc: { amountRefundReservedPaise: -refund.amountPaise },
      });
    }
  }

  static async _atomicCommitForRefund(refund) {
    if (refund.paymentId) {
      await MinuteManPayment.findByIdAndUpdate(refund.paymentId, {
        $inc: {
          amountRefundReservedPaise: -refund.amountPaise,
          amountRefundedPaise: refund.amountPaise,
        },
      });
    }
    if (refund.collectionId) {
      await MinuteManCollection.findByIdAndUpdate(refund.collectionId, {
        $inc: {
          amountRefundReservedPaise: -refund.amountPaise,
          amountRefundedPaise: refund.amountPaise,
        },
      });
    }
  }

  /**
   * 11. Get Refund History
   */
  static async getRefundHistory({ orderId, paymentId, studentId, isAdmin = false }) {
    const filter = {};
    if (orderId) filter.orderId = orderId;
    if (paymentId) filter.paymentId = paymentId;
    if (!isAdmin && studentId) filter.studentId = studentId;

    const refunds = await MinuteManRefund.find(filter)
      .populate('orderId', 'orderNumber orderStatus paymentStatus total')
      .populate('studentId', 'name email phone')
      .populate('initiatedBy', 'name role')
      .populate('approvedBy', 'name role')
      .sort({ createdAt: -1 });

    return {
      success: true,
      count: refunds.length,
      refunds,
    };
  }
}

module.exports = RefundService;
