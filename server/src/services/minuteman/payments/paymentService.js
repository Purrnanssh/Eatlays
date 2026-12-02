const MinuteManPayment = require('../../../models/minuteman/MinuteManPayment');
const MinuteManOrder = require('../../../models/minuteman/MinuteManOrder');
const MinuteManWebhookEvent = require('../../../models/minuteman/MinuteManWebhookEvent');
const GatewayFactory = require('./gateways/gatewayFactory');
const { PaymentStateMachine } = require('./paymentStateMachine');
const socketService = require('../socketService');

/**
 * Central Payment Service (Gateway-Agnostic)
 * Orchestrates payment creation, signature verification, webhook processing,
 * state transitions, and server-authoritative validations.
 */
class PaymentService {
  /**
   * 1. Initiate Prepaid Payment for a Minute Man Order
   */
  static async initiatePrepaidPayment({ orderId, userId, idempotencyKey = null, gatewayOverride = null }) {
    if (!orderId) {
      throw new Error('orderId is required to initiate payment');
    }

    const order = await MinuteManOrder.findById(orderId);
    if (!order) {
      const err = new Error('Order not found');
      err.statusCode = 404;
      throw err;
    }

    // Student ownership authorization
    if (order.studentId.toString() !== userId.toString()) {
      const err = new Error('Unauthorized: You can only initiate payment for your own orders');
      err.statusCode = 403;
      throw err;
    }

    // Payment mode validation
    if (order.paymentMode !== 'PREPAID') {
      const err = new Error(`Cannot initiate prepaid payment for order with payment mode '${order.paymentMode}'`);
      err.statusCode = 400;
      throw err;
    }

    // Prevent duplicate payment for already settled order
    if (order.paymentStatus === 'PAID') {
      const err = new Error('Order is already marked as PAID');
      err.statusCode = 400;
      throw err;
    }

    // Terminal order status guard
    if (['CANCELLED', 'REJECTED', 'EXPIRED', 'PAYMENT_FAILED'].includes(order.orderStatus)) {
      const err = new Error(`Cannot initiate payment: Order is in '${order.orderStatus}' status`);
      err.statusCode = 400;
      throw err;
    }

    // Server-authoritative amount calculation in integer paise
    const amountPaise = Number(order.total);
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      const err = new Error('Invalid order total: Amount must be a positive integer in paise');
      err.statusCode = 400;
      throw err;
    }

    // Idempotency check: Replay existing initiated payment if key matches
    if (idempotencyKey) {
      const existingPayment = await MinuteManPayment.findOne({
        idempotencyKey,
        orderId: order._id,
      });

      if (existingPayment) {
        if (['PAID', 'CAPTURED'].includes(existingPayment.status)) {
          const err = new Error('Payment has already been successfully settled for this idempotency key');
          err.statusCode = 400;
          throw err;
        }

        if (['INITIATED', 'PENDING'].includes(existingPayment.status) && existingPayment.gatewayOrderId) {
          const gateway = gatewayOverride || GatewayFactory.getGateway();
          return {
            success: true,
            isIdempotentReplay: true,
            paymentId: existingPayment._id,
            transactionId: existingPayment.transactionId,
            gatewayOrderId: existingPayment.gatewayOrderId,
            amount: existingPayment.amount,
            amountRupees: (existingPayment.amount / 100).toFixed(2),
            currency: existingPayment.currency || 'INR',
            keyId: gateway.getPublicKey(),
            orderNumber: order.orderNumber,
          };
        }
      }
    }

    // Instantiate gateway adapter
    const gateway = gatewayOverride || GatewayFactory.getGateway();

    // Call gateway adapter to create gateway order
    const gatewayResult = await gateway.createOrder({
      amountPaise,
      currency: 'INR',
      receipt: order.orderNumber,
      notes: {
        orderId: order._id.toString(),
        studentId: userId.toString(),
      },
    });

    if (!gatewayResult.gatewayOrderId) {
      throw new Error('Gateway failed to return a valid gatewayOrderId');
    }

