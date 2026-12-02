const mongoose = require('mongoose');
const MinuteManCollection = require('../../../models/minuteman/MinuteManCollection');
const MinuteManOrder = require('../../../models/minuteman/MinuteManOrder');
const MinuteManPayment = require('../../../models/minuteman/MinuteManPayment');
const MinuteManPartner = require('../../../models/minuteman/MinuteManPartner');
const socketService = require('../socketService');

/**
 * EatLays Minute Man - Pay-after-Delivery Collection Service
 * Handles customer collections (CASH and UPI_DIRECT) separate from partner earnings.
 */
class CollectionService {
  /**
   * 1. Get Outstanding Collection Amount for an Order
   */
  static async getCollectionAmount(orderId) {
    if (!orderId) {
      throw new Error('orderId is required');
    }

    const order = await MinuteManOrder.findById(orderId)
      .populate('hostelId', 'name')
      .populate('blockId', 'name')
      .populate('studentId', 'name email phone');

    if (!order) {
      const err = new Error('Order not found');
      err.statusCode = 404;
      throw err;
    }

    if (order.paymentMode !== 'PAY_AFTER_DELIVERY') {
      const err = new Error(`Order #${order.orderNumber} is not a Pay-After-Delivery order (mode: ${order.paymentMode})`);
      err.statusCode = 400;
      throw err;
    }

    const existingCollection = await MinuteManCollection.findOne({ orderId: order._id }).sort({ createdAt: -1 });

    return {
      orderId: order._id,
      orderNumber: order.orderNumber,
      amountPaise: order.total,
      amountRupees: (order.total / 100).toFixed(2),
      amountFormatted: `₹${(order.total / 100).toFixed(2)}`,
      currency: 'INR',
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
      isSettled: order.paymentStatus === 'PAID',
      student: {
        name: order.studentId?.name,
        roomNumber: order.roomNumber,
        hostelName: order.hostelId?.name,
        blockName: order.blockId?.name,
      },
      collection: existingCollection
        ? {
            id: existingCollection._id,
            status: existingCollection.collectionStatus,
            method: existingCollection.collectionMethod,
            amountPaise: existingCollection.amountPaise,
            submittedAt: existingCollection.submittedAt,
            confirmedAt: existingCollection.confirmedAt,
          }
        : null,
    };
  }

  /**
   * 2. Partner Submits Cash or Direct UPI Collection
   */
  static async submitPartnerCollection({
    orderId,
    partnerUserId,
    collectionMethod,
    evidenceReference = '',
    notes = '',
    idempotencyKey = null,
  }) {
    if (!orderId) {
      throw new Error('orderId is required');
    }

    const validMethods = ['CASH', 'UPI_DIRECT'];
    if (!validMethods.includes(collectionMethod)) {
      const err = new Error(`Invalid collectionMethod: '${collectionMethod}'. Must be 'CASH' or 'UPI_DIRECT'`);
      err.statusCode = 400;
      throw err;
    }

    const order = await MinuteManOrder.findById(orderId);
    if (!order) {
      const err = new Error('Order not found');
      err.statusCode = 404;
      throw err;
    }

    // STRICT GUARD: Collections cannot be applied to PREPAID orders!
    if (order.paymentMode !== 'PAY_AFTER_DELIVERY') {
      const err = new Error(`Cannot submit post-delivery collection for order with payment mode '${order.paymentMode}'`);
      err.statusCode = 400;
      throw err;
    }

    // Partner verification
    const partner = await MinuteManPartner.findOne({ userId: partnerUserId });
    if (!partner) {
      const err = new Error('Unauthorized: No delivery partner profile associated with this account');
      err.statusCode = 403;
      throw err;
    }

    // Partner assignment check
    if (!order.assignedPartnerId || order.assignedPartnerId.toString() !== partner._id.toString()) {
      const err = new Error('Unauthorized: You are not the assigned delivery partner for this order');
      err.statusCode = 403;
      throw err;
    }

    // Order state validation: must be delivered or out for delivery
    const eligibleOrderStates = ['DELIVERED', 'OUT_FOR_DELIVERY'];
    if (!eligibleOrderStates.includes(order.orderStatus)) {
      const err = new Error(
        `Cannot submit collection: Order must be in ${eligibleOrderStates.join(' or ')} status (current: ${order.orderStatus})`
      );
      err.statusCode = 400;
      throw err;
    }

    // Prevent duplicate collection if already paid
    if (order.paymentStatus === 'PAID') {
      const err = new Error('Order payment is already settled as PAID');
      err.statusCode = 400;
      throw err;
    }

    // Prevent duplicate confirmed collection in database
    const existingConfirmed = await MinuteManCollection.findOne({
      orderId: order._id,
      collectionStatus: 'CONFIRMED',
    });
    if (existingConfirmed) {
      const err = new Error('A confirmed collection already exists for this order');
      err.statusCode = 400;
      throw err;
    }

    // Idempotency check: Replay existing submission if idempotencyKey matches
    if (idempotencyKey) {
      const existingKeyCollection = await MinuteManCollection.findOne({ idempotencyKey });
      if (existingKeyCollection) {
        return {
          success: true,
          isIdempotentReplay: true,
          collection: existingKeyCollection,
          message: 'Collection submission already recorded (idempotent replay)',
        };
      }
    }

    // SERVER-AUTHORITATIVE AMOUNT: Calculated strictly from order.total (CLIENT CANNOT TAMPER)
    const amountPaise = Number(order.total);
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      throw new Error('Invalid order total: Amount must be an integer in paise');
    }

