/**
 * EatLays Minute Man - Milestone 7 Phase 2 Test Suite
 * Central Payment Service & Razorpay Gateway Adapter Verification
 */

const assert = require('assert');
const mongoose = require('mongoose');
const crypto = require('crypto');

// Require models and services
const MinuteManPayment = require('./server/src/models/minuteman/MinuteManPayment');
const MinuteManOrder = require('./server/src/models/minuteman/MinuteManOrder');
const BaseGateway = require('./server/src/services/minuteman/payments/gateways/baseGateway');
const RazorpayGateway = require('./server/src/services/minuteman/payments/gateways/razorpayGateway');
const MockGateway = require('./server/src/services/minuteman/payments/gateways/mockGateway');
const GatewayFactory = require('./server/src/services/minuteman/payments/gateways/gatewayFactory');
const PaymentService = require('./server/src/services/minuteman/payments/paymentService');
const { getPaymentConfig } = require('./server/src/config/paymentConfig');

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

async function runPhase2Tests() {
  console.log('\n================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 7 PHASE 2 TEST SUITE');
  console.log('  (Central Payment Service & Gateway Adapter Architecture)');
  console.log('================================================================\n');

  // --- SECTION 1: GATEWAY FACTORY & ARCHITECTURE ---
  console.log('--- Section 1: Gateway Factory & Architecture ---');

  await runTest('GatewayFactory resolves MockGateway in mock mode', () => {
    const gateway = GatewayFactory.getGateway({
      nodeEnv: 'development',
      paymentMode: 'mock',
    });
    assert(gateway instanceof MockGateway, 'Should be instance of MockGateway');
    assert.strictEqual(gateway.getProviderName(), 'MOCK');
    assert.strictEqual(gateway.getPublicKey(), 'rzp_test_mock_public_key');
  });

  await runTest('GatewayFactory resolves RazorpayGateway in razorpay mode', () => {
    const gateway = GatewayFactory.getGateway({
      nodeEnv: 'development',
      paymentMode: 'razorpay',
      razorpay: { keyId: 'rzp_test_sample123', keySecret: 'sampleSecret123' },
    });
    assert(gateway instanceof RazorpayGateway, 'Should be instance of RazorpayGateway');
    assert.strictEqual(gateway.getProviderName(), 'RAZORPAY');
    assert.strictEqual(gateway.getPublicKey(), 'rzp_test_sample123');
  });

  await runTest('GatewayFactory strictly forbids MockGateway in production mode', () => {
    let threw = false;
    try {
      GatewayFactory.getGateway({
        nodeEnv: 'production',
        paymentMode: 'mock',
      });
    } catch (err) {
      threw = err.message.includes('cannot be used in production');
    }
    assert(threw, 'Should have thrown security error for mock gateway in production');
  });

  await runTest('MockGateway constructor enforces production guard', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    let threw = false;
    try {
      new MockGateway();
    } catch (err) {
      threw = err.message.includes('forbidden in production');
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
    assert(threw, 'Should throw error when constructing MockGateway in production');
  });

  // --- SECTION 2: RAZORPAY GATEWAY ADAPTER SPECIFICATION ---
  console.log('\n--- Section 2: Razorpay Gateway Adapter Specification ---');

  const razorpayAdapter = new RazorpayGateway({
    keyId: 'rzp_test_dummyKeyId',
    keySecret: 'dummyKeySecret12345',
    webhookSecret: 'dummyWebhookSecret9876',
    mode: 'test',
  });

  await runTest('RazorpayAdapter validates integer paise amounts on order creation', async () => {
    let threw = false;
    try {
      await razorpayAdapter.createOrder({ amountPaise: 49.99, receipt: 'MM-TEST' });
    } catch (err) {
      threw = err.message.includes('Amount must be a positive integer in paise');
    }
    assert(threw, 'Should reject floating point or non-integer amounts');
  });

  await runTest('RazorpayAdapter verifyPaymentSignature computes correct HMAC SHA-256', async () => {
    const orderId = 'order_test_123456';
    const paymentId = 'pay_test_789012';
    const expectedSignature = crypto
      .createHmac('sha256', 'dummyKeySecret12345')
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const validResult = await razorpayAdapter.verifyPaymentSignature({
      orderId,
      paymentId,
      signature: expectedSignature,
    });
    assert.strictEqual(validResult.verified, true, 'Valid signature should verify true');

    const invalidResult = await razorpayAdapter.verifyPaymentSignature({
      orderId,
      paymentId,
      signature: 'wrong_tampered_signature',
    });
    assert.strictEqual(invalidResult.verified, false, 'Tampered signature should verify false');
  });

  await runTest('RazorpayAdapter verifyWebhookSignature verifies HMAC correctly', () => {
    const payload = JSON.stringify({ event: 'payment.captured', entity: 'payment' });
    const signature = crypto
      .createHmac('sha256', 'dummyWebhookSecret9876')
      .update(payload)
      .digest('hex');

    const isValid = razorpayAdapter.verifyWebhookSignature({
      rawBody: payload,
      signature,
      secret: 'dummyWebhookSecret9876',
    });
    assert.strictEqual(isValid, true, 'Valid webhook signature should verify true');

    const isTampered = razorpayAdapter.verifyWebhookSignature({
      rawBody: payload + 'tamper',
      signature,
      secret: 'dummyWebhookSecret9876',
    });
    assert.strictEqual(isTampered, false, 'Tampered webhook payload should fail');
  });

  // --- SECTION 3: EXTENDED MINUTEMAN PAYMENT SCHEMA ---
  console.log('\n--- Section 3: Extended MinuteManPayment Schema ---');

  await runTest('MinuteManPayment schema accepts canonical statuses and validates integer paise', () => {
    const validPayment = new MinuteManPayment({
      transactionId: 'MM-TXN-VALID-1',
      orderId: new mongoose.Types.ObjectId(),
      studentId: new mongoose.Types.ObjectId(),
      amount: 4500, // 4500 paise = ₹45.00
      paymentMode: 'PREPAID',
      status: 'INITIATED',
      gatewayProvider: 'RAZORPAY',
      gatewayOrderId: 'order_test_001',
    });

    const valErr = validPayment.validateSync();
    assert.strictEqual(valErr, undefined, 'Valid payment should have no validation errors');
    assert.strictEqual(validPayment.amountRupees, '45.00', 'Virtual amountRupees should be 45.00');
    assert.strictEqual(validPayment.amountFormatted, '₹45.00', 'Virtual amountFormatted should be ₹45.00');
  });

  await runTest('MinuteManPayment schema rejects non-integer amount', () => {
    const invalidPayment = new MinuteManPayment({
      transactionId: 'MM-TXN-INVALID-FLOAT',
      orderId: new mongoose.Types.ObjectId(),
      studentId: new mongoose.Types.ObjectId(),
      amount: 45.5, // Invalid float!
      paymentMode: 'PREPAID',
      status: 'INITIATED',
    });

    const valErr = invalidPayment.validateSync();
    assert(valErr && valErr.errors.amount, 'Schema should reject floating point amounts');
  });

  // --- SECTION 4: CENTRAL PAYMENT SERVICE (INITIATION & IDEMPOTENCY) ---
  console.log('\n--- Section 4: Central Payment Service (Initiation & Idempotency) ---');

  // In-memory mock DB for testing
  const mockDb = {
    orders: new Map(),
    payments: new Map(),
  };

  MinuteManOrder.findById = async (id) => {
    const ord = mockDb.orders.get(id?.toString());
    return ord ? { ...ord } : null;
  };

  MinuteManPayment.findOne = async (filter) => {
    let list = Array.from(mockDb.payments.values());
    if (filter.idempotencyKey) list = list.filter((p) => p.idempotencyKey === filter.idempotencyKey);
    if (filter.orderId) list = list.filter((p) => p.orderId.toString() === filter.orderId.toString());
    return list[0] || null;
  };

  MinuteManPayment.create = async (doc) => {
    const id = new mongoose.Types.ObjectId();
    const created = {
      ...doc,
      _id: id,
      createdAt: new Date(),
      amountRupees: (doc.amount / 100).toFixed(2),
      amountFormatted: `₹${(doc.amount / 100).toFixed(2)}`,
    };
    mockDb.payments.set(id.toString(), created);
    return created;
  };

  MinuteManPayment.findById = (id) => {
    const p = mockDb.payments.get(id?.toString());
    const query = {
      populate: () => query,
      then: (res) => res(p ? { ...p } : null),
    };
    return query;
  };

  const student1Id = new mongoose.Types.ObjectId();
  const student2Id = new mongoose.Types.ObjectId();
  const orderPrepaidId = new mongoose.Types.ObjectId();
  const orderPadId = new mongoose.Types.ObjectId();
  const orderPaidId = new mongoose.Types.ObjectId();
  const orderCancelledId = new mongoose.Types.ObjectId();

  mockDb.orders.set(orderPrepaidId.toString(), {
    _id: orderPrepaidId,
    orderNumber: 'MM-PREPAID-101',
    studentId: student1Id,
    total: 3500, // 3500 paise = ₹35.00
    paymentMode: 'PREPAID',
    paymentStatus: 'PENDING',
    orderStatus: 'PLACED',
  });

  mockDb.orders.set(orderPadId.toString(), {
    _id: orderPadId,
    orderNumber: 'MM-PAD-102',
    studentId: student1Id,
    total: 2000,
    paymentMode: 'PAY_AFTER_DELIVERY',
    paymentStatus: 'PENDING',
    orderStatus: 'PLACED',
  });

  mockDb.orders.set(orderPaidId.toString(), {
    _id: orderPaidId,
    orderNumber: 'MM-PAID-103',
    studentId: student1Id,
    total: 5000,
    paymentMode: 'PREPAID',
    paymentStatus: 'PAID',
    orderStatus: 'DELIVERED',
  });

  mockDb.orders.set(orderCancelledId.toString(), {
    _id: orderCancelledId,
    orderNumber: 'MM-CANCELLED-104',
    studentId: student1Id,
    total: 1500,
    paymentMode: 'PREPAID',
    paymentStatus: 'PENDING',
    orderStatus: 'CANCELLED',
  });

  const testMockGateway = new MockGateway();

  await runTest('PaymentService.initiatePrepaidPayment succeeds for valid order and student', async () => {
    const res = await PaymentService.initiatePrepaidPayment({
      orderId: orderPrepaidId,
      userId: student1Id,
      idempotencyKey: 'IDEM-PAY-TEST-001',
      gatewayOverride: testMockGateway,
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.isIdempotentReplay, false);
    assert.strictEqual(res.amount, 3500); // Integer paise!
    assert.strictEqual(res.amountRupees, '35.00');
    assert(res.gatewayOrderId.startsWith('mock_order_'), 'Should return gateway order ID');
    assert.strictEqual(res.keyId, 'rzp_test_mock_public_key');
    assert.strictEqual(res.orderNumber, 'MM-PREPAID-101');
    assert.strictEqual(res.keySecret, undefined, 'Secret must never be returned');
  });

  await runTest('PaymentService.initiatePrepaidPayment rejects unauthorized student', async () => {
    let threw = false;
    try {
      await PaymentService.initiatePrepaidPayment({
        orderId: orderPrepaidId,
        userId: student2Id, // Different student!
        gatewayOverride: testMockGateway,
      });
    } catch (err) {
      threw = err.statusCode === 403 || err.message.includes('Unauthorized');
    }
    assert(threw, 'Should reject non-owner student');
  });

  await runTest('PaymentService.initiatePrepaidPayment rejects PAY_AFTER_DELIVERY order', async () => {
    let threw = false;
    try {
      await PaymentService.initiatePrepaidPayment({
        orderId: orderPadId,
        userId: student1Id,
        gatewayOverride: testMockGateway,
      });
    } catch (err) {
      threw = err.message.includes('PAY_AFTER_DELIVERY');
    }
    assert(threw, 'Should reject prepaid initiation for Pay-After-Delivery');
  });

  await runTest('PaymentService.initiatePrepaidPayment rejects already PAID order', async () => {
    let threw = false;
    try {
      await PaymentService.initiatePrepaidPayment({
        orderId: orderPaidId,
        userId: student1Id,
        gatewayOverride: testMockGateway,
      });
    } catch (err) {
      threw = err.message.includes('already marked as PAID');
    }
    assert(threw, 'Should reject initiating payment for settled order');
  });

  await runTest('PaymentService.initiatePrepaidPayment rejects CANCELLED order', async () => {
    let threw = false;
    try {
      await PaymentService.initiatePrepaidPayment({
        orderId: orderCancelledId,
        userId: student1Id,
        gatewayOverride: testMockGateway,
      });
    } catch (err) {
      threw = err.message.includes('CANCELLED');
    }
    assert(threw, 'Should reject payment initiation for cancelled order');
  });

  await runTest('PaymentService.initiatePrepaidPayment handles idempotency replay cleanly', async () => {
    const replayRes = await PaymentService.initiatePrepaidPayment({
      orderId: orderPrepaidId,
      userId: student1Id,
      idempotencyKey: 'IDEM-PAY-TEST-001', // Same key!
      gatewayOverride: testMockGateway,
    });

    assert.strictEqual(replayRes.success, true);
    assert.strictEqual(replayRes.isIdempotentReplay, true);
    assert.strictEqual(replayRes.amount, 3500);
    assert(replayRes.gatewayOrderId.startsWith('mock_order_'));
  });

  await runTest('Payment initiation does NOT mark payment or order as PAID', () => {
    const ord = mockDb.orders.get(orderPrepaidId.toString());
    assert.strictEqual(ord.paymentStatus, 'PENDING', 'Order paymentStatus must remain PENDING');
    assert.strictEqual(ord.orderStatus, 'PLACED', 'Order status must remain PLACED');

    const paymentRecords = Array.from(mockDb.payments.values()).filter(
      (p) => p.orderId.toString() === orderPrepaidId.toString()
    );
    assert.strictEqual(paymentRecords.length, 1, 'Exactly one payment record created');
    assert.strictEqual(paymentRecords[0].status, 'INITIATED', 'Payment status must be INITIATED, not PAID');
  });

  // --- SECTION 5: ENVIRONMENT & CONFIGURATION SAFEGUARDS ---
  console.log('\n--- Section 5: Environment & Configuration Safeguards ---');

  await runTest('paymentConfig validates production guards against mock mode', () => {
    const originalEnv = process.env.NODE_ENV;
    const originalMode = process.env.MINUTEMAN_PAYMENT_MODE;

    process.env.NODE_ENV = 'production';
    process.env.MINUTEMAN_PAYMENT_MODE = 'mock';

    let threw = false;
    try {
      getPaymentConfig();
    } catch (err) {
      threw = err.message.includes('MINUTEMAN_PAYMENT_MODE cannot be set to "mock" in production');
    } finally {
      process.env.NODE_ENV = originalEnv;
      process.env.MINUTEMAN_PAYMENT_MODE = originalMode;
    }
    assert(threw, 'Must throw error if mock mode configured in production');
  });

  await runTest('paymentConfig validates live payment credentials in production', () => {
    const originalEnv = process.env.NODE_ENV;
    const originalLive = process.env.MINUTEMAN_LIVE_PAYMENTS_ENABLED;
    const originalKey = process.env.RAZORPAY_KEY_ID;

    process.env.NODE_ENV = 'production';
    process.env.MINUTEMAN_PAYMENT_MODE = 'razorpay';
    process.env.MINUTEMAN_LIVE_PAYMENTS_ENABLED = 'true';
    process.env.RAZORPAY_KEY_ID = ''; // Missing!

    let threw = false;
    try {
      getPaymentConfig();
    } catch (err) {
      threw = err.message.includes('RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET is missing');
    } finally {
      process.env.NODE_ENV = originalEnv;
      process.env.MINUTEMAN_LIVE_PAYMENTS_ENABLED = originalLive;
      process.env.RAZORPAY_KEY_ID = originalKey;
    }
    assert(threw, 'Must throw error if live payments enabled without credentials');
  });

  console.log('\n================================================================');
  console.log(`  PHASE 2 RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log('================================================================\n');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runPhase2Tests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