    // Generate unique internal transaction ID
    const transactionId = `MM-TXN-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    // Persist MinuteManPayment record in INITIATED state
    const payment = await MinuteManPayment.create({
      transactionId,
      orderId: order._id,
      studentId: userId,
      amount: amountPaise,
      currency: 'INR',
      paymentMode: 'PREPAID',
      status: 'INITIATED',
      gatewayProvider: gateway.getProviderName(),
      gatewayOrderId: gatewayResult.gatewayOrderId,
      gatewayReference: gatewayResult.gatewayOrderId,
      idempotencyKey: idempotencyKey || null,
      metadata: {
        receipt: order.orderNumber,
        gatewayStatus: gatewayResult.status,
      },
    });

    // Return safe client response (SECRETS ARE NEVER RETURNED)
    return {
      success: true,
      isIdempotentReplay: false,
      paymentId: payment._id,
      transactionId: payment.transactionId,
      gatewayOrderId: gatewayResult.gatewayOrderId,
      amount: amountPaise,
      amountRupees: (amountPaise / 100).toFixed(2),
      currency: 'INR',
      keyId: gateway.getPublicKey(), // Public key only
      orderNumber: order.orderNumber,
    };
  }

  /**
   * 2. Verify Prepaid Payment (Cryptographic Signature & Gateway Capture Confirmation)
   * @param {Object} params
   */
  static async verifyPrepaidPayment({
    paymentId,
    transactionId,
    razorpayPaymentId,
    razorpayOrderId,
    razorpaySignature,
    userId,
    gatewayOverride = null,
  }) {
    if (!razorpayPaymentId) {
      const err = new Error('razorpayPaymentId is required for verification');
      err.statusCode = 400;
      throw err;
    }

    if (!razorpaySignature) {
      const err = new Error('razorpaySignature is required for cryptographic verification');
      err.statusCode = 400;
      throw err;
    }

    // Locate internal payment
    let payment = null;
    if (paymentId) {
      payment = await MinuteManPayment.findById(paymentId);
    } else if (transactionId) {
      payment = await MinuteManPayment.findOne({ transactionId });
    } else if (razorpayOrderId) {
      payment = await MinuteManPayment.findOne({ gatewayOrderId: razorpayOrderId });
    }

    if (!payment) {
      const err = new Error('Payment record not found');
      err.statusCode = 404;
      throw err;
    }

    // Ownership verification
    if (payment.studentId.toString() !== userId.toString()) {
      const err = new Error('Unauthorized: You do not own this payment record');
      err.statusCode = 403;
      throw err;
    }

    const order = await MinuteManOrder.findById(payment.orderId);
    if (!order) {
      const err = new Error('Associated order not found');
      err.statusCode = 404;
      throw err;
    }

    if (order.studentId.toString() !== userId.toString()) {
      const err = new Error('Unauthorized: You do not own the associated order');
      err.statusCode = 403;
      throw err;
    }

    // Gateway order ID referential match
    if (payment.gatewayOrderId && razorpayOrderId && payment.gatewayOrderId !== razorpayOrderId) {
      const err = new Error('Gateway order ID does not match the internal payment record');
      err.statusCode = 400;
      throw err;
    }

    const targetOrderId = razorpayOrderId || payment.gatewayOrderId;

    // Idempotent verification replay: if already verified and marked PAID
    if (payment.status === 'PAID' && payment.gatewayPaymentId === razorpayPaymentId) {
      return {
        success: true,
        isIdempotentReplay: true,
        message: 'Payment already verified and settled as PAID',
        payment: {
          _id: payment._id,
          transactionId: payment.transactionId,
          orderId: payment.orderId,
          status: payment.status,
          amount: payment.amount,
          amountRupees: (payment.amount / 100).toFixed(2),
          paidAt: payment.paidAt,
        },
        order: {
          _id: order._id,
          orderNumber: order.orderNumber,
          orderStatus: order.orderStatus,
          paymentStatus: order.paymentStatus,
        },
      };
    }

    const gateway = gatewayOverride || GatewayFactory.getGateway();

    // Step A: Cryptographic signature verification
    const sigResult = await gateway.verifyPaymentSignature({
      orderId: targetOrderId,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
    });

    if (!sigResult.verified) {
      payment.status = 'FAILED';
      payment.failureCode = 'SIGNATURE_VERIFICATION_FAILED';
      payment.failureReason = sigResult.reason;
      await payment.save();

      const err = new Error(`Cryptographic signature verification failed: ${sigResult.reason}`);
      err.statusCode = 400;
      throw err;
    }

    // Step B: Query gateway independently to verify amount, currency, and capture state
    const gatewayPayment = await gateway.fetchPayment(razorpayPaymentId);
    if (!gatewayPayment) {
      const err = new Error('Unable to confirm payment status with gateway');
      err.statusCode = 502;
      throw err;
    }

    // Amount match check (in integer paise)
    if (gatewayPayment.amount !== payment.amount) {
      payment.reconciliationStatus = 'MISMATCH';
      payment.reconciliationNotes = `Amount mismatch: expected ${payment.amount} paise, gateway reported ${gatewayPayment.amount} paise`;
      await payment.save();

      const err = new Error(
        `Payment amount mismatch: Expected ${payment.amount} paise, but gateway reported ${gatewayPayment.amount} paise`
      );
      err.statusCode = 400;
      throw err;
    }

    // Currency match check
    if ((gatewayPayment.currency || 'INR').toUpperCase() !== (payment.currency || 'INR').toUpperCase()) {
      payment.reconciliationStatus = 'MISMATCH';
      await payment.save();

      const err = new Error(`Currency mismatch: Expected ${payment.currency}, got ${gatewayPayment.currency}`);
      err.statusCode = 400;
      throw err;
    }

    // Capture state validation: AUTHORIZED is not CAPTURED / PAID!
    const isCaptured = Boolean(gatewayPayment.captured) || gatewayPayment.status === 'captured';
    if (!isCaptured) {
      if (gatewayPayment.status === 'authorized') {
        PaymentStateMachine.assertValidTransition(payment.status, 'AUTHORIZED');
        payment.status = 'AUTHORIZED';
        payment.gatewayPaymentId = razorpayPaymentId;
        payment.signatureVerified = true;
        await payment.save();

        return {
          success: false,
          status: 'AUTHORIZED',
          message: 'Payment is authorized but not yet captured by the gateway. Payment remains PENDING.',
          payment: {
            _id: payment._id,
            status: payment.status,
          },
        };
      }

      payment.status = 'FAILED';
      payment.failureCode = 'PAYMENT_NOT_CAPTURED';
      payment.failureReason = `Gateway payment status is '${gatewayPayment.status}', not captured`;
      await payment.save();

      const err = new Error(`Payment is not in captured status (current: ${gatewayPayment.status})`);
      err.statusCode = 400;
      throw err;
    }

    // Step C: Transition payment to PAID
    PaymentStateMachine.assertValidTransition(payment.status, 'PAID');
    payment.status = 'PAID';
    payment.gatewayPaymentId = razorpayPaymentId;
    payment.gatewaySignature = razorpaySignature;
    payment.signatureVerified = true;
    payment.verifiedAt = new Date();
    payment.paidAt = new Date();
    payment.reconciliationStatus = 'MATCHED';
    await payment.save();

    // Step D: Synchronize with MinuteManOrder
    order.paymentStatus = 'PAID';
    order.paidAt = new Date();

    // ORDER LIFECYCLE SEPARATION RULE:
    // If order was already DELIVERED (handover complete before payment), it advances to COMPLETED.
    // If order is still in progress (PLACED, ACCEPTED, PACKING, etc.), orderStatus stays as-is!
    if (order.orderStatus === 'DELIVERED') {
      const prev = order.orderStatus;
      order.orderStatus = 'COMPLETED';
      order.completedAt = new Date();
      if (!order.statusHistory) order.statusHistory = [];
      order.statusHistory.push({
        status: 'COMPLETED',
        previousStatus: prev,
        timestamp: new Date(),
        actorId: userId,
        actorRole: 'SYSTEM',
        reason: 'Prepaid payment verified after delivery handover',
      });
    }

    await order.save();

    // Real-time notification dispatch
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

    return {
      success: true,
      isIdempotentReplay: false,
      message: 'Payment verified and confirmed as PAID',
      payment: {
        _id: payment._id,
        transactionId: payment.transactionId,
        orderId: payment.orderId,
        status: payment.status,
        amount: payment.amount,
        amountRupees: (payment.amount / 100).toFixed(2),
        gatewayPaymentId: payment.gatewayPaymentId,
        verifiedAt: payment.verifiedAt,
      },
      order: {
        _id: order._id,
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
      },
    };
  }

  /**
   * 3. Handle Inbound Razorpay Webhook Events
   * @param {Object} params
   */
  static async handleRazorpayWebhook({
    rawBody,
    signature,
    secretOverride = null,
    gatewayOverride = null,
  }) {
    if (!rawBody) {
      const err = new Error('Missing raw webhook request body for cryptographic signature verification');
      err.statusCode = 400;
      throw err;
    }

    if (!signature) {
      const err = new Error('Missing Razorpay webhook signature header');
      err.statusCode = 400;
      throw err;
    }

    const gateway = gatewayOverride || GatewayFactory.getGateway();

    // Webhook cryptographic signature verification
    const isSignatureValid = gateway.verifyWebhookSignature({
      rawBody,
      signature,
      secret: secretOverride,
    });

    if (!isSignatureValid) {
      const err = new Error('Invalid webhook cryptographic signature');
      err.statusCode = 400;
      throw err;
    }

    // Parse JSON payload after signature is verified
    let payload;
    try {
      payload = typeof rawBody === 'string' ? JSON.parse(rawBody) : JSON.parse(rawBody.toString('utf8'));
    } catch (parseErr) {
      const err = new Error('Malformed JSON webhook payload');
      err.statusCode = 400;
      throw err;
    }

    const eventId = payload.event_id || payload.id || `evt_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const eventType = payload.event || 'unknown';
    const provider = gateway.getProviderName();

