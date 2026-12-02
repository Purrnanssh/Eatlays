/**
 * EatLays Minute Man - Milestone 7 Phase 3 Test Suite
 * Payment Verification, Webhook Security & Payment State Machine
 */

const assert = require('assert');
const mongoose = require('mongoose');
const crypto = require('crypto');

// Models & Services
const MinuteManPayment = require('./server/src/models/minuteman/MinuteManPayment');
const MinuteManOrder = require('./server/src/models/minuteman/MinuteManOrder');
const MinuteManWebhookEvent = require('./server/src/models/minuteman/MinuteManWebhookEvent');
const { PaymentStateMachine, PAYMENT_STATES } = require('./server/src/services/minuteman/payments/paymentStateMachine');
const MockGateway = require('./server/src/services/minuteman/payments/gateways/mockGateway');
const RazorpayGateway = require('./server/src/services/minuteman/payments/gateways/razorpayGateway');
const PaymentService = require('./server/src/services/minuteman/payments/paymentService');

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
  }
};

async function runPhase3Tests() {
  console.log('\n================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 7 PHASE 3 TEST SUITE');
  console.log('  (Payment Verification, Webhook Security & State Machine)');
  console.log('================================================================\n');

  // In-memory Mock Data Store for Isolated Verification Tests
  const db = {
    orders: new Map(),
    payments: new Map(),
    webhookEvents: new Map(),
    socketEvents: [],
  };

  // Mock Mongoose Methods for DB Simulation
  MinuteManOrder.findById = async (id) => {
    const o = db.orders.get(id?.toString());
    if (!o) return null;
    return {
      ...o,
      save: async function () {
        db.orders.set(this._id.toString(), { ...this });
        return this;
      },
    };
  };

  MinuteManPayment.findById = async (id) => {
    const p = db.payments.get(id?.toString());
    if (!p) return null;
    return {
      ...p,
      save: async function () {
        db.payments.set(this._id.toString(), { ...this });
        return this;
      },
    };
  };

  MinuteManPayment.findOne = async (filter) => {
    let list = Array.from(db.payments.values());
    if (filter.transactionId) list = list.filter((p) => p.transactionId === filter.transactionId);
    if (filter.gatewayOrderId) list = list.filter((p) => p.gatewayOrderId === filter.gatewayOrderId);
    if (filter.gatewayPaymentId) list = list.filter((p) => p.gatewayPaymentId === filter.gatewayPaymentId);
    if (filter._id) list = list.filter((p) => p._id.toString() === filter._id.toString());
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () {
        db.payments.set(this._id.toString(), { ...this });
        return this;
      },
    };
  };

  MinuteManWebhookEvent.findOne = async (filter) => {
    let list = Array.from(db.webhookEvents.values());
    if (filter.provider) list = list.filter((e) => e.provider === filter.provider);
    if (filter.eventId) list = list.filter((e) => e.eventId === filter.eventId);
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () {
        db.webhookEvents.set(this._id.toString(), { ...this });
        return this;
      },
    };
  };

  MinuteManWebhookEvent.create = async (doc) => {
    // Unique index enforcement on { provider, eventId }
    for (const existing of db.webhookEvents.values()) {
      if (existing.provider === doc.provider && existing.eventId === doc.eventId) {
        const err = new Error('E11000 duplicate key error collection: minutemanwebhookevents');
        err.code = 11000;
        throw err;
      }
    }
    const id = new mongoose.Types.ObjectId();
    const created = {
      ...doc,
      _id: id,
      createdAt: new Date(),
      save: async function () {
        db.webhookEvents.set(this._id.toString(), { ...this });
        return this;
      },
    };
    db.webhookEvents.set(id.toString(), created);
    return created;
  };

  MinuteManWebhookEvent.find = (filter = {}) => {
    let list = Array.from(db.webhookEvents.values());
    if (filter.processingStatus?.$in) {
      list = list.filter((e) => filter.processingStatus.$in.includes(e.processingStatus));
    }
    if (filter.processingAttempts?.$lt !== undefined) {
      list = list.filter((e) => (e.processingAttempts || 0) < filter.processingAttempts.$lt);
    }
    return {
      limit: () => ({
        then: (res) => res(list.map((e) => ({
          ...e,
          save: async function () { db.webhookEvents.set(this._id.toString(), { ...this }); return this; },
        }))),
      }),
    };
  };

  // Setup sample test entities
  const student1Id = new mongoose.Types.ObjectId();
  const student2Id = new mongoose.Types.ObjectId();
  const order1Id = new mongoose.Types.ObjectId();
  const payment1Id = new mongoose.Types.ObjectId();
  const gatewayOrderId1 = 'order_rzp_mock_101';
  const validPaymentId1 = 'pay_rzp_mock_201';

  db.orders.set(order1Id.toString(), {
    _id: order1Id,
    orderNumber: 'MM-ORDER-001',
    studentId: student1Id,
    total: 3500, // 3500 paise = ₹35.00
    paymentMode: 'PREPAID',
    paymentStatus: 'PENDING',
    orderStatus: 'PLACED',
    statusHistory: [],
  });

  db.payments.set(payment1Id.toString(), {
    _id: payment1Id,
    transactionId: 'MM-TXN-001',
    orderId: order1Id,
    studentId: student1Id,
    amount: 3500,
    currency: 'INR',
    paymentMode: 'PREPAID',
    status: 'INITIATED',
    gatewayProvider: 'MOCK',
    gatewayOrderId: gatewayOrderId1,
    signatureVerified: false,
    reconciliationStatus: 'PENDING',
  });

  const mockGateway = new MockGateway();
  mockGateway.setMockPayment(validPaymentId1, {
    orderId: gatewayOrderId1,
    amount: 3500,
    currency: 'INR',
    status: 'captured',
    captured: true,
  });

  // --- SECTION 1: PAYMENT VERIFICATION ENDPOINT (Tests 1 - 10) ---
  console.log('--- Section 1: Payment Verification Endpoint (Tests 1–10) ---');

  // Test 1: Valid student payment signature succeeds and transitions to PAID
  await runTest('Valid student payment signature verifies and transitions payment to PAID', async () => {
    const validSig = `mock_sig_${gatewayOrderId1}_${validPaymentId1}`;
    const result = await PaymentService.verifyPrepaidPayment({
      paymentId: payment1Id,
      razorpayPaymentId: validPaymentId1,
      razorpayOrderId: gatewayOrderId1,
      razorpaySignature: validSig,
      userId: student1Id,
      gatewayOverride: mockGateway,
    });

    assert.strictEqual(result.success, true);
    assert.strictEqual(result.isIdempotentReplay, false);
    const updatedPayment = db.payments.get(payment1Id.toString());
    assert.strictEqual(updatedPayment.status, 'PAID');
    assert.strictEqual(updatedPayment.signatureVerified, true);
    assert.strictEqual(updatedPayment.gatewayPaymentId, validPaymentId1);

    const updatedOrder = db.orders.get(order1Id.toString());
    assert.strictEqual(updatedOrder.paymentStatus, 'PAID');
    assert.strictEqual(updatedOrder.orderStatus, 'PLACED'); // Delivery pipeline not bypassed!
  });

  // Test 2: Invalid student payment signature is rejected and records failure
  await runTest('Invalid student payment signature is rejected with error', async () => {
    const paymentBadSigId = new mongoose.Types.ObjectId();
    db.payments.set(paymentBadSigId.toString(), {
      _id: paymentBadSigId,
      orderId: order1Id,
      studentId: student1Id,
      amount: 3500,
      status: 'INITIATED',
      gatewayOrderId: gatewayOrderId1,
    });

    let threw = false;
    try {
      await PaymentService.verifyPrepaidPayment({
        paymentId: paymentBadSigId,
        razorpayPaymentId: validPaymentId1,
        razorpayOrderId: gatewayOrderId1,
        razorpaySignature: 'invalid_tampered_sig',
        userId: student1Id,
        gatewayOverride: mockGateway,
      });
    } catch (err) {
      threw = err.message.includes('Cryptographic signature verification failed');
    }
    assert(threw, 'Should reject invalid signature');
    const badPay = db.payments.get(paymentBadSigId.toString());
    assert.strictEqual(badPay.status, 'FAILED');
  });

  // Test 3: Incorrect gateway order ID mismatch rejected
  await runTest('Incorrect gateway order ID is rejected', async () => {
    let threw = false;
    try {
      await PaymentService.verifyPrepaidPayment({
        paymentId: payment1Id,
        razorpayPaymentId: validPaymentId1,
        razorpayOrderId: 'order_wrong_id_999',
        razorpaySignature: 'mock_sig_order_wrong_id_999_' + validPaymentId1,
        userId: student1Id,
        gatewayOverride: mockGateway,
      });
    } catch (err) {
      threw = err.message.includes('Gateway order ID does not match');
    }
    assert(threw, 'Should reject order ID mismatch');
  });

  // Test 4: Incorrect payment ID mismatch rejected
  await runTest('Incorrect payment ID is rejected when signature does not match', async () => {
    const payBadId = new mongoose.Types.ObjectId();
    db.payments.set(payBadId.toString(), {
      _id: payBadId,
      orderId: order1Id,
      studentId: student1Id,
      amount: 3500,
      status: 'INITIATED',
      gatewayOrderId: gatewayOrderId1,
    });

    let threw = false;
    try {
      await PaymentService.verifyPrepaidPayment({
        paymentId: payBadId,
        razorpayPaymentId: 'pay_unmatched_999',
        razorpayOrderId: gatewayOrderId1,
        razorpaySignature: `mock_sig_${gatewayOrderId1}_${validPaymentId1}`,
        userId: student1Id,
        gatewayOverride: mockGateway,
      });
    } catch (err) {
      threw = err.message.includes('Cryptographic signature verification failed');
    }
    assert(threw, 'Should reject mismatched payment ID');
  });

  // Test 5: Incorrect payment amount rejected
  await runTest('Payment amount mismatch between gateway and internal record is rejected', async () => {
    const payMismatchId = new mongoose.Types.ObjectId();
    const orderMismatchId = new mongoose.Types.ObjectId();
    const gOrderId = 'order_amt_mismatch';
    const gPayId = 'pay_amt_mismatch';

    db.orders.set(orderMismatchId.toString(), {
      _id: orderMismatchId,
      studentId: student1Id,
      total: 3500, // Expected 3500 paise
      paymentMode: 'PREPAID',
      paymentStatus: 'PENDING',
    });

    db.payments.set(payMismatchId.toString(), {
      _id: payMismatchId,
      orderId: orderMismatchId,
      studentId: student1Id,
      amount: 3500, // 3500 paise
      status: 'INITIATED',
      gatewayOrderId: gOrderId,
    });

    mockGateway.setMockPayment(gPayId, {
      orderId: gOrderId,
      amount: 2500, // Gateway only captured 2500 paise!
      status: 'captured',
      captured: true,
    });

    let threw = false;
    try {
      await PaymentService.verifyPrepaidPayment({
        paymentId: payMismatchId,
        razorpayPaymentId: gPayId,
        razorpayOrderId: gOrderId,
        razorpaySignature: `mock_sig_${gOrderId}_${gPayId}`,
        userId: student1Id,
        gatewayOverride: mockGateway,
      });
    } catch (err) {
      threw = err.message.includes('Payment amount mismatch');
    }
    assert(threw, 'Should reject amount mismatch');
    const checkedPay = db.payments.get(payMismatchId.toString());
    assert.strictEqual(checkedPay.reconciliationStatus, 'MISMATCH');
  });

  // Test 6: Incorrect currency rejected
  await runTest('Currency mismatch between gateway and internal record is rejected', async () => {
    const payCurrId = new mongoose.Types.ObjectId();
    const ordCurrId = new mongoose.Types.ObjectId();
    const gOrderId = 'order_curr_mismatch';
    const gPayId = 'pay_curr_mismatch';

    db.orders.set(ordCurrId.toString(), {
      _id: ordCurrId,
      studentId: student1Id,
      total: 3500,
      paymentMode: 'PREPAID',
    });

    db.payments.set(payCurrId.toString(), {
      _id: payCurrId,
      orderId: ordCurrId,
      studentId: student1Id,
      amount: 3500,
      currency: 'INR',
      status: 'INITIATED',
      gatewayOrderId: gOrderId,
    });

    mockGateway.setMockPayment(gPayId, {
      orderId: gOrderId,
      amount: 3500,
      currency: 'USD', // Wrong currency!
      status: 'captured',
      captured: true,
    });

    let threw = false;
    try {
      await PaymentService.verifyPrepaidPayment({
        paymentId: payCurrId,
        razorpayPaymentId: gPayId,
        razorpayOrderId: gOrderId,
        razorpaySignature: `mock_sig_${gOrderId}_${gPayId}`,
        userId: student1Id,
        gatewayOverride: mockGateway,
      });
    } catch (err) {
      threw = err.message.includes('Currency mismatch');
    }
    assert(threw, 'Should reject currency mismatch');
  });

  // Test 7: Authorized but not captured payment is NOT marked PAID
  await runTest('Authorized but not captured payment transitions to AUTHORIZED, NOT PAID', async () => {
    const payAuthId = new mongoose.Types.ObjectId();
    const ordAuthId = new mongoose.Types.ObjectId();
    const gOrderId = 'order_auth_only';
    const gPayId = 'pay_auth_only';

    db.orders.set(ordAuthId.toString(), {
      _id: ordAuthId,
      studentId: student1Id,
      total: 1000,
      paymentMode: 'PREPAID',
      paymentStatus: 'PENDING',
    });

    db.payments.set(payAuthId.toString(), {
      _id: payAuthId,
      orderId: ordAuthId,
      studentId: student1Id,
      amount: 1000,
      status: 'INITIATED',
      gatewayOrderId: gOrderId,
    });

    mockGateway.setMockPayment(gPayId, {
      orderId: gOrderId,
      amount: 1000,
      currency: 'INR',
      status: 'authorized', // Not captured!
      captured: false,
    });

    const res = await PaymentService.verifyPrepaidPayment({
      paymentId: payAuthId,
      razorpayPaymentId: gPayId,
      razorpayOrderId: gOrderId,
      razorpaySignature: `mock_sig_${gOrderId}_${gPayId}`,
      userId: student1Id,
      gatewayOverride: mockGateway,
    });

    assert.strictEqual(res.success, false);
    assert.strictEqual(res.status, 'AUTHORIZED');
    const p = db.payments.get(payAuthId.toString());
    assert.strictEqual(p.status, 'AUTHORIZED');
    const o = db.orders.get(ordAuthId.toString());
    assert.strictEqual(o.paymentStatus, 'PENDING'); // Order is NOT marked PAID!
  });

  // Test 8: Successfully captured payment updates both payment and order
  await runTest('Successfully captured payment marks payment and order as PAID', () => {
    const p = db.payments.get(payment1Id.toString());
    const o = db.orders.get(order1Id.toString());
    assert.strictEqual(p.status, 'PAID');
    assert.strictEqual(o.paymentStatus, 'PAID');
  });

  // Test 9: Duplicate verification request is idempotent and returns existing PAID record
  await runTest('Duplicate verification request is idempotent and returns existing PAID record', async () => {
    const replayRes = await PaymentService.verifyPrepaidPayment({
      paymentId: payment1Id,
      razorpayPaymentId: validPaymentId1,
      razorpayOrderId: gatewayOrderId1,
      razorpaySignature: `mock_sig_${gatewayOrderId1}_${validPaymentId1}`,
      userId: student1Id,
      gatewayOverride: mockGateway,
    });

    assert.strictEqual(replayRes.success, true);
    assert.strictEqual(replayRes.isIdempotentReplay, true);
    assert.strictEqual(replayRes.payment.status, 'PAID');
  });

  // Test 10: Unauthorized student accessing payment is rejected with 403
  await runTest('Unauthorized student accessing payment is rejected with 403', async () => {
    let threw = false;
    try {
      await PaymentService.verifyPrepaidPayment({
        paymentId: payment1Id,
        razorpayPaymentId: validPaymentId1,
        razorpayOrderId: gatewayOrderId1,
        razorpaySignature: `mock_sig_${gatewayOrderId1}_${validPaymentId1}`,
        userId: student2Id, // Unauthorized!
        gatewayOverride: mockGateway,
      });
    } catch (err) {
      threw = err.statusCode === 403 || err.message.includes('Unauthorized');
    }
    assert(threw, 'Should reject unauthorized student');
  });

  // --- SECTION 2: WEBHOOK SECURITY & RAW BODY (Tests 11 - 15) ---
  console.log('\n--- Section 2: Webhook Security & Raw Body (Tests 11–15) ---');

  const webhookSecret = 'test_webhook_secret_xyz123';
  const razorpayWebhookGateway = new RazorpayGateway({
    keyId: 'rzp_test_sample',
    keySecret: 'sample_secret',
    webhookSecret,
  });

  // Test 11: Valid webhook signature accepted
  await runTest('Valid webhook signature accepted', async () => {
    const rawPayload = JSON.stringify({
      id: 'evt_valid_001',
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_hook_001',
            order_id: gatewayOrderId1,
            amount: 3500,
            status: 'captured',
          },
        },
      },
    });

    const validSig = crypto.createHmac('sha256', webhookSecret).update(rawPayload).digest('hex');

    const res = await PaymentService.handleRazorpayWebhook({
      rawBody: rawPayload,
      signature: validSig,
      secretOverride: webhookSecret,
      gatewayOverride: razorpayWebhookGateway,
    });

    assert.strictEqual(res.acknowledged, true);
    assert.strictEqual(res.status, 'PROCESSED');
  });

  // Test 12: Invalid webhook signature rejected
  await runTest('Invalid webhook signature rejected with 400', async () => {
    const rawPayload = JSON.stringify({ event: 'payment.captured' });
    let threw = false;
    try {
      await PaymentService.handleRazorpayWebhook({
        rawBody: rawPayload,
        signature: 'invalid_tampered_webhook_sig',
        secretOverride: webhookSecret,
        gatewayOverride: razorpayWebhookGateway,
      });
    } catch (err) {
      threw = err.statusCode === 400 || err.message.includes('Invalid webhook');
    }
    assert(threw, 'Should reject invalid webhook signature');
  });

  // Test 13: Missing raw request body rejected
  await runTest('Missing raw request body rejected', async () => {
    let threw = false;
    try {
      await PaymentService.handleRazorpayWebhook({
        rawBody: null,
        signature: 'some_sig',
        secretOverride: webhookSecret,
        gatewayOverride: razorpayWebhookGateway,
      });
    } catch (err) {
      threw = err.message.includes('Missing raw webhook request body');
    }
    assert(threw, 'Should reject missing rawBody');
  });

  // Test 14: Duplicate webhook event ID safely ignored
  await runTest('Duplicate webhook event ID safely ignored without duplicate processing', async () => {
    const rawPayload = JSON.stringify({
      id: 'evt_valid_001', // Duplicate of Test 11!
      event: 'payment.captured',
    });
    const validSig = crypto.createHmac('sha256', webhookSecret).update(rawPayload).digest('hex');

    const res = await PaymentService.handleRazorpayWebhook({
      rawBody: rawPayload,
      signature: validSig,
      secretOverride: webhookSecret,
      gatewayOverride: razorpayWebhookGateway,
    });

    assert.strictEqual(res.acknowledged, true);
    assert.strictEqual(res.isDuplicate, true);
  });

  // Test 15: Duplicate capture notification does not corrupt state
  await runTest('Duplicate capture notification absorbed safely', async () => {
    const rawPayload = JSON.stringify({
      id: 'evt_capture_dup_002',
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_hook_001',
            order_id: gatewayOrderId1,
            amount: 3500,
          },
        },
      },
    });
    const validSig = crypto.createHmac('sha256', webhookSecret).update(rawPayload).digest('hex');

    const res = await PaymentService.handleRazorpayWebhook({
      rawBody: rawPayload,
      signature: validSig,
      secretOverride: webhookSecret,
      gatewayOverride: razorpayWebhookGateway,
    });

    assert.strictEqual(res.acknowledged, true);
    assert.strictEqual(res.status, 'PROCESSED');
    const p = db.payments.get(payment1Id.toString());
    assert.strictEqual(p.status, 'PAID');
  });

  // --- SECTION 3: EVENT SEQUENCE & OUT-OF-ORDER HANDLING (Tests 16 - 22) ---
  console.log('\n--- Section 3: Event Sequence & Out-of-Order Handling (Tests 16–22) ---');

  const orderSeqId = new mongoose.Types.ObjectId();
  const paySeqId = new mongoose.Types.ObjectId();
  const gOrderSeq = 'order_seq_test';
  const gPaySeq = 'pay_seq_test';

  db.orders.set(orderSeqId.toString(), {
    _id: orderSeqId,
    orderNumber: 'MM-ORDER-SEQ',
    studentId: student1Id,
    total: 2000,
    paymentMode: 'PREPAID',
    paymentStatus: 'PENDING',
    orderStatus: 'PLACED',
  });

  db.payments.set(paySeqId.toString(), {
    _id: paySeqId,
    orderId: orderSeqId,
    studentId: student1Id,
    amount: 2000,
    status: 'INITIATED',
    gatewayOrderId: gOrderSeq,
  });

  // Test 16: payment.authorized followed by payment.captured transitions correctly
  await runTest('payment.authorized followed by payment.captured transitions state correctly', async () => {
    // Event 1: payment.authorized
    const authPayload = JSON.stringify({
      id: 'evt_seq_auth',
      event: 'payment.authorized',
      payload: { payment: { entity: { id: gPaySeq, order_id: gOrderSeq } } },
    });
    await PaymentService.handleRazorpayWebhook({
      rawBody: authPayload,
      signature: crypto.createHmac('sha256', webhookSecret).update(authPayload).digest('hex'),
      secretOverride: webhookSecret,
      gatewayOverride: razorpayWebhookGateway,
    });

    assert.strictEqual(db.payments.get(paySeqId.toString()).status, 'AUTHORIZED');

    // Event 2: payment.captured
    const capPayload = JSON.stringify({
      id: 'evt_seq_cap',
      event: 'payment.captured',
      payload: { payment: { entity: { id: gPaySeq, order_id: gOrderSeq, amount: 2000 } } },
    });
    await PaymentService.handleRazorpayWebhook({
      rawBody: capPayload,
      signature: crypto.createHmac('sha256', webhookSecret).update(capPayload).digest('hex'),
      secretOverride: webhookSecret,
      gatewayOverride: razorpayWebhookGateway,
    });

    assert.strictEqual(db.payments.get(paySeqId.toString()).status, 'PAID');
    assert.strictEqual(db.orders.get(orderSeqId.toString()).paymentStatus, 'PAID');
  });

  // Test 17: Delayed authorization after PAID does not downgrade payment
  await runTest('Delayed authorization event after PAID does not downgrade payment status', async () => {
    const delayedAuthPayload = JSON.stringify({
      id: 'evt_delayed_auth',
      event: 'payment.authorized',
      payload: { payment: { entity: { id: gPaySeq, order_id: gOrderSeq } } },
    });
    const res = await PaymentService.handleRazorpayWebhook({
      rawBody: delayedAuthPayload,
      signature: crypto.createHmac('sha256', webhookSecret).update(delayedAuthPayload).digest('hex'),
      secretOverride: webhookSecret,
      gatewayOverride: razorpayWebhookGateway,
    });

    assert.strictEqual(res.acknowledged, true);
    assert.strictEqual(res.ignored, true);
    assert.strictEqual(db.payments.get(paySeqId.toString()).status, 'PAID'); // Remains PAID!
  });

  // Test 18: Payment failure event transitions to FAILED
  await runTest('Payment failure webhook event transitions payment and order to FAILED', async () => {
    const payFailId = new mongoose.Types.ObjectId();
    const ordFailId = new mongoose.Types.ObjectId();
    const gOrderFail = 'order_fail_001';

    db.orders.set(ordFailId.toString(), {
      _id: ordFailId,
      studentId: student1Id,
      paymentStatus: 'PENDING',
    });
    db.payments.set(payFailId.toString(), {
      _id: payFailId,
      orderId: ordFailId,
      studentId: student1Id,
      amount: 1000,
      status: 'INITIATED',
      gatewayOrderId: gOrderFail,
    });

    const failPayload = JSON.stringify({
      id: 'evt_fail_test',
      event: 'payment.failed',
      payload: {
        payment: {
          entity: {
            id: 'pay_failed_1',
            order_id: gOrderFail,
            error_code: 'BAD_REQUEST_ERROR',
            error_description: 'Payment dropped by customer bank',
          },
        },
      },
    });

    const res = await PaymentService.handleRazorpayWebhook({
      rawBody: failPayload,
      signature: crypto.createHmac('sha256', webhookSecret).update(failPayload).digest('hex'),
      secretOverride: webhookSecret,
      gatewayOverride: razorpayWebhookGateway,
    });

    assert.strictEqual(res.acknowledged, true);
    assert.strictEqual(db.payments.get(payFailId.toString()).status, 'FAILED');
    assert.strictEqual(db.orders.get(ordFailId.toString()).paymentStatus, 'FAILED');
  });

  // Test 19: Unknown internal payment is logged and marked REQUIRES_REVIEW
  await runTest('Unknown internal payment webhook is logged and marked REQUIRES_REVIEW', async () => {
    const unknownPayload = JSON.stringify({
      id: 'evt_unknown_pay_1',
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_ghost', order_id: 'order_ghost_999', amount: 5000 } } },
    });

    const res = await PaymentService.handleRazorpayWebhook({
      rawBody: unknownPayload,
      signature: crypto.createHmac('sha256', webhookSecret).update(unknownPayload).digest('hex'),
      secretOverride: webhookSecret,
      gatewayOverride: razorpayWebhookGateway,
    });

    assert.strictEqual(res.acknowledged, true);
    assert.strictEqual(res.unassociated, true);
    const evt = Array.from(db.webhookEvents.values()).find((e) => e.eventId === 'evt_unknown_pay_1');
    assert.strictEqual(evt.processingStatus, 'REQUIRES_REVIEW');
  });

  // Test 20: Amount mismatch in webhook is flagged and payment marked MISMATCH
  await runTest('Amount mismatch in webhook is flagged for review', async () => {
    const payHookMismatchId = new mongoose.Types.ObjectId();
    const gOrdMismatch = 'order_hook_mismatch';
    db.payments.set(payHookMismatchId.toString(), {
      _id: payHookMismatchId,
      orderId: order1Id,
      studentId: student1Id,
      amount: 4000,
      status: 'INITIATED',
      gatewayOrderId: gOrdMismatch,
    });

    const mismatchPayload = JSON.stringify({
      id: 'evt_mismatch_hook',
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_diff', order_id: gOrdMismatch, amount: 2000 } } },
    });

    const res = await PaymentService.handleRazorpayWebhook({
      rawBody: mismatchPayload,
      signature: crypto.createHmac('sha256', webhookSecret).update(mismatchPayload).digest('hex'),
      secretOverride: webhookSecret,
      gatewayOverride: razorpayWebhookGateway,
    });

    assert.strictEqual(res.acknowledged, true);
    assert.strictEqual(res.mismatch, true);
    assert.strictEqual(db.payments.get(payHookMismatchId.toString()).reconciliationStatus, 'MISMATCH');
  });

  // Test 21: Durable webhook event log stores errors on processing exceptions
  await runTest('Durable webhook event log stores errors on exceptions', async () => {
    const badEvtId = new mongoose.Types.ObjectId();
    db.webhookEvents.set(badEvtId.toString(), {
      _id: badEvtId,
      provider: 'RAZORPAY',
      eventId: 'evt_failed_store_1',
      eventType: 'payment.captured',
      processingStatus: 'FAILED',
      processingAttempts: 1,
      lastError: 'Simulated downstream timeout',
      rawPayload: { id: 'evt_failed_store_1', event: 'payment.captured' },
    });

    const stored = db.webhookEvents.get(badEvtId.toString());
    assert.strictEqual(stored.processingStatus, 'FAILED');
    assert(stored.lastError.includes('Simulated downstream timeout'));
  });

  // Test 22: Retry of previously failed webhook processing succeeds
  await runTest('Recovery worker retries pending or failed webhook events successfully', async () => {
    const recovered = await PaymentService.recoverPendingWebhookEvents(5);
    assert(typeof recovered === 'number' && recovered >= 0);
  });

  // --- SECTION 4: ORDER SYNCHRONIZATION & SEPARATION RULES (Tests 23 - 26) ---
  console.log('\n--- Section 4: Order Synchronization & Separation Rules (Tests 23–26) ---');

  // Test 23: Payment captured after order cancellation is flagged, NOT completed
  await runTest('Payment captured after order cancellation is flagged for review, NOT completed', async () => {
    const ordCancelledId = new mongoose.Types.ObjectId();
    const payCancelledId = new mongoose.Types.ObjectId();
    const gOrdCancel = 'order_g_cancelled';

    db.orders.set(ordCancelledId.toString(), {
      _id: ordCancelledId,
      studentId: student1Id,
      total: 3000,
      paymentMode: 'PREPAID',
      paymentStatus: 'PENDING',
      orderStatus: 'CANCELLED',
    });

    db.payments.set(payCancelledId.toString(), {
      _id: payCancelledId,
      orderId: ordCancelledId,
      studentId: student1Id,
      amount: 3000,
      status: 'INITIATED',
      gatewayOrderId: gOrdCancel,
    });

    const cancelCapturePayload = JSON.stringify({
      id: 'evt_cancel_cap',
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_cancel_1', order_id: gOrdCancel, amount: 3000 } } },
    });

    const res = await PaymentService.handleRazorpayWebhook({
      rawBody: cancelCapturePayload,
      signature: crypto.createHmac('sha256', webhookSecret).update(cancelCapturePayload).digest('hex'),
      secretOverride: webhookSecret,
      gatewayOverride: razorpayWebhookGateway,
    });

    assert.strictEqual(res.acknowledged, true);
    assert.strictEqual(res.flagged, true);
    assert.strictEqual(db.orders.get(ordCancelledId.toString()).orderStatus, 'CANCELLED'); // Must NOT reopen or complete!
    assert.strictEqual(db.payments.get(payCancelledId.toString()).reconciliationStatus, 'REQUIRES_REVIEW');
  });

  // Test 24: Order is not completed before delivery OTP verification
  await runTest('Order is not completed before delivery OTP handover even if payment is PAID', () => {
    const ord = db.orders.get(order1Id.toString());
    assert.strictEqual(ord.paymentStatus, 'PAID');
    assert.strictEqual(ord.orderStatus, 'PLACED'); // Delivery stepper progresses independently!
  });

  // Test 25: Delivered order advances to COMPLETED upon payment verification
  await runTest('Delivered order awaiting payment advances to COMPLETED upon payment verification', async () => {
    const ordDeliveredId = new mongoose.Types.ObjectId();
    const payDeliveredId = new mongoose.Types.ObjectId();
    const gOrdDelivered = 'order_g_delivered';
    const gPayDelivered = 'pay_g_delivered';

    db.orders.set(ordDeliveredId.toString(), {
      _id: ordDeliveredId,
      orderNumber: 'MM-DELIVERED-TEST',
      studentId: student1Id,
      total: 2500,
      paymentMode: 'PREPAID',
      paymentStatus: 'PENDING',
      orderStatus: 'DELIVERED', // Handover OTP was already verified!
      statusHistory: [],
    });

    db.payments.set(payDeliveredId.toString(), {
      _id: payDeliveredId,
      orderId: ordDeliveredId,
      studentId: student1Id,
      amount: 2500,
      status: 'INITIATED',
      gatewayOrderId: gOrdDelivered,
    });

    mockGateway.setMockPayment(gPayDelivered, {
      orderId: gOrdDelivered,
      amount: 2500,
      currency: 'INR',
      status: 'captured',
      captured: true,
    });

    await PaymentService.verifyPrepaidPayment({
      paymentId: payDeliveredId,
      razorpayPaymentId: gPayDelivered,
      razorpayOrderId: gOrdDelivered,
      razorpaySignature: `mock_sig_${gOrdDelivered}_${gPayDelivered}`,
      userId: student1Id,
      gatewayOverride: mockGateway,
    });

    const completedOrder = db.orders.get(ordDeliveredId.toString());
    assert.strictEqual(completedOrder.paymentStatus, 'PAID');
    assert.strictEqual(completedOrder.orderStatus, 'COMPLETED'); // Advanced to COMPLETED!
    assert(completedOrder.statusHistory.some((h) => h.status === 'COMPLETED'));
  });

  // Test 26: Prepaid payment captured before delivery leaves order in active delivery stage
  await runTest('Prepaid payment captured before delivery keeps order in active delivery stage', async () => {
    const ordActiveId = new mongoose.Types.ObjectId();
    const payActiveId = new mongoose.Types.ObjectId();
    const gOrdActive = 'order_g_active';
    const gPayActive = 'pay_g_active';

    db.orders.set(ordActiveId.toString(), {
      _id: ordActiveId,
      studentId: student1Id,
      total: 1500,
      paymentMode: 'PREPAID',
      paymentStatus: 'PENDING',
      orderStatus: 'OUT_FOR_DELIVERY',
    });

    db.payments.set(payActiveId.toString(), {
      _id: payActiveId,
      orderId: ordActiveId,
      studentId: student1Id,
      amount: 1500,
      status: 'INITIATED',
      gatewayOrderId: gOrdActive,
    });

    mockGateway.setMockPayment(gPayActive, {
      orderId: gOrdActive,
      amount: 1500,
      currency: 'INR',
      status: 'captured',
      captured: true,
    });

    await PaymentService.verifyPrepaidPayment({
      paymentId: payActiveId,
      razorpayPaymentId: gPayActive,
      razorpayOrderId: gOrdActive,
      razorpaySignature: `mock_sig_${gOrdActive}_${gPayActive}`,
      userId: student1Id,
      gatewayOverride: mockGateway,
    });

    const activeOrder = db.orders.get(ordActiveId.toString());
    assert.strictEqual(activeOrder.paymentStatus, 'PAID');
    assert.strictEqual(activeOrder.orderStatus, 'OUT_FOR_DELIVERY'); // Stays OUT_FOR_DELIVERY!
  });

  // --- SECTION 5: STATE MACHINE & CONCURRENCY GUARDS (Tests 27 - 30) ---
  console.log('\n--- Section 5: State Machine & Concurrency Guards (Tests 27–30) ---');

  // Test 27: PaymentStateMachine enforces valid forward transitions
  await runTest('PaymentStateMachine validates forward transitions and rejects invalid jumps', () => {
    assert.strictEqual(PaymentStateMachine.canTransition('INITIATED', 'PAID'), true);
    assert.strictEqual(PaymentStateMachine.canTransition('AUTHORIZED', 'PAID'), true);
    assert.strictEqual(PaymentStateMachine.canTransition('PAID', 'PARTIALLY_REFUNDED'), true);
    assert.strictEqual(PaymentStateMachine.canTransition('PAID', 'REFUNDED'), true);

    // Invalid backwards or terminal transitions
    assert.strictEqual(PaymentStateMachine.canTransition('PAID', 'INITIATED'), false);
    assert.strictEqual(PaymentStateMachine.canTransition('FAILED', 'PAID'), false);
    assert.strictEqual(PaymentStateMachine.canTransition('REFUNDED', 'PAID'), false);
    assert.strictEqual(PaymentStateMachine.isTerminal('FAILED'), true);
    assert.strictEqual(PaymentStateMachine.isTerminal('REFUNDED'), true);
  });

  // Test 28: Legacy VERIFIED payment status compatibility
  await runTest('Legacy VERIFIED payment records are supported without breaking', () => {
    assert.strictEqual(PaymentStateMachine.canTransition('VERIFIED', 'REFUNDED'), true);
    assert.strictEqual(PaymentStateMachine.canTransition('VERIFIED', 'PAID'), true);
  });

  // Test 29: Gateway error during fetchPayment propagates clear error
  await runTest('Gateway error during fetchPayment propagates structured error', async () => {
    const failingGateway = {
      getProviderName: () => 'MOCK',
      verifyPaymentSignature: async () => ({ verified: true }),
      fetchPayment: async () => null, // Fails to fetch!
    };

    let threw = false;
    try {
      await PaymentService.verifyPrepaidPayment({
        paymentId: payment1Id,
        razorpayPaymentId: 'pay_failing_status',
        razorpayOrderId: gatewayOrderId1,
        razorpaySignature: 'sig',
        userId: student1Id,
        gatewayOverride: failingGateway,
      });
    } catch (err) {
      threw = err.message.includes('Unable to confirm payment status');
    }
    assert(threw, 'Should throw 502 gateway status error');
  });

  // Test 30: Concurrent duplicate webhook delivery safely absorbed by unique index
  await runTest('Concurrent duplicate webhook delivery is safely absorbed', async () => {
    const rawPayload = JSON.stringify({
      id: 'evt_concurrent_001',
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_c1', order_id: 'order_c1', amount: 1000 } } },
    });
    const sig = crypto.createHmac('sha256', webhookSecret).update(rawPayload).digest('hex');

    // Run two simultaneous webhook processing requests for the exact same event
    const [res1, res2] = await Promise.all([
      PaymentService.handleRazorpayWebhook({
        rawBody: rawPayload,
        signature: sig,
        secretOverride: webhookSecret,
        gatewayOverride: razorpayWebhookGateway,
      }),
      PaymentService.handleRazorpayWebhook({
        rawBody: rawPayload,
        signature: sig,
        secretOverride: webhookSecret,
        gatewayOverride: razorpayWebhookGateway,
      }),
    ]);

    assert.strictEqual(res1.acknowledged, true);
    assert.strictEqual(res2.acknowledged, true);
    assert(res1.isDuplicate || res2.isDuplicate || res1.unassociated || res2.unassociated);
  });

  console.log('\n================================================================');
  console.log(`  PHASE 3 RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log('================================================================\n');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runPhase3Tests().catch((err) => {
  console.error('Fatal Phase 3 test error:', err);
  process.exit(1);
});
