/**
 * EatLays — Unified Demo Payment Gateway Adapter
 *
 * Provides one shared simulated payment flow across BOTH modules:
 *  - Skip the Queue (`DEMO_UPI`, `DEMO_CARD`, `CASH_ON_PICKUP`)
 *  - Minute Man (`DEMO_UPI`, `DEMO_CARD` via PREPAID or PAY_AFTER_DELIVERY settlement,
 *    plus `CASH_ON_DELIVERY` / `PAY_AFTER_DELIVERY` alias)
 *
 * Security & Integrity Guarantees:
 *  - Never collects, accepts, validates, or stores real card PANs, CVVs, or UPI PINs.
 *  - Never trusts client-supplied totals, fees, currency, or paid statuses; derives
 *    payable amount strictly from server-persisted Order / MinuteManOrder records.
 *  - Strictly blocks simulated payment success outcomes in production (`NODE_ENV === 'production'`)
 *    or when `MINUTEMAN_LIVE_PAYMENTS_ENABLED === 'true'`.
 *  - Preserves Minute Man integer-paise financial invariants and partner earning separation.
 */

const Order = require('../../models/Order');
const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');
const MinuteManPayment = require('../../models/minuteman/MinuteManPayment');
const { getSkipQueuePaymentConfig, getPaymentConfig } = require('../../config/paymentConfig');
const PaymentService = require('../minuteman/payments/paymentService');
const MockGateway = require('../minuteman/payments/gateways/mockGateway');
const { isValidObjectIdHex } = require('../../utils/resolveSkipQueueShop');

const DISCLAIMER = 'DEMO PAYMENT — NO REAL MONEY WILL BE CHARGED';

const getUnifiedDemoPaymentConfig = () => {
  const skipConfig = getSkipQueuePaymentConfig();
  const mmConfig = getPaymentConfig();
  const isProduction = skipConfig.nodeEnv === 'production';

  const digitalDemoMethods =
    !isProduction && skipConfig.demoPaymentsEnabled ? ['DEMO_UPI', 'DEMO_CARD'] : [];

  return {
    disclaimer: DISCLAIMER,
    isSimulatedDemo: true,
    collectsRealPaymentCredentials: false,
    environment: skipConfig.nodeEnv,
    livePaymentsEnabled: Boolean(mmConfig.livePaymentsEnabled),
    skipTheQueue: {
      demoPaymentsEnabled: Boolean(skipConfig.demoPaymentsEnabled) && !isProduction,
      supportedMethods: [...digitalDemoMethods, 'CASH_ON_PICKUP'],
      legacyConfigEndpoint: '/api/orders/config',
    },
    minuteMan: {
      demoPaymentsEnabled:
        !isProduction && !mmConfig.livePaymentsEnabled && mmConfig.paymentMode === 'mock',
      paymentMode: mmConfig.paymentMode,
      supportedMethods: ['DEMO_UPI', 'DEMO_CARD', 'CASH_ON_DELIVERY', 'PAY_AFTER_DELIVERY'],
    },
  };
};

const normalizeRequestedMethod = (method) => String(method || '').trim().toUpperCase();
const normalizeOutcome = (outcome) =>
  String(outcome || 'SUCCESS').trim().toUpperCase() === 'FAILURE' ? 'FAILURE' : 'SUCCESS';

const buildReference = (prefix, orderNumber) =>
  `${prefix}-${orderNumber || 'EL'}-${Date.now().toString(36).toUpperCase()}`;

const assertSimulationAllowed = () => {
  const nodeEnv = (process.env.NODE_ENV || 'development').trim().toLowerCase();
  if (nodeEnv === 'production') {
    const err = new Error('Simulated demo payments are strictly disabled in production.');
    err.statusCode = 403;
    throw err;
  }
  if (process.env.MINUTEMAN_LIVE_PAYMENTS_ENABLED === 'true') {
    const err = new Error('Simulated demo payments cannot run while live payments are enabled.');
    err.statusCode = 403;
    throw err;
  }
};