    // Look for existing pending/submitted collection to update or create new
    let collection = await MinuteManCollection.findOne({
      orderId: order._id,
      collectionStatus: { $in: ['PENDING', 'SUBMITTED', 'AWAITING_STUDENT_CONFIRMATION', 'DISPUTED'] },
    });

    if (collection) {
      collection.collectionMethod = collectionMethod;
      collection.evidenceReference = evidenceReference ? String(evidenceReference).trim() : collection.evidenceReference;
      collection.disputeNotes = notes ? String(notes).trim() : collection.disputeNotes;
      collection.collectionStatus = 'AWAITING_STUDENT_CONFIRMATION';
      collection.submittedAt = new Date();
      if (!collection.statusHistory) collection.statusHistory = [];
      collection.statusHistory.push({
        status: 'AWAITING_STUDENT_CONFIRMATION',
        previousStatus: collection.collectionStatus,
        changedAt: new Date(),
        changedBy: partnerUserId,
        role: 'PARTNER',
        reason: `Partner updated ${collectionMethod} collection submission`,
      });
      await collection.save();
    } else {
      try {
        collection = await MinuteManCollection.create({
          orderId: order._id,
          studentId: order.studentId,
          partnerId: partner._id,
          amountPaise,
          currency: 'INR',
          collectionMethod,
          collectionStatus: 'AWAITING_STUDENT_CONFIRMATION',
          submittedAt: new Date(),
          studentConfirmationStatus: 'PENDING',
          evidenceReference: evidenceReference ? String(evidenceReference).trim() : '',
          disputeNotes: notes ? String(notes).trim() : '',
          idempotencyKey: idempotencyKey || null,
          statusHistory: [
            {
              status: 'AWAITING_STUDENT_CONFIRMATION',
              previousStatus: 'PENDING',
              changedAt: new Date(),
              changedBy: partnerUserId,
              role: 'PARTNER',
              reason: `Partner submitted ${collectionMethod} collection at delivery handover`,
            },
          ],
        });
      } catch (createErr) {
        if (createErr.code === 11000 && idempotencyKey) {
          const replayCollection = await MinuteManCollection.findOne({ idempotencyKey });
          if (replayCollection) {
            return {
              success: true,
              isIdempotentReplay: true,
              collection: replayCollection,
              message: 'Collection submission already recorded (concurrent idempotent replay)',
            };
          }
        }
        throw createErr;
      }
    }

    // ACCOUNTING ENFORCEMENT:
    // Partner earnings (MinuteManEarning) must NEVER include customer collections!
    // Customer collection (amountPaise) is held on behalf of EatLays.
    // Partner earning remains separate (default 1500 paise = ₹15.00).

    // Emit real-time notification to student
    socketService.sendToUser(order.studentId, 'collection:submitted', {
      collectionId: collection._id,
      orderId: order._id,
      orderNumber: order.orderNumber,
      amountPaise,
      amountRupees: (amountPaise / 100).toFixed(2),
      collectionMethod,
      submittedAt: collection.submittedAt,
    });

    socketService.sendToOrder(order._id, 'collection:submitted', {
      collectionId: collection._id,
      orderId: order._id,
      amountPaise,
      collectionMethod,
    });