    const paymentEntity = payload.payload?.payment?.entity || {};
    const orderEntity = payload.payload?.order?.entity || {};

    const gatewayPaymentId = paymentEntity.id || null;
    const gatewayOrderId = paymentEntity.order_id || orderEntity.id || null;

    // Idempotency & Deduplication: Persist event in DB first
    let webhookEvent = await MinuteManWebhookEvent.findOne({ provider, eventId });

    if (webhookEvent && webhookEvent.processingStatus === 'PROCESSED') {
      return {
        acknowledged: true,
        isDuplicate: true,
        message: `Webhook event '${eventId}' has already been processed`,
      };
    }

    if (!webhookEvent) {
      try {
        webhookEvent = await MinuteManWebhookEvent.create({
          provider,
          eventId,
          eventType,
          gatewayPaymentId,
          gatewayOrderId,
          rawPayload: payload,
          signatureVerified: true,
          processingStatus: 'RECEIVED',
          processingAttempts: 1,
        });
      } catch (dupErr) {
        if (dupErr.code === 11000) {
          return {
            acknowledged: true,
            isDuplicate: true,
            message: `Concurrent duplicate webhook event '${eventId}' absorbed`,
          };
        }
        throw dupErr;
      }
    } else {
      webhookEvent.processingAttempts = (webhookEvent.processingAttempts || 0) + 1;
      webhookEvent.processingStatus = 'PROCESSING';
      await webhookEvent.save();
    }

