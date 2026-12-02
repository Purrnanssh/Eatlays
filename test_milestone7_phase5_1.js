/**
 * EatLays Minute Man - Milestone 7 Phase 5.1 Test Suite
 * Refund & Reconciliation Financial Integrity Audit
 */

const assert = require('assert');
const mongoose = require('mongoose');

// Models & Services
const MinuteManRefund = require('./server/src/models/minuteman/MinuteManRefund');
const MinuteManReconciliation = require('./server/src/models/minuteman/MinuteManReconciliation');
const MinuteManPayment = require('./server/src/models/minuteman/MinuteManPayment');
const MinuteManOrder = require('./server/src/models/minuteman/MinuteManOrder');
const MinuteManCollection = require('./server/src/models/minuteman/MinuteManCollection');
const MinuteManPartner = require('./server/src/models/minuteman/MinuteManPartner');
const MinuteManEarning = require('./server/src/models/minuteman/MinuteManEarning');
const RefundService = require('./server/src/services/minuteman/payments/refundService');
const PaymentReconciliationService = require('./server/src/services/minuteman/payments/paymentReconciliationService');
const refundController = require('./server/src/controllers/minuteman/refundController');
const socketService = require('./server/src/services/minuteman/socketService');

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

async function runPhase51AuditTests() {
  console.log('\n================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 7 PHASE 5.1 AUDIT SUITE');
  console.log('  (Refund & Reconciliation Financial Integrity Audit)');
  console.log('================================================================\n');

  // Database Simulation
  const db = {
    refunds: new Map(),
    reconciliations: new Map(),
    payments: new Map(),
    orders: new Map(),
    collections: new Map(),
    partners: new Map(),
    earnings: new Map(),
    socketEvents: [],
  };

  // Mocks
  socketService.sendToOrder = (orderId, event, data) => db.socketEvents.push({ target: `order:${orderId}`, event, data });
  socketService.sendToUser = (userId, event, data) => db.socketEvents.push({ target: `user:${userId}`, event, data });
  socketService.sendToAdmin = (event, data) => db.socketEvents.push({ target: 'admin', event, data });

  MinuteManOrder.findById = (id) => {
    const o = db.orders.get(id?.toString());
    const query = {
      populate: () => query,
      then: (res) => res(o ? {
        ...o,
        save: async function () { db.orders.set(this._id.toString(), { ...this }); return this; },
      } : null),
    };
    return query;
  };

  MinuteManPayment.findById = (id) => {
    const p = db.payments.get(id?.toString());
    const query = {
      populate: () => query,
      then: (res) => res(p ? {
        ...p,
        save: async function () { db.payments.set(this._id.toString(), { ...this }); return this; },
      } : null),
    };
    return query;
  };

  MinuteManPayment.findOne = async (filter) => {
    let list = Array.from(db.payments.values());
    if (filter._id) list = list.filter((p) => p._id && p._id.toString() === filter._id.toString());
    if (filter.orderId) list = list.filter((p) => p.orderId && p.orderId.toString() === filter.orderId.toString());
    if (filter.gatewayPaymentId) list = list.filter((p) => p.gatewayPaymentId === filter.gatewayPaymentId);
    if (filter.status) {
      if (typeof filter.status === 'string') list = list.filter((p) => p.status === filter.status);
      else if (filter.status.$in) list = list.filter((p) => filter.status.$in.includes(p.status));
    }
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () { db.payments.set(this._id.toString(), { ...this }); return this; },
    };
  };

  MinuteManPayment.findOneAndUpdate = async (filter, update) => {
    const p = db.payments.get(filter._id?.toString());
    if (!p) return null;
    if (filter.status?.$in && !filter.status.$in.includes(p.status)) return null;

    const incReserved = update.$inc?.amountRefundReservedPaise || 0;
    const currentRefunded = p.amountRefundedPaise || 0;
    const currentReserved = p.amountRefundReservedPaise || 0;

    // Atomic conditional check
    if (currentRefunded + currentReserved + incReserved > p.amount) {
      return null; // Atomic overdraw prevented!
    }

    p.amountRefundReservedPaise = currentReserved + incReserved;
    db.payments.set(p._id.toString(), { ...p });
    return { ...p };
  };

  MinuteManPayment.findByIdAndUpdate = async (id, update) => {
    const p = db.payments.get(id?.toString());
    if (!p) return null;
    if (update.$inc?.amountRefundReservedPaise) {
      p.amountRefundReservedPaise = Math.max(0, (p.amountRefundReservedPaise || 0) + update.$inc.amountRefundReservedPaise);
    }
    if (update.$inc?.amountRefundedPaise) {
      p.amountRefundedPaise = (p.amountRefundedPaise || 0) + update.$inc.amountRefundedPaise;
    }
    db.payments.set(p._id.toString(), { ...p });
    return { ...p };
  };

  MinuteManPayment.find = (filter) => {
    let list = Array.from(db.payments.values());
    if (filter?.paymentMode) list = list.filter((p) => p.paymentMode === filter.paymentMode);
    if (filter?.status) {
      if (typeof filter.status === 'string') list = list.filter((p) => p.status === filter.status);
      else if (filter.status.$in) list = list.filter((p) => filter.status.$in.includes(p.status));
    }
    const query = {
      populate: () => query,
      sort: () => query,
      limit: () => query,
      skip: () => query,
      then: (res) => res(list.map((p) => ({
        ...p,
        orderId: db.orders.get(p.orderId?.toString()) || p.orderId,
        save: async function () { db.payments.set(this._id.toString(), { ...this }); return this; },
      }))),
    };
    return query;
  };

  MinuteManCollection.findById = (id) => {
    const c = db.collections.get(id?.toString());
    const query = {
      populate: () => query,
      then: (res) => res(c ? {
        ...c,
        save: async function () { db.collections.set(this._id.toString(), { ...this }); return this; },
      } : null),
    };
    return query;
  };

  MinuteManCollection.findOne = async (filter) => {
    let list = Array.from(db.collections.values());
    if (filter._id) list = list.filter((c) => c._id && c._id.toString() === filter._id.toString());
    if (filter.orderId) list = list.filter((c) => c.orderId && c.orderId.toString() === filter.orderId.toString());
    if (filter.collectionStatus) list = list.filter((c) => c.collectionStatus === filter.collectionStatus);
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () { db.collections.set(this._id.toString(), { ...this }); return this; },
    };
  };

  MinuteManCollection.findOneAndUpdate = async (filter, update) => {
    const c = db.collections.get(filter._id?.toString());
    if (!c) return null;
    if (filter.collectionStatus && c.collectionStatus !== filter.collectionStatus) return null;

    const incReserved = update.$inc?.amountRefundReservedPaise || 0;
    const currentRefunded = c.amountRefundedPaise || 0;
    const currentReserved = c.amountRefundReservedPaise || 0;

    if (currentRefunded + currentReserved + incReserved > c.amountPaise) {
      return null;
    }

    c.amountRefundReservedPaise = currentReserved + incReserved;
    db.collections.set(c._id.toString(), { ...c });
    return { ...c };
  };

  MinuteManCollection.findByIdAndUpdate = async (id, update) => {
    const c = db.collections.get(id?.toString());
    if (!c) return null;
    if (update.$inc?.amountRefundReservedPaise) {
      c.amountRefundReservedPaise = Math.max(0, (c.amountRefundReservedPaise || 0) + update.$inc.amountRefundReservedPaise);
    }
    if (update.$inc?.amountRefundedPaise) {
      c.amountRefundedPaise = (c.amountRefundedPaise || 0) + update.$inc.amountRefundedPaise;
    }
    db.collections.set(c._id.toString(), { ...c });
    return { ...c };
  };

  MinuteManCollection.find = (filter) => {
    let list = Array.from(db.collections.values());
    if (filter?.collectionStatus) list = list.filter((c) => c.collectionStatus === filter.collectionStatus);
    const query = {
      populate: () => query,
      sort: () => query,
      limit: () => query,
      skip: () => query,
      then: (res) => res(list.map((c) => ({
        ...c,
        orderId: db.orders.get(c.orderId?.toString()) || c.orderId,
        save: async function () { db.collections.set(this._id.toString(), { ...this }); return this; },
      }))),
    };
    return query;
  };

  MinuteManPartner.findOne = async (filter) => {
    let list = Array.from(db.partners.values());
    if (filter.userId) list = list.filter((p) => p.userId && p.userId.toString() === filter.userId.toString());
    return list[0] || null;
  };

  MinuteManRefund.findById = (id) => {
    const r = db.refunds.get(id?.toString());
    const query = {
      populate: () => query,
      then: (res) => res(r ? {
        ...r,
        save: async function () { db.refunds.set(this._id.toString(), { ...this }); return this; },
      } : null),
    };
    return query;
  };

  MinuteManRefund.findOne = async (filter) => {
    let list = Array.from(db.refunds.values());
    if (filter._id) list = list.filter((r) => r._id && r._id.toString() === filter._id.toString());
    if (filter.refundId) list = list.filter((r) => r.refundId === filter.refundId);
    if (filter.idempotencyKey) list = list.filter((r) => r.idempotencyKey && r.idempotencyKey === filter.idempotencyKey);
    if (filter.gatewayRefundId) list = list.filter((r) => r.gatewayRefundId === filter.gatewayRefundId);
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () { db.refunds.set(this._id.toString(), { ...this }); return this; },
    };
  };

  MinuteManRefund.find = (filter) => {
    let list = Array.from(db.refunds.values());
    if (filter.paymentId) list = list.filter((r) => r.paymentId && r.paymentId.toString() === filter.paymentId.toString());
    if (filter.collectionId) list = list.filter((r) => r.collectionId && r.collectionId.toString() === filter.collectionId.toString());
    if (filter.orderId) list = list.filter((r) => r.orderId && r.orderId.toString() === filter.orderId.toString());
    if (filter.studentId) list = list.filter((r) => r.studentId && r.studentId.toString() === filter.studentId.toString());
    if (filter.refundStatus) {
      if (typeof filter.refundStatus === 'string') list = list.filter((r) => r.refundStatus === filter.refundStatus);
      else if (filter.refundStatus.$in) list = list.filter((r) => filter.refundStatus.$in.includes(r.refundStatus));
    }
    const query = {
      populate: () => query,
      sort: () => query,
      skip: () => query,
      limit: () => query,
      then: (res) => res(list.map((r) => ({
        ...r,
        save: async function () { db.refunds.set(this._id.toString(), { ...this }); return this; },
      }))),
    };
    return query;
  };

  MinuteManRefund.create = async (doc) => {
    if (doc.idempotencyKey) {
      for (const existing of db.refunds.values()) {
        if (existing.idempotencyKey && existing.idempotencyKey === doc.idempotencyKey) {
          const err = new Error('E11000 duplicate key error on refund idempotencyKey');
          err.code = 11000;
          throw err;
        }
      }
    }
    const id = new mongoose.Types.ObjectId();
    const created = {
      ...doc,
      _id: id,
      createdAt: new Date(),
      statusHistory: doc.statusHistory || [],
      save: async function () { db.refunds.set(this._id.toString(), { ...this }); return this; },
    };
    db.refunds.set(id.toString(), created);
    return created;
  };

  MinuteManReconciliation.find = (filter) => {
    let list = Array.from(db.reconciliations.values());
    if (filter.reconciliationStatus) list = list.filter((r) => r.reconciliationStatus === filter.reconciliationStatus);
    const query = {
      populate: () => query,
      sort: () => query,
      skip: () => query,
      limit: () => query,
      then: (res) => res(list.map((r) => ({
        ...r,
        save: async function () { db.reconciliations.set(this._id.toString(), { ...this }); return this; },
      }))),
    };
    return query;
  };

  MinuteManReconciliation.findOne = async (filter) => {
    let list = Array.from(db.reconciliations.values());
    if (filter.reconciliationId) list = list.filter((r) => r.reconciliationId === filter.reconciliationId);
    if (filter.reconciliationType) list = list.filter((r) => r.reconciliationType === filter.reconciliationType);
    if (filter.discrepancyType) list = list.filter((r) => r.discrepancyType === filter.discrepancyType);
    if (filter.gatewayPaymentId) list = list.filter((r) => r.gatewayPaymentId === filter.gatewayPaymentId);
    if (filter.internalPaymentId) list = list.filter((r) => r.internalPaymentId && r.internalPaymentId.toString() === filter.internalPaymentId.toString());
    if (filter.collectionId) list = list.filter((r) => r.collectionId && r.collectionId.toString() === filter.collectionId.toString());
    if (filter.orderId) list = list.filter((r) => r.orderId && r.orderId.toString() === filter.orderId.toString());
    if (filter.gatewayRefundId) list = list.filter((r) => r.gatewayRefundId === filter.gatewayRefundId);
    if (filter.internalRefundId) list = list.filter((r) => r.internalRefundId && r.internalRefundId.toString() === filter.internalRefundId.toString());
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () { db.reconciliations.set(this._id.toString(), { ...this }); return this; },
    };
  };

  MinuteManReconciliation.findById = (id) => {
    const r = db.reconciliations.get(id?.toString());
    const query = {
      populate: () => query,
      then: (res) => res(r ? {
        ...r,
        save: async function () { db.reconciliations.set(this._id.toString(), { ...this }); return this; },
      } : null),
    };
    return query;
  };

  MinuteManReconciliation.create = async (doc) => {
    const id = new mongoose.Types.ObjectId();
    const created = {
      ...doc,
      _id: id,
      createdAt: new Date(),
      statusHistory: doc.statusHistory || [],
      save: async function () { db.reconciliations.set(this._id.toString(), { ...this }); return this; },
    };
    db.reconciliations.set(id.toString(), created);
    return created;
  };

  // Seed Entities
  const studentAId = new mongoose.Types.ObjectId();
  const studentBId = new mongoose.Types.ObjectId();
  const adminUserId = new mongoose.Types.ObjectId();
  const partnerUserId = new mongoose.Types.ObjectId();
  const partnerDocId = new mongoose.Types.ObjectId();

  db.partners.set(partnerDocId.toString(), {
    _id: partnerDocId,
    userId: partnerUserId,
    deliveryPayoutPaise: 1500,
  });

  // --- SCENARIO 1: Gateway timeout after the gateway may have accepted a refund ---
  let timeoutRefundId = null;
  const ordTimeoutId = new mongoose.Types.ObjectId();
  const payTimeoutId = new mongoose.Types.ObjectId();

  db.orders.set(ordTimeoutId.toString(), {
    _id: ordTimeoutId,
    orderNumber: 'MM-ORD-TIMEOUT',
    studentId: studentAId,
    total: 20000, // ₹200.00
    paymentMode: 'PREPAID',
    paymentStatus: 'PAID',
    orderStatus: 'DELIVERED',
  });

  db.payments.set(payTimeoutId.toString(), {
    _id: payTimeoutId,
    orderId: ordTimeoutId,
    studentId: studentAId,
    amount: 20000,
    amountRefundedPaise: 0,
    amountRefundReservedPaise: 0,
    paymentMode: 'PREPAID',
    status: 'PAID',
    gatewayPaymentId: 'pay_timeout_test',
  });

  await runTest('Test 1: Gateway timeout leaves refund in PROCESSING and balance PROTECTED', async () => {
    const reqRes = await RefundService.requestRefund({
      paymentId: payTimeoutId,
      amountPaise: 10000, // ₹100
      reason: 'Network timeout audit test',
      idempotencyKey: 'IDEM-TIMEOUT-001',
      initiatedBy: studentAId,
    });
    timeoutRefundId = reqRes.refund._id;

    await RefundService.approveRefund({ refundId: timeoutRefundId, adminUserId });

    const procRes = await RefundService.processGatewayRefund({
      refundId: timeoutRefundId,
      adminUserId,
      gatewayOverride: {
        getProviderName: () => 'RAZORPAY',
        createRefund: async () => {
          throw new Error('Gateway connection timed out after 30000ms (ETIMEDOUT)');
        },
      },
    });

    assert.strictEqual(procRes.success, false);
    assert.strictEqual(procRes.uncertain, true, 'Must identify timeout as uncertain');
    assert.strictEqual(procRes.refund.refundStatus, 'PROCESSING', 'Status must remain PROCESSING, NOT FAILED');
    assert(procRes.refund.failureReason.includes('UNCERTAIN_GATEWAY_OUTCOME'));

    // Check that refundable balance is still protected (cannot overdraw)
    const bal = await RefundService.calculateRefundableBalance(payTimeoutId);
    assert.strictEqual(bal.reservedPaise, 10000, 'Reserved paise must NOT be released on timeout');
    assert.strictEqual(bal.availableRefundablePaise, 10000, 'Remaining available must be exactly 10000 paise');
  });

  // --- SCENARIO 2: Retry after an uncertain refund outcome ---
  await runTest('Test 2: Retry after uncertain outcome replays existing refund without double debit', async () => {
    const retryRes = await RefundService.requestRefund({
      paymentId: payTimeoutId,
      amountPaise: 10000,
      idempotencyKey: 'IDEM-TIMEOUT-001',
      initiatedBy: studentAId,
    });

    assert.strictEqual(retryRes.success, true);
    assert.strictEqual(retryRes.isIdempotentReplay, true);
    assert.strictEqual(retryRes.refund._id.toString(), timeoutRefundId.toString());

    // Balance check: still exactly 10000 reserved
    const bal = await RefundService.calculateRefundableBalance(payTimeoutId);
    assert.strictEqual(bal.reservedPaise, 10000);
  });

  // --- SCENARIO 3: Late gateway success after an earlier timeout ---
  await runTest('Test 3: Late gateway success advances refund to PROCESSED and settles payment', async () => {
    const recRes = await RefundService.reconcileRefundStatus({
      refundId: timeoutRefundId,
      gatewayRefundResult: {
        id: 'rfnd_late_confirm_99',
        status: 'processed',
        success: true,
      },
    });

    assert.strictEqual(recRes.success, true);
    assert.strictEqual(recRes.refund.refundStatus, 'PROCESSED');
    assert.strictEqual(recRes.refund.gatewayRefundId, 'rfnd_late_confirm_99');

    const payment = db.payments.get(payTimeoutId.toString());
    assert.strictEqual(payment.status, 'PARTIALLY_REFUNDED');
    assert.strictEqual(payment.amountRefundedPaise, 10000);
    assert.strictEqual(payment.amountRefundReservedPaise, 0);

    const bal = await RefundService.calculateRefundableBalance(payTimeoutId);
    assert.strictEqual(bal.processedPaise, 10000);
    assert.strictEqual(bal.availableRefundablePaise, 10000);
  });

  // --- SCENARIO 4: Duplicate gateway refund events ---
  await runTest('Test 4: Duplicate gateway refund event is safely absorbed without duplicate accounting', async () => {
    const dupRes = await RefundService.reconcileRefundStatus({
      refundId: timeoutRefundId,
      gatewayRefundResult: { id: 'rfnd_late_confirm_99', status: 'processed' },
    });

    assert.strictEqual(dupRes.success, true);
    assert.strictEqual(dupRes.isIdempotentReplay, true);

    const payment = db.payments.get(payTimeoutId.toString());
    assert.strictEqual(payment.amountRefundedPaise, 10000, 'Must not double increment amountRefundedPaise');
  });

  // --- SCENARIO 5: Cash refund without a Razorpay payment record ---
  let cashRefundId = null;
  const ordCashOnlyId = new mongoose.Types.ObjectId();
  const collCashOnlyId = new mongoose.Types.ObjectId();

  db.orders.set(ordCashOnlyId.toString(), {
    _id: ordCashOnlyId,
    orderNumber: 'MM-CASH-ONLY',
    studentId: studentAId,
    total: 15000, // ₹150.00
    paymentMode: 'PAY_AFTER_DELIVERY',
    paymentStatus: 'PAID',
    orderStatus: 'DELIVERED',
  });

  db.collections.set(collCashOnlyId.toString(), {
    _id: collCashOnlyId,
    orderId: ordCashOnlyId,
    studentId: studentAId,
    amountPaise: 15000,
    amountRefundedPaise: 0,
    amountRefundReservedPaise: 0,
    collectionMethod: 'CASH',
    collectionStatus: 'CONFIRMED',
  });

  await runTest('Test 5: Cash refund succeeds directly against collection without Razorpay records', async () => {
    const reqRes = await RefundService.requestRefund({
      collectionId: collCashOnlyId,
      amountPaise: 15000,
      reason: 'Physical item return cash handover',
      initiatedBy: adminUserId,
      initiatedByRole: 'ADMIN',
    });

    assert.strictEqual(reqRes.success, true);
    assert.strictEqual(reqRes.refund.refundMethod, 'CASH');
    cashRefundId = reqRes.refund._id;

    const procRes = await RefundService.recordManualRefund({
      refundId: cashRefundId,
      adminUserId,
      recipientReference: 'CASH-SLIP-8877',
      notes: 'Handed ₹150.00 cash to student in presence of hostel warden',
    });

    assert.strictEqual(procRes.success, true);
    assert.strictEqual(procRes.refund.refundStatus, 'PROCESSED');
    assert.strictEqual(procRes.refund.manualRecipientConfirmation.reference, 'CASH-SLIP-8877');

    const updatedColl = db.collections.get(collCashOnlyId.toString());
    assert.strictEqual(updatedColl.amountRefundedPaise, 15000);
    assert.strictEqual(updatedColl.amountRefundReservedPaise, 0);

    const updatedOrd = db.orders.get(ordCashOnlyId.toString());
    assert.strictEqual(updatedOrd.paymentStatus, 'REFUNDED');
  });

  // --- SCENARIO 6: UPI refund without a Razorpay payment record ---
  const ordUpiOnlyId = new mongoose.Types.ObjectId();
  const collUpiOnlyId = new mongoose.Types.ObjectId();

  db.orders.set(ordUpiOnlyId.toString(), {
    _id: ordUpiOnlyId,
    orderNumber: 'MM-UPI-ONLY',
    studentId: studentAId,
    total: 8000, // ₹80.00
    paymentMode: 'PAY_AFTER_DELIVERY',
    paymentStatus: 'PAID',
    orderStatus: 'DELIVERED',
  });

  db.collections.set(collUpiOnlyId.toString(), {
    _id: collUpiOnlyId,
    orderId: ordUpiOnlyId,
    studentId: studentAId,
    amountPaise: 8000,
    amountRefundedPaise: 0,
    amountRefundReservedPaise: 0,
    collectionMethod: 'UPI_DIRECT',
    collectionStatus: 'CONFIRMED',
    evidenceReference: 'COLLECT-UTR-112233',
  });

  await runTest('Test 6: UPI refund preserves original UTR and records manual bank refund UTR', async () => {
    const reqRes = await RefundService.requestRefund({
      collectionId: collUpiOnlyId,
      amountPaise: 8000,
      reason: 'Direct UPI return transfer',
      initiatedBy: adminUserId,
      initiatedByRole: 'ADMIN',
    });

    assert.strictEqual(reqRes.refund.refundMethod, 'UPI_DIRECT');

    const procRes = await RefundService.recordManualRefund({
      refundId: reqRes.refund._id,
      adminUserId,
      recipientReference: 'REFUND-UTR-990011',
      notes: 'Direct bank transfer back to student VPA',
    });

    assert.strictEqual(procRes.success, true);
    assert.strictEqual(procRes.refund.manualRecipientConfirmation.reference, 'REFUND-UTR-990011');
  });

  // --- SCENARIO 7: Concurrent reservations against one payment ---
  await runTest('Test 7: Concurrent requests against one payment cannot overdraw available balance', async () => {
    const ordConcPayId = new mongoose.Types.ObjectId();
    const payConcId = new mongoose.Types.ObjectId();

    db.orders.set(ordConcPayId.toString(), {
      _id: ordConcPayId,
      studentId: studentAId,
      total: 10000, // ₹100
      paymentMode: 'PREPAID',
      paymentStatus: 'PAID',
    });

    db.payments.set(payConcId.toString(), {
      _id: payConcId,
      orderId: ordConcPayId,
      studentId: studentAId,
      amount: 10000,
      amountRefundedPaise: 0,
      amountRefundReservedPaise: 0,
      paymentMode: 'PREPAID',
      status: 'PAID',
    });

    // 2 concurrent requests of ₹80.00 each against a ₹100.00 balance
    const results = await Promise.allSettled([
      RefundService.requestRefund({
        paymentId: payConcId,
        amountPaise: 8000,
        initiatedBy: studentAId,
        reason: 'Concurrent request A',
      }),
      RefundService.requestRefund({
        paymentId: payConcId,
        amountPaise: 8000,
        initiatedBy: studentAId,
        reason: 'Concurrent request B',
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    assert.strictEqual(fulfilled.length, 1, 'Exactly one concurrent request must succeed');
    assert.strictEqual(rejected.length, 1, 'The other concurrent request must be rejected');

    const payment = db.payments.get(payConcId.toString());
    assert.strictEqual(payment.amountRefundReservedPaise, 8000, 'Reserved paise must be exactly 8000, not 16000');
  });

  // --- SCENARIO 8: Concurrent reservations against one confirmed offline collection ---
  await runTest('Test 8: Concurrent requests against one offline collection cannot overdraw balance', async () => {
    const ordConcCollId = new mongoose.Types.ObjectId();
    const collConcId = new mongoose.Types.ObjectId();

    db.orders.set(ordConcCollId.toString(), {
      _id: ordConcCollId,
      studentId: studentAId,
      total: 15000, // ₹150
      paymentMode: 'PAY_AFTER_DELIVERY',
    });

    db.collections.set(collConcId.toString(), {
      _id: collConcId,
      orderId: ordConcCollId,
      studentId: studentAId,
      amountPaise: 15000,
      amountRefundedPaise: 0,
      amountRefundReservedPaise: 0,
      collectionMethod: 'CASH',
      collectionStatus: 'CONFIRMED',
    });

    // 2 concurrent requests of ₹100.00 each against ₹150.00 collection
    const results = await Promise.allSettled([
      RefundService.requestRefund({
        collectionId: collConcId,
        amountPaise: 10000,
        initiatedBy: adminUserId,
        initiatedByRole: 'ADMIN',
      }),
      RefundService.requestRefund({
        collectionId: collConcId,
        amountPaise: 10000,
        initiatedBy: adminUserId,
        initiatedByRole: 'ADMIN',
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    assert.strictEqual(fulfilled.length, 1, 'Exactly one concurrent request on collection must succeed');
    assert.strictEqual(rejected.length, 1, 'Second concurrent request on collection must be rejected');

    const coll = db.collections.get(collConcId.toString());
    assert.strictEqual(coll.amountRefundReservedPaise, 10000, 'Reserved paise must be exactly 10000');
  });

  // --- SCENARIO 9: Repeated reconciliation runs do not create duplicate discrepancies ---
  await runTest('Test 9: Repeated reconciliation runs are idempotent without creating duplicate records', async () => {
    const payRecDupId = new mongoose.Types.ObjectId();
    db.payments.set(payRecDupId.toString(), {
      _id: payRecDupId,
      amount: 12000,
      currency: 'INR',
      paymentMode: 'PREPAID',
      status: 'PAID',
      gatewayPaymentId: 'pay_rec_idempotency_test',
      createdAt: new Date(),
    });

    const batch = [{ id: 'pay_rec_idempotency_test', amount: 10000, currency: 'INR' }]; // ₹20 mismatch

    // Run 1
    const run1 = await PaymentReconciliationService.startReconciliation({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      gatewayTransactions: batch,
      adminUserId,
    });

    const countAfterRun1 = db.reconciliations.size;

    // Run 2 (identical parameters)
    const run2 = await PaymentReconciliationService.startReconciliation({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      gatewayTransactions: batch,
      adminUserId,
    });

    const countAfterRun2 = db.reconciliations.size;

    assert.strictEqual(countAfterRun1, countAfterRun2, 'Repeated reconciliation run must not duplicate records');
  });

  // --- SCENARIO 10: Previously resolved discrepancy preservation ---
  await runTest('Test 10: Previously resolved discrepancy is preserved and not reset to unresolved', async () => {
    const recId = new mongoose.Types.ObjectId();
    const resolvedDiscrepancy = {
      _id: recId,
      reconciliationId: 'MM-REC-RESOLVED-PRESERVE',
      reconciliationType: 'GATEWAY_BATCH',
      discrepancyType: 'AMOUNT_MISMATCH',
      gatewayPaymentId: 'pay_resolved_preserve_gw',
      reconciliationStatus: 'RESOLVED', // Already resolved!
      resolutionNotes: 'Verified ₹20 fee deduction was legitimate gateway commission',
      resolvedBy: adminUserId,
      resolvedAt: new Date(),
      statusHistory: [],
    };
    db.reconciliations.set(recId.toString(), resolvedDiscrepancy);

    // Re-run reconciliation where the same payment appears with amount mismatch
    const batch = [{ id: 'pay_resolved_preserve_gw', amount: 10000, currency: 'INR' }];
    const payResId = new mongoose.Types.ObjectId();
    db.payments.set(payResId.toString(), {
      _id: payResId,
      amount: 12000,
      currency: 'INR',
      paymentMode: 'PREPAID',
      status: 'PAID',
      gatewayPaymentId: 'pay_resolved_preserve_gw',
      createdAt: new Date(),
    });

    await PaymentReconciliationService.startReconciliation({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      gatewayTransactions: batch,
      adminUserId,
    });

    const preserved = db.reconciliations.get(recId.toString());
    assert.strictEqual(preserved.reconciliationStatus, 'RESOLVED', 'Resolved status must be preserved');
    assert.strictEqual(preserved.resolvedBy.toString(), adminUserId.toString());
  });

  // --- SCENARIO 11: Refund amount exceeding original confirmed collection ---
  await runTest('Test 11: Refund exceeding original confirmed collection is strictly rejected', async () => {
    const ordSmallCollId = new mongoose.Types.ObjectId();
    const collSmallId = new mongoose.Types.ObjectId();

    db.orders.set(ordSmallCollId.toString(), { _id: ordSmallCollId, total: 8000 });
    db.collections.set(collSmallId.toString(), {
      _id: collSmallId,
      orderId: ordSmallCollId,
      amountPaise: 8000, // ₹80.00
      collectionStatus: 'CONFIRMED',
      collectionMethod: 'CASH',
    });

    let threw = false;
    try {
      await RefundService.requestRefund({
        collectionId: collSmallId,
        amountPaise: 9000, // ₹90.00 > ₹80.00
        initiatedBy: adminUserId,
        initiatedByRole: 'ADMIN',
      });
    } catch (err) {
      threw = err.message.includes('cannot exceed original collection');
    }

    assert(threw, 'Should reject refund exceeding collection total');
  });

  // --- SCENARIO 12: Student access to another student's refund ---
  await runTest('Test 12: Student cannot request or inspect refunds belonging to another student', async () => {
    const ordForeignId = new mongoose.Types.ObjectId();
    const payForeignId = new mongoose.Types.ObjectId();

    db.orders.set(ordForeignId.toString(), {
      _id: ordForeignId,
      studentId: studentBId, // Owned by Student B
      total: 5000,
      paymentMode: 'PREPAID',
      paymentStatus: 'PAID',
    });

    db.payments.set(payForeignId.toString(), {
      _id: payForeignId,
      orderId: ordForeignId,
      studentId: studentBId,
      amount: 5000,
      paymentMode: 'PREPAID',
      status: 'PAID',
    });

    // Student A tries to request refund for Student B's order
    let reqThrew = false;
    try {
      await RefundService.requestRefund({
        paymentId: payForeignId,
        amountPaise: 5000,
        initiatedBy: studentAId, // Student A
        initiatedByRole: 'STUDENT',
      });
    } catch (err) {
      reqThrew = err.statusCode === 403 || err.message.includes('Unauthorized');
    }
    assert(reqThrew, 'Student A must not be allowed to request refund for Student B');

    // Student A tries to query Student B's order refunds via controller
    let ctrlThrew = false;
    const req = {
      params: { orderId: ordForeignId.toString() },
      user: { _id: studentAId, role: 'STUDENT' },
    };
    const res = {
      status: (code) => {
        if (code === 403) ctrlThrew = true;
        return { json: () => {} };
      },
    };
    await refundController.getOrderRefunds(req, res);
    assert(ctrlThrew, 'Student A must be blocked with 403 from viewing Student B refunds');
  });

  // --- SCENARIO 13: Partner attempting manual refund approval ---
  await runTest('Test 13: Delivery partner attempting refund approval is rejected with 403', async () => {
    const dummyRefId = new mongoose.Types.ObjectId();
    db.refunds.set(dummyRefId.toString(), {
      _id: dummyRefId,
      refundStatus: 'PENDING_APPROVAL',
      amountPaise: 5000,
    });

    let threw = false;
    try {
      await RefundService.approveRefund({
        refundId: dummyRefId,
        adminUserId: partnerUserId, // Delivery partner's user ID!
      });
    } catch (err) {
      threw = err.statusCode === 403 || err.message.includes('Delivery partners cannot');
    }
    assert(threw, 'Partner must be strictly blocked from approving refunds');
  });

  // --- SCENARIO 14: Reconciliation detecting refund that succeeded after uncertain response ---
  await runTest('Test 14: Reconciliation verifies late gateway refund and resolves uncertainty', async () => {
    const ordUncertId = new mongoose.Types.ObjectId();
    const payUncertId = new mongoose.Types.ObjectId();
    const refUncertId = new mongoose.Types.ObjectId();

    db.orders.set(ordUncertId.toString(), {
      _id: ordUncertId,
      total: 7000,
      paymentMode: 'PREPAID',
      paymentStatus: 'PAID',
      orderStatus: 'DELIVERED',
    });

    db.payments.set(payUncertId.toString(), {
      _id: payUncertId,
      orderId: ordUncertId,
      amount: 7000,
      amountRefundedPaise: 0,
      amountRefundReservedPaise: 7000, // Reserved from earlier attempt
      paymentMode: 'PREPAID',
      status: 'PAID',
      gatewayPaymentId: 'pay_uncert_reconcile',
    });

    db.refunds.set(refUncertId.toString(), {
      _id: refUncertId,
      refundId: 'MM-RFND-UNCERT-TEST',
      orderId: ordUncertId,
      paymentId: payUncertId,
      amountPaise: 7000,
      refundStatus: 'PROCESSING', // Stuck in processing after timeout
      failureReason: 'UNCERTAIN_GATEWAY_OUTCOME: ETIMEDOUT',
      gatewayPaymentId: 'pay_uncert_reconcile',
      createdAt: new Date(),
    });

    // Gateway feed confirms that the refund was indeed created and processed at gateway
    const gatewayRefunds = [
      {
        id: 'rfnd_uncert_confirmed_gw',
        paymentId: 'pay_uncert_reconcile',
        amount: 7000,
        status: 'processed',
        notes: { refundId: 'MM-RFND-UNCERT-TEST' },
      },
    ];

    const auditRes = await PaymentReconciliationService.reconcileUncertainRefunds({
      gatewayRefunds,
      adminUserId,
    });

    assert.strictEqual(auditRes.resolvedCount, 1, 'Must resolve the uncertain refund');

    const updatedRefund = db.refunds.get(refUncertId.toString());
    assert.strictEqual(updatedRefund.refundStatus, 'PROCESSED');
    assert.strictEqual(updatedRefund.gatewayRefundId, 'rfnd_uncert_confirmed_gw');

    const updatedPayment = db.payments.get(payUncertId.toString());
    assert.strictEqual(updatedPayment.status, 'REFUNDED');
    assert.strictEqual(updatedPayment.amountRefundedPaise, 7000);
    assert.strictEqual(updatedPayment.amountRefundReservedPaise, 0);
  });

  console.log('\n================================================================');
  console.log(`  PHASE 5.1 RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log('================================================================\n');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runPhase51AuditTests().catch((err) => {
  console.error('Fatal Phase 5.1 test error:', err);
  process.exit(1);
});