    return {
      success: true,
      isIdempotentReplay: false,
      collection,
      message: `Partner submitted ${collectionMethod} collection. Awaiting student confirmation.`,
    };
  }

  /**
   * 3. Student Confirms Collection
   */
  static async confirmStudentCollection({
    collectionId,
    studentUserId,
    confirmedAmountPaise = null,
    notes = '',
  }) {
    if (!collectionId) {
      throw new Error('collectionId is required');
    }

    const collection = await MinuteManCollection.findById(collectionId);
    if (!collection) {
      const err = new Error('Collection record not found');
      err.statusCode = 404;
      throw err;
    }

    // Student ownership authorization
    if (collection.studentId.toString() !== studentUserId.toString()) {
      const err = new Error('Unauthorized: You can only confirm collections for your own orders');
      err.statusCode = 403;
      throw err;
    }

    // Idempotency: If already confirmed
    if (collection.collectionStatus === 'CONFIRMED') {
      const order = await MinuteManOrder.findById(collection.orderId);
      return {
        success: true,
        isIdempotentReplay: true,
        collection,
        order,
        message: 'Collection already confirmed as PAID',
      };
    }

    // Amount validation if provided by client
    if (confirmedAmountPaise !== null && confirmedAmountPaise !== undefined) {
      if (Number(confirmedAmountPaise) !== collection.amountPaise) {
        const err = new Error(
          `Confirmed amount (${confirmedAmountPaise}) does not match expected collection total (${collection.amountPaise})`
        );
        err.statusCode = 400;
        throw err;
      }
    }

    const previousStatus = collection.collectionStatus;
    collection.collectionStatus = 'CONFIRMED';
    collection.studentConfirmationStatus = 'CONFIRMED';
    collection.confirmedAt = new Date();
    collection.confirmedBy = studentUserId;
    collection.studentConfirmationAt = new Date();
    if (!collection.statusHistory) collection.statusHistory = [];
    collection.statusHistory.push({
      status: 'CONFIRMED',
      previousStatus,
      changedAt: new Date(),
      changedBy: studentUserId,
      role: 'STUDENT',
      reason: notes || 'Student confirmed cash/UPI payment handover',
    });

    // Create or synchronize internal MinuteManPayment record
    let payment = null;
    if (collection.paymentId) {
      payment = await MinuteManPayment.findById(collection.paymentId);
    }
    if (!payment) {
      payment = await MinuteManPayment.findOne({ orderId: collection.orderId, paymentMode: 'PAY_AFTER_DELIVERY' });
    }

    const transactionId = `MM-COLLECT-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    if (!payment) {
      payment = await MinuteManPayment.create({
        transactionId,
        orderId: collection.orderId,
        studentId: collection.studentId,
        amount: collection.amountPaise,
        currency: collection.currency || 'INR',
        paymentMode: 'PAY_AFTER_DELIVERY',
        status: 'PAID',
        gatewayProvider: 'NONE',
        collectionMethod: collection.collectionMethod,
        collectionStatus: 'CONFIRMED',
        collectedByPartnerId: collection.partnerId,
        collectionConfirmedBy: studentUserId,
        collectionConfirmedAt: new Date(),
        paidAt: new Date(),
        verifiedAt: new Date(),
        reconciliationStatus: 'MATCHED',
      });
    } else {
      payment.status = 'PAID';
      payment.collectionMethod = collection.collectionMethod;
      payment.collectionStatus = 'CONFIRMED';
      payment.collectedByPartnerId = collection.partnerId;
      payment.collectionConfirmedBy = studentUserId;
      payment.collectionConfirmedAt = new Date();
      payment.paidAt = new Date();
      payment.reconciliationStatus = 'MATCHED';
      await payment.save();
    }

    collection.paymentId = payment._id;
    await collection.save();

    // Synchronize with MinuteManOrder
    const order = await MinuteManOrder.findById(collection.orderId);
    if (order) {
      order.paymentStatus = 'PAID';
      order.paidAt = new Date();

      // If delivery handover was already verified, order advances to COMPLETED!
      if (order.orderStatus === 'DELIVERED') {
        const prevOrdStatus = order.orderStatus;
        order.orderStatus = 'COMPLETED';
        order.completedAt = new Date();
        if (!order.statusHistory) order.statusHistory = [];
        order.statusHistory.push({
          status: 'COMPLETED',
          previousStatus: prevOrdStatus,
          timestamp: new Date(),
          actorId: studentUserId,
          actorRole: 'SYSTEM',
          reason: 'Pay-after-delivery collection confirmed by student',
        });
      }

      await order.save();

      // Broadcast real-time status updates
      socketService.sendToOrder(order._id, 'order:status_update', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: 'PAID',
      });

      socketService.sendToUser(order.studentId, 'order:status_update', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: 'PAID',
      });
    }

    // Notify delivery partner
    socketService.sendToPartner(collection.partnerId, 'collection:confirmed', {
      collectionId: collection._id,
      orderId: collection.orderId,
      amountPaise: collection.amountPaise,
      confirmedAt: collection.confirmedAt,
    });

    return {
      success: true,
      isIdempotentReplay: false,
      collection,
      payment,
      order,
      message: 'Payment collection confirmed and marked as PAID.',
    };
  }

  /**
   * 4. Student Disputes Collection
   */
  static async disputeStudentCollection({
    collectionId,
    studentUserId,
    disputeReason = 'Payment discrepancy reported by student',
    notes = '',
  }) {
    if (!collectionId) {
      throw new Error('collectionId is required');
    }

    const collection = await MinuteManCollection.findById(collectionId);
    if (!collection) {
      const err = new Error('Collection record not found');
      err.statusCode = 404;
      throw err;
    }

    if (collection.studentId.toString() !== studentUserId.toString()) {
      const err = new Error('Unauthorized: You can only dispute collections for your own orders');
      err.statusCode = 403;
      throw err;
    }

    if (collection.collectionStatus === 'CONFIRMED') {
      const err = new Error('Cannot dispute an already confirmed collection without Master Admin review');
      err.statusCode = 400;
      throw err;
    }

    const prev = collection.collectionStatus;
    collection.collectionStatus = 'DISPUTED';
    collection.studentConfirmationStatus = 'DISPUTED';
    collection.adminReviewStatus = 'PENDING';
    collection.disputeReason = disputeReason ? String(disputeReason).trim() : 'Payment discrepancy';
    collection.disputeNotes = notes ? String(notes).trim() : '';
    if (!collection.statusHistory) collection.statusHistory = [];
    collection.statusHistory.push({
      status: 'DISPUTED',
      previousStatus: prev,
      changedAt: new Date(),
      changedBy: studentUserId,
      role: 'STUDENT',
      reason: collection.disputeReason,
    });
    await collection.save();

    // Order paymentStatus remains PENDING or OVERDUE (Debt lockout remains intact!)
    const order = await MinuteManOrder.findById(collection.orderId);

    // Notify Master Admin room
    socketService.sendToAdmins('order:collection_disputed', {
      collectionId: collection._id,
      orderId: collection.orderId,
      orderNumber: order?.orderNumber,
      studentId: collection.studentId,
      partnerId: collection.partnerId,
      amountPaise: collection.amountPaise,
      disputeReason: collection.disputeReason,
    });

    return {
      success: true,
      collection,
      message: 'Collection disputed. Flagged for Master Admin investigation.',
    };
  }

  /**
   * 5. Master Admin Manually Confirms Collection
   */
  static async confirmAdminCollection({
    collectionId,
    adminUserId,
    reason = 'Admin verified offline payment settlement',
    notes = '',
  }) {
    if (!collectionId) {
      throw new Error('collectionId is required');
    }

    const collection = await MinuteManCollection.findById(collectionId);
    if (!collection) {
      const err = new Error('Collection record not found');
      err.statusCode = 404;
      throw err;
    }

    const prev = collection.collectionStatus;
    collection.collectionStatus = 'CONFIRMED';
    collection.adminReviewStatus = 'APPROVED';
    collection.confirmedAt = new Date();
    collection.confirmedBy = adminUserId;
    if (!collection.statusHistory) collection.statusHistory = [];
    collection.statusHistory.push({
      status: 'CONFIRMED',
      previousStatus: prev,
      changedAt: new Date(),
      changedBy: adminUserId,
      role: 'ADMIN',
      reason: `${reason}${notes ? ' - ' + notes : ''}`,
    });

    // Create or synchronize Payment
    let payment = await MinuteManPayment.findOne({ orderId: collection.orderId, paymentMode: 'PAY_AFTER_DELIVERY' });
    const transactionId = `MM-ADMIN-COLL-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    if (!payment) {
      payment = await MinuteManPayment.create({
        transactionId,
        orderId: collection.orderId,
        studentId: collection.studentId,
        amount: collection.amountPaise,
        currency: collection.currency || 'INR',
        paymentMode: 'PAY_AFTER_DELIVERY',
        status: 'PAID',
        gatewayProvider: 'NONE',
        collectionMethod: collection.collectionMethod,
        collectionStatus: 'CONFIRMED',
        collectedByPartnerId: collection.partnerId,
        collectionConfirmedBy: adminUserId,
        collectionConfirmedAt: new Date(),
        paidAt: new Date(),
        verifiedAt: new Date(),
        reconciliationStatus: 'MATCHED',
        reconciliationNotes: `Admin confirmed: ${reason}`,
      });
    } else {
      payment.status = 'PAID';
      payment.collectionMethod = collection.collectionMethod;
      payment.collectionStatus = 'CONFIRMED';
      payment.collectionConfirmedBy = adminUserId;
      payment.collectionConfirmedAt = new Date();
      payment.paidAt = new Date();
      payment.reconciliationStatus = 'MATCHED';
      await payment.save();
    }

    collection.paymentId = payment._id;
    await collection.save();

    // Synchronize Order
    const order = await MinuteManOrder.findById(collection.orderId);
    if (order) {
      order.paymentStatus = 'PAID';
      order.paidAt = new Date();
      if (order.orderStatus === 'DELIVERED') {
        const prevStatus = order.orderStatus;
        order.orderStatus = 'COMPLETED';
        order.completedAt = new Date();
        if (!order.statusHistory) order.statusHistory = [];
        order.statusHistory.push({
          status: 'COMPLETED',
          previousStatus: prevStatus,
          timestamp: new Date(),
          actorId: adminUserId,
          actorRole: 'ADMIN',
          reason: 'Pay-after-delivery collection confirmed by Master Admin',
        });
      }
      await order.save();
    }

    return {
      success: true,
      collection,
      order,
      payment,
      message: 'Collection verified and approved by Master Admin',
    };
  }

  /**
   * 6. Master Admin Resolves Disputed Collection
   */
  static async resolveAdminDispute({
    collectionId,
    adminUserId,
    resolution, // 'APPROVE_COLLECTION' | 'REVERSE_COLLECTION'
    resolutionNotes = '',
  }) {
    if (!['APPROVE_COLLECTION', 'REVERSE_COLLECTION'].includes(resolution)) {
      const err = new Error("Invalid resolution: Must be 'APPROVE_COLLECTION' or 'REVERSE_COLLECTION'");
      err.statusCode = 400;
      throw err;
    }

    const collection = await MinuteManCollection.findById(collectionId);
    if (!collection) {
      const err = new Error('Collection record not found');
      err.statusCode = 404;
      throw err;
    }

    if (resolution === 'APPROVE_COLLECTION') {
      return await this.confirmAdminCollection({
        collectionId,
        adminUserId,
        reason: 'Dispute resolved: Admin confirmed customer collection',
        notes: resolutionNotes,
      });
    }

    // Reversal resolution
    const prev = collection.collectionStatus;
    collection.collectionStatus = 'REVERSED';
    collection.adminReviewStatus = 'REJECTED';
    collection.disputeNotes = `${collection.disputeNotes || ''} | Reversal Notes: ${resolutionNotes}`.trim();
    if (!collection.statusHistory) collection.statusHistory = [];
    collection.statusHistory.push({
      status: 'REVERSED',
      previousStatus: prev,
      changedAt: new Date(),
      changedBy: adminUserId,
      role: 'ADMIN',
      reason: `Dispute resolved: Collection reversed. ${resolutionNotes}`,
    });
    await collection.save();

    const order = await MinuteManOrder.findById(collection.orderId);

    return {
      success: true,
      collection,
      order,
      message: 'Disputed collection reversed by Master Admin. Order remains unpaid.',
    };
  }

  /**
   * 7. Get Collection Status
   */
  static async getCollectionStatus({ orderId, userId, isAdmin = false, isPartner = false }) {
    const collection = await MinuteManCollection.findOne({ orderId })
      .populate('orderId', 'orderNumber orderStatus paymentStatus total')
      .populate('studentId', 'name email phone')
      .populate('partnerId', 'studentId phone');

    if (!collection) {
      return { success: true, collection: null, message: 'No collection submitted for this order' };
    }

    if (!isAdmin) {
      const isOwner = collection.studentId?._id?.toString() === userId.toString();
      const isAssignedPartner = collection.partnerId?.userId?.toString() === userId.toString();

      if (!isOwner && !isAssignedPartner) {
        const err = new Error('Unauthorized access to collection details');
        err.statusCode = 403;
        throw err;
      }
    }

    return {
      success: true,
      collection,
    };
  }
}

module.exports = CollectionService;