    // Locate internal payment record
    let payment = null;
    if (gatewayOrderId) {
      payment = await MinuteManPayment.findOne({ gatewayOrderId });
    }
    if (!payment && gatewayPaymentId) {
      payment = await MinuteManPayment.findOne({ gatewayPaymentId });
    }

    if (!payment) {
      webhookEvent.processingStatus = 'REQUIRES_REVIEW';
      webhookEvent.lastError = `Unknown internal payment: no payment found matching gatewayOrderId '${gatewayOrderId}' or paymentId '${gatewayPaymentId}'`;
      await webhookEvent.save();

      return {
        acknowledged: true,
        unassociated: true,
        message: 'Webhook logged but no matching internal payment found. Flagged for review.',
      };
    }

    webhookEvent.relatedPaymentId = payment._id;
    webhookEvent.relatedOrderId = payment.orderId;

    const order = await MinuteManOrder.findById(payment.orderId);

    // Event type handlers
    try {
      if (eventType === 'payment.captured' || eventType === 'order.paid') {
        const capturedAmount = paymentEntity.amount !== undefined ? paymentEntity.amount : orderEntity.amount;

        // Amount & currency verification
        if (capturedAmount !== undefined && capturedAmount !== payment.amount) {
          payment.reconciliationStatus = 'MISMATCH';
          payment.reconciliationNotes = `Webhook captured amount (${capturedAmount}) does not match internal record (${payment.amount})`;
          await payment.save();

          webhookEvent.processingStatus = 'REQUIRES_REVIEW';
          webhookEvent.lastError = `Amount mismatch: expected ${payment.amount} paise, received ${capturedAmount} paise`;
          await webhookEvent.save();

          return { acknowledged: true, mismatch: true };
        }

        // Post-cancellation capture check
        if (order && ['CANCELLED', 'EXPIRED', 'REJECTED'].includes(order.orderStatus)) {
          payment.reconciliationStatus = 'REQUIRES_REVIEW';
          payment.reconciliationNotes = `Payment captured after order entered '${order.orderStatus}' terminal state`;
          await payment.save();

          webhookEvent.processingStatus = 'REQUIRES_REVIEW';
          webhookEvent.lastError = `Payment captured after order was cancelled/expired`;
          await webhookEvent.save();

          return { acknowledged: true, flagged: true, message: 'Payment captured after order cancellation' };
        }

        // Apply valid transition to PAID
        if (payment.status !== 'PAID') {
          PaymentStateMachine.assertValidTransition(payment.status, 'PAID');
          payment.status = 'PAID';
          payment.gatewayPaymentId = gatewayPaymentId || payment.gatewayPaymentId;
          payment.paidAt = new Date();
          payment.verifiedAt = new Date();
          payment.reconciliationStatus = 'MATCHED';
          await payment.save();
        }

        // Synchronize with order
        if (order && order.paymentStatus !== 'PAID') {
          order.paymentStatus = 'PAID';
          order.paidAt = new Date();

          if (order.orderStatus === 'DELIVERED') {
            order.orderStatus = 'COMPLETED';
            order.completedAt = new Date();
            if (!order.statusHistory) order.statusHistory = [];
            order.statusHistory.push({
              status: 'COMPLETED',
              previousStatus: 'DELIVERED',
              timestamp: new Date(),
              actorId: order.studentId,
              actorRole: 'SYSTEM',
              reason: 'Payment captured via webhook after delivery handover',
            });
          }

          await order.save();

          socketService.sendToOrder(order._id, 'order:status_update', {
            orderId: order._id,
            orderNumber: order.orderNumber,
            orderStatus: order.orderStatus,
            paymentStatus: 'PAID',
          });
        }

        webhookEvent.processingStatus = 'PROCESSED';
        webhookEvent.processedAt = new Date();
        webhookEvent.lastError = null;
        await webhookEvent.save();

        return { acknowledged: true, status: 'PROCESSED' };
      }

      if (eventType === 'payment.failed') {
        // Out-of-order guard: If already settled as PAID, ignore stale/delayed failure event
        if (payment.status === 'PAID') {
          webhookEvent.processingStatus = 'PROCESSED';
          webhookEvent.processedAt = new Date();
          webhookEvent.lastError = 'Ignored: Payment was already settled as PAID';
          await webhookEvent.save();

          return { acknowledged: true, ignored: true, reason: 'Payment already PAID' };
        }

        payment.status = 'FAILED';
        payment.failureCode = paymentEntity.error_code || 'GATEWAY_PAYMENT_FAILED';
        payment.failureReason = paymentEntity.error_description || 'Payment failed at gateway';
        await payment.save();

        if (order && order.paymentStatus !== 'PAID') {
          order.paymentStatus = 'FAILED';
          await order.save();
        }

        webhookEvent.processingStatus = 'PROCESSED';
        webhookEvent.processedAt = new Date();
        await webhookEvent.save();

        return { acknowledged: true, status: 'PROCESSED' };
      }

      if (eventType === 'payment.authorized') {
        // Do not downgrade if already captured or paid!
        if (['PAID', 'CAPTURED'].includes(payment.status)) {
          webhookEvent.processingStatus = 'PROCESSED';
          webhookEvent.processedAt = new Date();
          webhookEvent.lastError = 'Ignored: Payment is already captured/paid';
          await webhookEvent.save();

          return { acknowledged: true, ignored: true };
        }

        if (payment.status === 'INITIATED' || payment.status === 'PENDING') {
          payment.status = 'AUTHORIZED';
          payment.gatewayPaymentId = gatewayPaymentId || payment.gatewayPaymentId;
          await payment.save();
        }

        webhookEvent.processingStatus = 'PROCESSED';
        webhookEvent.processedAt = new Date();
        await webhookEvent.save();

        return { acknowledged: true, status: 'PROCESSED' };
      }

      // Other events acknowledged and marked PROCESSED
      webhookEvent.processingStatus = 'PROCESSED';
      webhookEvent.processedAt = new Date();
      await webhookEvent.save();

      return { acknowledged: true, status: 'PROCESSED' };
    } catch (procErr) {
      webhookEvent.processingStatus = 'FAILED';
      webhookEvent.lastError = procErr.message;
      await webhookEvent.save();
      throw procErr;
    }
  }

  /**
   * 4. Recover Pending or Failed Webhook Events (Worker / Retry)
   */
  static async recoverPendingWebhookEvents(maxRetries = 5) {
    const pendingEvents = await MinuteManWebhookEvent.find({
      processingStatus: { $in: ['RECEIVED', 'FAILED'] },
      processingAttempts: { $lt: maxRetries },
    }).limit(50);

    let recoveredCount = 0;
    for (const evt of pendingEvents) {
      try {
        const rawBody = JSON.stringify(evt.rawPayload);
        // Retry processing payload directly
        await this.handleRazorpayWebhook({
          rawBody,
          signature: 'reprocessing_bypass_signature',
          secretOverride: 'reprocessing_bypass_signature',
          gatewayOverride: {
            getProviderName: () => evt.provider,
            verifyWebhookSignature: () => true,
          },
        });
        recoveredCount++;
      } catch (err) {
        evt.processingAttempts = (evt.processingAttempts || 0) + 1;
        evt.lastError = `Recovery error: ${err.message}`;
        await evt.save();
      }
    }
    return recoveredCount;
  }

  /**
   * 5. Get Payment Status Details
   */
  static async getPaymentStatus({ paymentId, userId, isAdmin = false }) {
    const payment = await MinuteManPayment.findById(paymentId)
      .populate('orderId', 'orderNumber orderStatus paymentStatus total')
      .populate('studentId', 'name email');

    if (!payment) {
      const err = new Error('Payment record not found');
      err.statusCode = 404;
      throw err;
    }

    if (!isAdmin && payment.studentId?._id?.toString() !== userId.toString()) {
      const err = new Error('Unauthorized access to payment details');
      err.statusCode = 403;
      throw err;
    }

    return {
      success: true,
      payment: {
        _id: payment._id,
        transactionId: payment.transactionId,
        orderId: payment.orderId?._id,
        orderNumber: payment.orderId?.orderNumber,
        orderStatus: payment.orderId?.orderStatus,
        paymentStatus: payment.orderId?.paymentStatus,
        amount: payment.amount,
        amountRupees: payment.amountRupees,
        amountFormatted: payment.amountFormatted,
        currency: payment.currency,
        status: payment.status,
        gatewayProvider: payment.gatewayProvider,
        gatewayOrderId: payment.gatewayOrderId,
        gatewayPaymentId: payment.gatewayPaymentId,
        collectionMethod: payment.collectionMethod,
        collectionStatus: payment.collectionStatus,
        reconciliationStatus: payment.reconciliationStatus,
        createdAt: payment.createdAt,
        verifiedAt: payment.verifiedAt,
        paidAt: payment.paidAt,
      },
    };
  }
}

module.exports = PaymentService;