const processSkipTheQueueDemoPayment = async ({ orderId, method, simulateOutcome, userId }) => {
  const normalizedMethod = normalizeRequestedMethod(method);
  if (!['DEMO_UPI', 'DEMO_CARD', 'CASH_ON_PICKUP'].includes(normalizedMethod)) {
    const err = new Error('Unsupported payment method for Skip the Queue.');
    err.statusCode = 400;
    throw err;
  }

  if (!isValidObjectIdHex(orderId)) {
    const err = new Error('Invalid order ID');
    err.statusCode = 400;
    throw err;
  }

  const order = await Order.findById(orderId);
  if (!order) {
    const err = new Error('Order not found');
    err.statusCode = 404;
    throw err;
  }

  const ownerId = (order.studentId?._id || order.studentId)?.toString();
  if (!ownerId || ownerId !== userId.toString()) {
    const err = new Error('Not authorized to process payment for another user order');
    err.statusCode = 403;
    throw err;
  }

  if (['CANCELLED', 'REJECTED', 'COMPLETED'].includes(order.status)) {
    const err = new Error(`Cannot process payment for order in '${order.status}' status`);
    err.statusCode = 400;
    throw err;
  }

  if (normalizedMethod === 'CASH_ON_PICKUP') {
    if (order.paymentMethod !== 'CASH_ON_PICKUP') {
      const err = new Error('Order is not configured for Cash on Counter Pickup.');
      err.statusCode = 400;
      throw err;
    }
    return {
      statusCode: 200,
      payload: {
        success: true,
        simulation: true,
        module: 'SKIP_THE_QUEUE',
        disclaimer: DISCLAIMER,
        paymentMethod: 'CASH_ON_PICKUP',
        paymentStatus: order.paymentStatus,
        settlementType: 'PAY_ON_HANDOVER',
        order,
      },
    };
  }

  if (!getSkipQueuePaymentConfig().demoPaymentsEnabled) {
    const err = new Error('Simulated digital demo payments are currently disabled.');
    err.statusCode = 403;
    throw err;
  }

  if (!['DEMO_UPI', 'DEMO_CARD'].includes(order.paymentMethod)) {
    const err = new Error(`Order paymentMethod '${order.paymentMethod}' requires Cash on Pickup, not online demo settlement.`);
    err.statusCode = 400;
    throw err;
  }

  if (order.paymentStatus === 'PAID') {
    const err = new Error('Payment for this order has already been completed.');
    err.statusCode = 409;
    throw err;
  }

  if (simulateOutcome === 'FAILURE') {
    const failedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        studentId: userId,
        paymentStatus: { $in: ['PENDING', 'FAILED'] },
        status: { $nin: ['CANCELLED', 'REJECTED', 'COMPLETED'] },
      },
      {
        $set: {
          paymentStatus: 'FAILED',
          isDemoPayment: true,
        },
      },
      { new: true }
    );

    return {
      statusCode: 402,
      payload: {
        success: false,
        simulatedFailure: true,
        retryable: true,
        simulation: true,
        module: 'SKIP_THE_QUEUE',
        disclaimer: DISCLAIMER,
        paymentMethod: order.paymentMethod,
        paymentStatus: failedOrder?.paymentStatus || 'FAILED',
        message: 'Simulated payment failure recorded. No real money was charged — click Retry to try again.',
        order: failedOrder || order,
      },
    };
  }

  const prefix = order.paymentMethod === 'DEMO_CARD' ? 'DEMO-CARD' : 'DEMO-UPI';
  const ref = buildReference(prefix, order.orderNumber);

  const paidOrder = await Order.findOneAndUpdate(
    {
      _id: order._id,
      studentId: userId,
      paymentMethod: order.paymentMethod,
      paymentStatus: { $in: ['PENDING', 'FAILED'] },
      status: { $nin: ['CANCELLED', 'REJECTED', 'COMPLETED'] },
    },
    {
      $set: {
        paymentStatus: 'PAID',
        isDemoPayment: true,
        paidAt: new Date(),
        paymentConfirmedBy: userId,
        demoPaymentReference: ref,
      },
    },
    { new: true }
  );

  if (!paidOrder) {
    const err = new Error('Order payment state changed concurrently or was already completed.');
    err.statusCode = 409;
    throw err;
  }

  return {
    statusCode: 200,
    payload: {
      success: true,
      simulation: true,
      module: 'SKIP_THE_QUEUE',
      disclaimer: DISCLAIMER,
      paymentMethod: paidOrder.paymentMethod,
      paymentStatus: paidOrder.paymentStatus,
      reference: ref,
      amountRupees: Number(paidOrder.total).toFixed(2),
      order: paidOrder,
    },
  };
};

const processMinuteManDemoPayment = async ({
  orderId,
  method,
  simulateOutcome,
  userId,
  idempotencyKey,
}) => {
  const normalizedMethod = normalizeRequestedMethod(method);
  const canonicalMethod =
    normalizedMethod === 'CASH_ON_DELIVERY' ? 'PAY_AFTER_DELIVERY' : normalizedMethod;

  if (!['DEMO_UPI', 'DEMO_CARD', 'PAY_AFTER_DELIVERY', 'PREPAID'].includes(canonicalMethod)) {
    const err = new Error('Unsupported payment method for Minute Man.');
    err.statusCode = 400;
    throw err;
  }

  if (!isValidObjectIdHex(orderId)) {
    const err = new Error('Invalid Minute Man order ID');
    err.statusCode = 400;
    throw err;
  }

  const order = await MinuteManOrder.findById(orderId);
  if (!order) {
    const err = new Error('Minute Man order not found');
    err.statusCode = 404;
    throw err;
  }

  if (order.studentId.toString() !== userId.toString()) {
    const err = new Error('Not authorized to process payment for another user order');
    err.statusCode = 403;
    throw err;
  }

  if (canonicalMethod === 'PAY_AFTER_DELIVERY') {
    return {
      statusCode: 200,
      payload: {
        success: true,
        simulation: true,
        module: 'MINUTE_MAN',
        disclaimer: DISCLAIMER,
        paymentMethod: 'CASH_ON_DELIVERY',
        paymentMode: order.paymentMode,
        paymentStatus: order.paymentStatus,
        settlementType: 'PAY_ON_HANDOVER',
        order,
      },
    };
  }

  if (order.paymentStatus === 'PAID') {
    const err = new Error('Order has already been marked as PAID.');
    err.statusCode = 409;
    throw err;
  }

  if (['CANCELLED', 'REJECTED', 'EXPIRED', 'PAYMENT_FAILED'].includes(order.orderStatus)) {
    const err = new Error(`Cannot pay for Minute Man order in '${order.orderStatus}' status`);
    err.statusCode = 400;
    throw err;
  }

  if (simulateOutcome === 'FAILURE') {
    return {
      statusCode: 402,
      payload: {
        success: false,
        simulatedFailure: true,
        retryable: true,
        simulation: true,
        module: 'MINUTE_MAN',
        disclaimer: DISCLAIMER,
        paymentMethod: canonicalMethod,
        paymentStatus: order.paymentStatus,
        message: 'Simulated payment failure recorded. No charge occurred — retry demo payment or cancel order.',
        order,
      },
    };
  }

  const amountPaise = Number(order.total);
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    const err = new Error('Invalid server order total in paise.');
    err.statusCode = 400;
    throw err;
  }

  const refPrefix = canonicalMethod === 'DEMO_CARD' ? 'DEMO-CARD' : 'DEMO-UPI';
  const gatewayRef = buildReference(refPrefix, order.orderNumber);

  if (order.paymentMode === 'PREPAID') {
    const mockGateway = new MockGateway();
    const initKey =
      idempotencyKey || `demo_${order._id}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const initiated = await PaymentService.initiatePrepaidPayment({
      orderId: order._id,
      userId,
      idempotencyKey: initKey,
      gatewayOverride: mockGateway,
    });

    const mockPaymentId = `mock_pay_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    const mockSignature = `mock_sig_${initiated.gatewayOrderId}_${mockPaymentId}`;
    mockGateway.setMockPayment(mockPaymentId, {
      orderId: initiated.gatewayOrderId,
      amount: initiated.amount,
      currency: 'INR',
      status: 'captured',
      captured: true,
      method: canonicalMethod === 'DEMO_CARD' ? 'card' : 'upi',
    });

    const verified = await PaymentService.verifyPrepaidPayment({
      paymentId: initiated.paymentId,
      razorpayPaymentId: mockPaymentId,
      razorpayOrderId: initiated.gatewayOrderId,
      razorpaySignature: mockSignature,
      userId,
      gatewayOverride: mockGateway,
    });

    return {
      statusCode: 200,
      payload: {
        success: true,
        simulation: true,
        module: 'MINUTE_MAN',
        disclaimer: DISCLAIMER,
        paymentMethod: canonicalMethod,
        paymentMode: order.paymentMode,
        paymentStatus: verified.order?.paymentStatus || 'PAID',
        reference: initiated.transactionId || gatewayRef,
        amountPaise,
        amountRupees: (amountPaise / 100).toFixed(2),
        payment: verified.payment,
        order: verified.order,
      },
    };
  }

  // PAY_AFTER_DELIVERY online settlement
  const txnId = `MM-TXN-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const payment = await MinuteManPayment.create({
    transactionId: txnId,
    orderId: order._id,
    studentId: userId,
    amount: amountPaise,
    paymentMode: order.paymentMode,
    status: 'PAID',
    gatewayProvider: 'MOCK_SIMULATOR',
    gatewayPaymentId: gatewayRef,
    signatureVerified: true,
    idempotencyKey: idempotencyKey || null,
    verifiedAt: new Date(),
    paidAt: new Date(),
  });

  const updatedOrder = await MinuteManOrder.findByIdAndUpdate(
    order._id,
    {
      $set: {
        paymentStatus: 'PAID',
        paidAt: new Date(),
      },
    },
    { new: true }
  );

  return {
    statusCode: 200,
    payload: {
      success: true,
      simulation: true,
      module: 'MINUTE_MAN',
      disclaimer: DISCLAIMER,
      paymentMethod: canonicalMethod,
      paymentMode: order.paymentMode,
      paymentStatus: 'PAID',
      reference: txnId,
      amountPaise,
      amountRupees: (amountPaise / 100).toFixed(2),
      payment,
      order: updatedOrder,
    },
  };
};

const processUnifiedDemoPayment = async ({
  module,
  orderId,
  method,
  simulateOutcome = 'SUCCESS',
  userId,
  idempotencyKey = null,
}) => {
  assertSimulationAllowed();

  const normalizedModule = String(module || '').trim().toUpperCase();
  const normalizedOutcome = normalizeOutcome(simulateOutcome);

  if (!orderId) {
    const err = new Error('orderId is required');
    err.statusCode = 400;
    throw err;
  }

  if (normalizedModule === 'SKIP_THE_QUEUE') {
    return processSkipTheQueueDemoPayment({
      orderId,
      method,
      simulateOutcome: normalizedOutcome,
      userId,
    });
  }

  if (normalizedModule === 'MINUTE_MAN') {
    return processMinuteManDemoPayment({
      orderId,
      method,
      simulateOutcome: normalizedOutcome,
      userId,
      idempotencyKey,
    });
  }

  const err = new Error('Invalid module. Expected SKIP_THE_QUEUE or MINUTE_MAN.');
  err.statusCode = 400;
  throw err;
};

module.exports = {
  DISCLAIMER,
  getUnifiedDemoPaymentConfig,
  processUnifiedDemoPayment,
};
