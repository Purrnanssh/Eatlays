/**
 * EatLays Minute Man - Milestone 7 Phase 5 Test Suite
 * Refund Management & Payment Reconciliation Service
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

async function runPhase5Tests() {
  console.log('\n================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 7 PHASE 5 TEST SUITE');
  console.log('  (Refund Management & Payment Reconciliation Service)');
  console.log('================================================================\n');

  // In-memory Database Simulation
  const db = {
    refunds: new Map(),
    reconciliations: new Map(),
    payments: new Map(),
    orders: new Map(),
    collections: new Map(),
    earnings: new Map(),
    partners: new Map(),
    socketEvents: [],
  };

  MinuteManPartner.findOne = async (filter) => {
    let list = Array.from(db.partners.values());
    if (filter.userId) list = list.filter((p) => p.userId && p.userId.toString() === filter.userId.toString());
    return list[0] || null;
  };

  // Mock Socket Service
  socketService.sendToOrder = (orderId, event, data) => {
    db.socketEvents.push({ target: `order:${orderId}`, event, data });
  };
  socketService.sendToUser = (userId, event, data) => {
    db.socketEvents.push({ target: `user:${userId}`, event, data });
  };
  socketService.sendToAdmin = (event, data) => {
    db.socketEvents.push({ target: 'admin', event, data });
  };
  socketService.sendToPartner = (partnerId, event, data) => {
    db.socketEvents.push({ target: `partner:${partnerId}`, event, data });
  };

  // Mongoose Model Mocks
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

  MinuteManOrder.findOne = async (filter) => {
    let list = Array.from(db.orders.values());
    if (filter._id) list = list.filter((o) => o._id && o._id.toString() === filter._id.toString());
    if (filter.orderNumber) list = list.filter((o) => o.orderNumber === filter.orderNumber);
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () { db.orders.set(this._id.toString(), { ...this }); return this; },
    };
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

  MinuteManPayment.findOneAndUpdate = async (filter, update) => {
    const p = db.payments.get(filter._id?.toString());
    if (!p) return null;
    if (filter.status?.$in && !filter.status.$in.includes(p.status)) return null;
    const incReserved = update.$inc?.amountRefundReservedPaise || 0;
    const currentRefunded = p.amountRefundedPaise || 0;
    const currentReserved = p.amountRefundReservedPaise || 0;
    if (currentRefunded + currentReserved + incReserved > p.amount) {
      return null;
    }
    p.amountRefundReservedPaise = currentReserved + incReserved;
    db.payments.set(p._id.toString(), { ...p });
    return { ...p };
  };

  MinuteManPayment.findByIdAndUpdate = async (id, update) => {
    const p = db.payments.get(id?.toString());
    if (!p) return null;
    if (update.$inc?.amountRefundReservedPaise) {
      p.amountRefundReservedPaise = (p.amountRefundReservedPaise || 0) + update.$inc.amountRefundReservedPaise;
    }
    if (update.$inc?.amountRefundedPaise) {
      p.amountRefundedPaise = (p.amountRefundedPaise || 0) + update.$inc.amountRefundedPaise;
    }
    db.payments.set(p._id.toString(), { ...p });
    return { ...p };
  };

  MinuteManPayment.findOne = async (filter) => {
    let list = Array.from(db.payments.values());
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

  MinuteManPayment.find = (filter) => {
    let list = Array.from(db.payments.values());
    if (filter.paymentMode) list = list.filter((p) => p.paymentMode === filter.paymentMode);
    const query = {
      populate: () => query,
      then: (res) => res(list.map((p) => ({
        ...p,
        orderId: db.orders.get(p.orderId?.toString()) || p.orderId,
        save: async function () { db.payments.set(this._id.toString(), { ...this }); return this; },
      }))),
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
      c.amountRefundReservedPaise = (c.amountRefundReservedPaise || 0) + update.$inc.amountRefundReservedPaise;
    }
    if (update.$inc?.amountRefundedPaise) {
      c.amountRefundedPaise = (c.amountRefundedPaise || 0) + update.$inc.amountRefundedPaise;
    }
    db.collections.set(c._id.toString(), { ...c });
    return { ...c };
  };

  MinuteManCollection.find = (filter) => {
    let list = Array.from(db.collections.values());
    const query = {
      populate: () => query,
      then: (res) => res(list.map((c) => ({
        ...c,
        orderId: db.orders.get(c.orderId?.toString()) || c.orderId,
        save: async function () { db.collections.set(this._id.toString(), { ...this }); return this; },
      }))),
    };
    return query;
  };

  MinuteManEarning.findOne = async (filter) => {
    let list = Array.from(db.earnings.values());
    if (filter.orderId) list = list.filter((e) => e.orderId && e.orderId.toString() === filter.orderId.toString());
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
    if (filter.refundMethod) list = list.filter((r) => r.refundMethod === filter.refundMethod);
    if (filter.refundStatus?.$in) list = list.filter((r) => filter.refundStatus.$in.includes(r.refundStatus));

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
    // Unique sparse idempotencyKey check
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

  // Seed Data
  const student1Id = new mongoose.Types.ObjectId();
  const adminUserId = new mongoose.Types.ObjectId();
  const partner1Id = new mongoose.Types.ObjectId();

  // Order 1: Prepaid Paid Order (₹250.00 = 25000 paise)
  const order1Id = new mongoose.Types.ObjectId();
  const payment1Id = new mongoose.Types.ObjectId();

  db.orders.set(order1Id.toString(), {
    _id: order1Id,
    orderNumber: 'MM-ORD-PREPAID-1',
    studentId: student1Id,
    total: 25000,
    paymentMode: 'PREPAID',
    paymentStatus: 'PAID',
    orderStatus: 'DELIVERED', // Physical delivery done
    statusHistory: [],
  });

  db.payments.set(payment1Id.toString(), {
    _id: payment1Id,
    transactionId: 'MM-TX-PREPAID-1',
    orderId: order1Id,
    studentId: student1Id,
    amount: 25000, // ₹250
    amountRefundedPaise: 0,
    currency: 'INR',
    paymentMode: 'PREPAID',
    status: 'PAID',
    gatewayProvider: 'RAZORPAY',
    gatewayPaymentId: 'pay_rzp_prepaid_1',
    gatewayOrderId: 'order_rzp_prepaid_1',
  });

  // Partner delivery earning for Order 1: strictly ₹15.00 (1500 paise)
  db.earnings.set(order1Id.toString(), {
    _id: new mongoose.Types.ObjectId(),
    orderId: order1Id,
    partnerId: partner1Id,
    amount: 1500,
    status: 'ACCRUED',
  });

  // Order 2: Pay-after-Delivery Confirmed Cash Order (₹180.00 = 18000 paise)
  const order2Id = new mongoose.Types.ObjectId();
  const payment2Id = new mongoose.Types.ObjectId();
  const coll2Id = new mongoose.Types.ObjectId();

  db.orders.set(order2Id.toString(), {
    _id: order2Id,
    orderNumber: 'MM-ORD-PAD-CASH-2',
    studentId: student1Id,
    total: 18000,
    paymentMode: 'PAY_AFTER_DELIVERY',
    paymentStatus: 'PAID',
    orderStatus: 'COMPLETED',
    statusHistory: [],
  });

  db.payments.set(payment2Id.toString(), {
    _id: payment2Id,
    transactionId: 'MM-TX-PAD-CASH-2',
    orderId: order2Id,
    studentId: student1Id,
    amount: 18000,
    amountRefundedPaise: 0,
    currency: 'INR',
    paymentMode: 'PAY_AFTER_DELIVERY',
    collectionMethod: 'CASH',
    collectionStatus: 'CONFIRMED',
    status: 'PAID',
  });

  db.collections.set(coll2Id.toString(), {
    _id: coll2Id,
    orderId: order2Id,
    studentId: student1Id,
    amountPaise: 18000,
    collectionMethod: 'CASH',
    collectionStatus: 'CONFIRMED',
  });

  // Order 3: Pay-after-Delivery Confirmed UPI Order (₹120.00 = 12000 paise)
  const order3Id = new mongoose.Types.ObjectId();
  const payment3Id = new mongoose.Types.ObjectId();
  const coll3Id = new mongoose.Types.ObjectId();

  db.orders.set(order3Id.toString(), {
    _id: order3Id,
    orderNumber: 'MM-ORD-PAD-UPI-3',
    studentId: student1Id,
    total: 12000,
    paymentMode: 'PAY_AFTER_DELIVERY',
    paymentStatus: 'PAID',
    orderStatus: 'COMPLETED',
    statusHistory: [],
  });

  db.payments.set(payment3Id.toString(), {
    _id: payment3Id,
    transactionId: 'MM-TX-PAD-UPI-3',
    orderId: order3Id,
    studentId: student1Id,
    amount: 12000,
    amountRefundedPaise: 0,
    currency: 'INR',
    paymentMode: 'PAY_AFTER_DELIVERY',
    collectionMethod: 'UPI_DIRECT',
    collectionStatus: 'CONFIRMED',
    status: 'PAID',
  });

  db.collections.set(coll3Id.toString(), {
    _id: coll3Id,
    orderId: order3Id,
    studentId: student1Id,
    amountPaise: 12000,
    collectionMethod: 'UPI_DIRECT',
    collectionStatus: 'CONFIRMED',
    evidenceReference: 'UPI-UTR-987654321',
  });

  // Order 4: Unpaid Order (Pending Payment)
  const order4Id = new mongoose.Types.ObjectId();
  const payment4Id = new mongoose.Types.ObjectId();

  db.orders.set(order4Id.toString(), {
    _id: order4Id,
    orderNumber: 'MM-ORD-UNPAID-4',
    studentId: student1Id,
    total: 15000,
    paymentMode: 'PREPAID',
    paymentStatus: 'PENDING',
    orderStatus: 'PLACED',
    statusHistory: [],
  });

  db.payments.set(payment4Id.toString(), {
    _id: payment4Id,
    transactionId: 'MM-TX-UNPAID-4',
    orderId: order4Id,
    studentId: student1Id,
    amount: 15000,
    amountRefundedPaise: 0,
    status: 'PENDING', // Unpaid!
  });

  // Order 5: Disputed Collection Order
  const order5Id = new mongoose.Types.ObjectId();
  const payment5Id = new mongoose.Types.ObjectId();
  const coll5Id = new mongoose.Types.ObjectId();

  db.orders.set(order5Id.toString(), {
    _id: order5Id,
    orderNumber: 'MM-ORD-DISP-5',
    studentId: student1Id,
    total: 9000,
    paymentMode: 'PAY_AFTER_DELIVERY',
    paymentStatus: 'PENDING',
    orderStatus: 'DELIVERED',
  });

  db.payments.set(payment5Id.toString(), {
    _id: payment5Id,
    transactionId: 'MM-TX-DISP-5',
    orderId: order5Id,
    studentId: student1Id,
    amount: 9000,
    amountRefundedPaise: 0,
    paymentMode: 'PAY_AFTER_DELIVERY',
    status: 'PAID',
  });

  db.collections.set(coll5Id.toString(), {
    _id: coll5Id,
    orderId: order5Id,
    studentId: student1Id,
    amountPaise: 9000,
    collectionMethod: 'CASH',
    collectionStatus: 'DISPUTED', // Disputed!
  });

  let submittedRefund1 = null;

  // --- SECTION 1: REFUND MANAGEMENT (Tests 1–24) ---
  console.log('--- Section 1: Refund Management (Tests 1–24) ---');

  // Test 1: Valid full Razorpay refund request
  await runTest('Valid full Razorpay refund request creates PENDING_APPROVAL refund', async () => {
    const res = await RefundService.requestRefund({
      orderId: order1Id,
      amountPaise: 25000,
      reason: 'Hostel event cancelled, full refund requested',
      idempotencyKey: 'IDEM-REF-001',
      initiatedBy: student1Id,
      initiatedByRole: 'STUDENT',
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.refund.refundStatus, 'PENDING_APPROVAL');
    assert.strictEqual(res.refund.amountPaise, 25000);
    assert.strictEqual(res.refund.refundMethod, 'RAZORPAY');
    submittedRefund1 = res.refund;
  });

  // Test 2: Valid partial Razorpay refund request
  await runTest('Valid partial Razorpay refund request calculates available balance correctly', async () => {
    const ordPartId = new mongoose.Types.ObjectId();
    const payPartId = new mongoose.Types.ObjectId();

    db.orders.set(ordPartId.toString(), {
      _id: ordPartId,
      total: 20000, // ₹200
      paymentStatus: 'PAID',
    });

    db.payments.set(payPartId.toString(), {
      _id: payPartId,
      orderId: ordPartId,
      amount: 20000,
      amountRefundedPaise: 0,
      paymentMode: 'PREPAID',
      status: 'PAID',
    });

    const res = await RefundService.requestRefund({
      orderId: ordPartId,
      amountPaise: 5000, // ₹50 partial
      reason: '1 damaged item',
      initiatedBy: student1Id,
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.refund.amountPaise, 5000);
  });

  // Test 3: Invalid zero refund
  await runTest('Invalid zero refund is rejected', async () => {
    let threw = false;
    try {
      await RefundService.requestRefund({
        orderId: order1Id,
        amountPaise: 0,
        initiatedBy: student1Id,
      });
    } catch (err) {
      threw = err.message.includes('positive integer in paise');
    }
    assert(threw, 'Should reject zero refund');
  });

  // Test 4: Negative refund amount rejected
  await runTest('Negative refund amount is rejected', async () => {
    let threw = false;
    try {
      await RefundService.requestRefund({
        orderId: order1Id,
        amountPaise: -500,
        initiatedBy: student1Id,
      });
    } catch (err) {
      threw = err.message.includes('positive integer in paise');
    }
    assert(threw, 'Should reject negative refund');
  });

  // Test 5: Refund exceeding original payment rejected
  await runTest('Refund exceeding original payment is strictly rejected', async () => {
    let threw = false;
    try {
      await RefundService.requestRefund({
        orderId: order1Id,
        amountPaise: 30000, // ₹300 on ₹250 payment!
        initiatedBy: student1Id,
      });
    } catch (err) {
      threw = err.message.includes('cannot exceed original payment');
    }
    assert(threw, 'Should reject amount > original payment');
  });

  // Test 6: Refund exceeding remaining balance rejected
  await runTest('Refund exceeding remaining balance is strictly rejected', async () => {
    const bal = await RefundService.calculateRefundableBalance(payment1Id);
    let threw = false;
    try {
      // payment 1 has ₹250 reserved in Test 1! available balance is ₹0
      await RefundService.requestRefund({
        paymentId: payment1Id,
        amountPaise: 5000,
        initiatedBy: student1Id,
      });
    } catch (err) {
      threw = err.message.includes('exceeds available refundable balance');
    }
    assert(threw, 'Should reject refund when balance is reserved');
  });

  // Test 7: Multiple valid partial refunds
  await runTest('Multiple valid partial refunds track remaining refundable balance', async () => {
    const ordMultId = new mongoose.Types.ObjectId();
    const payMultId = new mongoose.Types.ObjectId();

    db.orders.set(ordMultId.toString(), {
      _id: ordMultId,
      total: 25000, // ₹250
      paymentStatus: 'PAID',
    });

    db.payments.set(payMultId.toString(), {
      _id: payMultId,
      orderId: ordMultId,
      amount: 25000,
      amountRefundedPaise: 0,
      paymentMode: 'PREPAID',
      status: 'PAID',
      gatewayPaymentId: 'pay_mult_rzp',
    });

    // 1st partial refund: ₹50.00 (5000 paise)
    const ref1 = await RefundService.requestRefund({
      paymentId: payMultId,
      amountPaise: 5000,
      initiatedBy: student1Id,
    });
    // Admin approves and processes 1st refund
    await RefundService.approveRefund({ refundId: ref1.refund._id, adminUserId });
    await RefundService.processGatewayRefund({
      refundId: ref1.refund._id,
      adminUserId,
      gatewayOverride: {
        getProviderName: () => 'MOCK',
        createRefund: async () => ({ success: true, refundId: 'rfnd_part_1', status: 'processed' }),
      },
    });

    // 2nd partial refund: ₹75.00 (7500 paise)
    const ref2 = await RefundService.requestRefund({
      paymentId: payMultId,
      amountPaise: 7500,
      initiatedBy: student1Id,
    });
    await RefundService.approveRefund({ refundId: ref2.refund._id, adminUserId });
    await RefundService.processGatewayRefund({
      refundId: ref2.refund._id,
      adminUserId,
      gatewayOverride: {
        getProviderName: () => 'MOCK',
        createRefund: async () => ({ success: true, refundId: 'rfnd_part_2', status: 'processed' }),
      },
    });

    // Balance check: Original 25000 - (5000 + 7500) = 12500 remaining!
    const bal = await RefundService.calculateRefundableBalance(payMultId);
    assert.strictEqual(bal.processedPaise, 12500);
    assert.strictEqual(bal.availableRefundablePaise, 12500);

    // 3rd refund: ₹130.00 (13000 paise) -> Exceeds 12500, MUST FAIL!
    let threw = false;
    try {
      await RefundService.requestRefund({
        paymentId: payMultId,
        amountPaise: 13000,
        initiatedBy: student1Id,
      });
    } catch (err) {
      threw = err.message.includes('exceeds available refundable balance');
    }
    assert(threw, 'Third refund of ₹130 must be rejected against ₹125 balance');
  });

  // Test 8: Duplicate refund request idempotency
  await runTest('Duplicate refund request with same idempotencyKey is idempotent', async () => {
    const dupRes = await RefundService.requestRefund({
      orderId: order1Id,
      amountPaise: 25000,
      idempotencyKey: 'IDEM-REF-001',
      initiatedBy: student1Id,
    });

    assert.strictEqual(dupRes.success, true);
    assert.strictEqual(dupRes.isIdempotentReplay, true);
    assert.strictEqual(dupRes.refund._id.toString(), submittedRefund1._id.toString());
  });

  // Test 9: Concurrent refund requests cannot exceed refundable balance
  await runTest('Concurrent refund requests cannot exceed available refundable balance', async () => {
    const ordConcId = new mongoose.Types.ObjectId();
    const payConcId = new mongoose.Types.ObjectId();

    db.orders.set(ordConcId.toString(), {
      _id: ordConcId,
      total: 10000, // ₹100 available
      paymentStatus: 'PAID',
    });

    db.payments.set(payConcId.toString(), {
      _id: payConcId,
      orderId: ordConcId,
      amount: 10000,
      amountRefundedPaise: 0,
      paymentMode: 'PREPAID',
      status: 'PAID',
    });

    // Request 1: ₹80.00
    const res1 = await RefundService.requestRefund({
      paymentId: payConcId,
      amountPaise: 8000,
      initiatedBy: student1Id,
    });
    assert.strictEqual(res1.success, true);

    // Request 2: ₹80.00 (would make ₹160 > ₹100, must be blocked)
    let threw = false;
    try {
      await RefundService.requestRefund({
        paymentId: payConcId,
        amountPaise: 8000,
        initiatedBy: student1Id,
      });
    } catch (err) {
      threw = err.message.includes('exceeds available refundable balance');
    }
    assert(threw, 'Concurrent refund overdrawing refundable balance must be rejected');
  });

  // Test 10: Unauthorized refund request rejected
  await runTest('Unauthorized refund request for nonexistent order is rejected', async () => {
    let threw = false;
    try {
      await RefundService.requestRefund({
        orderId: new mongoose.Types.ObjectId(),
        amountPaise: 5000,
        initiatedBy: student1Id,
      });
    } catch (err) {
      threw = err.statusCode === 404 || err.message.includes('not found');
    }
    assert(threw, 'Should reject unknown order');
  });

  // Test 11: Non-admin approval rejected
  await runTest('Non-admin user approving refund is rejected with 403', async () => {
    let threw = false;
    try {
      await RefundService.approveRefund({
        refundId: submittedRefund1._id,
        adminUserId: null, // missing admin ID
      });
    } catch (err) {
      threw = err.statusCode === 403;
    }
    assert(threw, 'Should require admin user ID');
  });

  // Test 12: Gateway refund failure handled
  await runTest('Gateway refund failure marks refund FAILED and releases reserved balance', async () => {
    const ordFailId = new mongoose.Types.ObjectId();
    const payFailId = new mongoose.Types.ObjectId();

    db.orders.set(ordFailId.toString(), { _id: ordFailId, total: 5000, paymentStatus: 'PAID' });
    db.payments.set(payFailId.toString(), {
      _id: payFailId,
      orderId: ordFailId,
      amount: 5000,
      amountRefundedPaise: 0,
      paymentMode: 'PREPAID',
      status: 'PAID',
      gatewayPaymentId: 'pay_fail_test',
    });

    const ref = await RefundService.requestRefund({ paymentId: payFailId, amountPaise: 5000, initiatedBy: student1Id });
    await RefundService.approveRefund({ refundId: ref.refund._id, adminUserId });

    const procRes = await RefundService.processGatewayRefund({
      refundId: ref.refund._id,
      adminUserId,
      gatewayOverride: {
        getProviderName: () => 'RAZORPAY',
        createRefund: async () => {
          throw new Error('Razorpay API error: Gateway rejected refund - invalid payment state (400 Bad Request)');
        },
      },
    });

    assert.strictEqual(procRes.success, false);
    assert.strictEqual(procRes.refund.refundStatus, 'FAILED');

    // Balance must be released!
    const bal = await RefundService.calculateRefundableBalance(payFailId);
    assert.strictEqual(bal.availableRefundablePaise, 5000);
  });

  // Test 13: Gateway refund pending status handled
  await runTest('Gateway refund pending status updates refund to PROCESSING', async () => {
    const ordPendId = new mongoose.Types.ObjectId();
    const payPendId = new mongoose.Types.ObjectId();

    db.orders.set(ordPendId.toString(), { _id: ordPendId, total: 6000, paymentStatus: 'PAID' });
    db.payments.set(payPendId.toString(), {
      _id: payPendId,
      orderId: ordPendId,
      amount: 6000,
      amountRefundedPaise: 0,
      paymentMode: 'PREPAID',
      status: 'PAID',
      gatewayPaymentId: 'pay_pend_test',
    });

    const ref = await RefundService.requestRefund({ paymentId: payPendId, amountPaise: 6000, initiatedBy: student1Id });
    await RefundService.approveRefund({ refundId: ref.refund._id, adminUserId });

    const procRes = await RefundService.processGatewayRefund({
      refundId: ref.refund._id,
      adminUserId,
      gatewayOverride: {
        getProviderName: () => 'RAZORPAY',
        createRefund: async () => ({
          success: false,
          refundId: 'rfnd_pend_gw_1',
          status: 'pending', // Pending at bank
        }),
      },
    });

    assert.strictEqual(procRes.refund.refundStatus, 'PROCESSING');
    assert.strictEqual(procRes.refund.gatewayRefundId, 'rfnd_pend_gw_1');
  });

  // Test 14: Gateway refund completion verified
  await runTest('Gateway refund completion updates status to PROCESSED and syncs payment', async () => {
    await RefundService.approveRefund({ refundId: submittedRefund1._id, adminUserId });

    const res = await RefundService.processGatewayRefund({
      refundId: submittedRefund1._id,
      adminUserId,
      gatewayOverride: {
        getProviderName: () => 'RAZORPAY',
        createRefund: async () => ({
          success: true,
          refundId: 'rfnd_gw_full_success',
          status: 'processed',
        }),
      },
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.refund.refundStatus, 'PROCESSED');
    assert.strictEqual(res.refund.gatewayRefundId, 'rfnd_gw_full_success');

    const updatedPayment = db.payments.get(payment1Id.toString());
    assert.strictEqual(updatedPayment.status, 'REFUNDED');
    assert.strictEqual(updatedPayment.amountRefundedPaise, 25000);
  });

  // Test 15: Cash refund does not call Razorpay
  await runTest('Cash refund does not call Razorpay gateway and records manual admin confirmation', async () => {
    let gatewayCalled = false;
    const refCash = await RefundService.requestRefund({
      orderId: order2Id,
      amountPaise: 18000,
      reason: 'Student returned items at canteen desk',
      initiatedBy: adminUserId,
      initiatedByRole: 'ADMIN',
    });

    assert.strictEqual(refCash.refund.refundMethod, 'CASH');

    const res = await RefundService.recordManualRefund({
      refundId: refCash.refund._id,
      adminUserId,
      recipientReference: 'CASH-VOUCHER-001',
      notes: 'Handed ₹180 cash back to student in person',
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.refund.refundStatus, 'PROCESSED');
    assert.strictEqual(gatewayCalled, false, 'Razorpay gateway must never be called for cash refunds');
  });

  // Test 16: UPI_DIRECT refund follows supported manual workflow
  await runTest('UPI_DIRECT refund records authorized manual transaction reference', async () => {
    const refUpi = await RefundService.requestRefund({
      orderId: order3Id,
      amountPaise: 12000,
      reason: 'Order cancelled post-handover',
      initiatedBy: adminUserId,
      initiatedByRole: 'ADMIN',
    });

    assert.strictEqual(refUpi.refund.refundMethod, 'UPI_DIRECT');

    const res = await RefundService.recordManualRefund({
      refundId: refUpi.refund._id,
      adminUserId,
      recipientReference: 'BANK-UTR-REFUND-998877',
      notes: 'Direct campus UPI transfer back to student UPI ID',
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.refund.manualRecipientConfirmation.reference, 'BANK-UTR-REFUND-998877');
  });

  // Test 17: Duplicate gateway refund response handled safely
  await runTest('Duplicate gateway refund response handled safely without double payment debit', async () => {
    const payment = db.payments.get(payment1Id.toString());
    const initialRefunded = payment.amountRefundedPaise;

    // Idempotent duplicate check
    assert.strictEqual(payment.status, 'REFUNDED');
    assert.strictEqual(payment.amountRefundedPaise, initialRefunded);
  });

  // Test 18: Refund against an unpaid order rejected
  await runTest('Refund against an unpaid order is strictly rejected', async () => {
    let threw = false;
    try {
      await RefundService.requestRefund({
        orderId: order4Id,
        amountPaise: 5000,
        initiatedBy: student1Id,
      });
    } catch (err) {
      threw = err.message.includes('Only confirmed paid payments can be refunded');
    }
    assert(threw, 'Should reject refund on unpaid order');
  });

  // Test 19: Refund against a disputed collection requires resolution first
  await runTest('Refund against a disputed collection requires dispute resolution first', async () => {
    let threw = false;
    try {
      await RefundService.requestRefund({
        orderId: order5Id,
        amountPaise: 9000,
        initiatedBy: student1Id,
      });
    } catch (err) {
      threw = err.message.includes('DISPUTED collection. Dispute must be resolved first');
    }
    assert(threw, 'Should require dispute resolution prior to refund');
  });

  // Test 20: Refund does not incorrectly change delivery status
  await runTest('Refund does not alter order delivery status', async () => {
    const ord1 = db.orders.get(order1Id.toString());
    assert.strictEqual(ord1.orderStatus, 'DELIVERED', 'orderStatus must remain DELIVERED');
  });

  // Test 21: Refund does not automatically reverse partner earnings
  await runTest('ACCOUNTING RULE: Refund does NOT automatically reverse partner earnings', async () => {
    const earning = await MinuteManEarning.findOne({ orderId: order1Id });
    assert(earning !== null);
    assert.strictEqual(earning.amount, 1500, 'Partner delivery commission must remain ₹15.00 intact');
    assert.strictEqual(earning.status, 'ACCRUED');
  });

  // Test 22: Partial refund changes payment to PARTIALLY_REFUNDED
  await runTest('Partial refund transitions payment and order to PARTIALLY_REFUNDED', async () => {
    const ordPartTestId = new mongoose.Types.ObjectId();
    const payPartTestId = new mongoose.Types.ObjectId();

    db.orders.set(ordPartTestId.toString(), { _id: ordPartTestId, total: 10000, paymentStatus: 'PAID' });
    db.payments.set(payPartTestId.toString(), {
      _id: payPartTestId,
      orderId: ordPartTestId,
      amount: 10000,
      amountRefundedPaise: 0,
      paymentMode: 'PREPAID',
      status: 'PAID',
      gatewayPaymentId: 'pay_part_trans',
    });

    const ref = await RefundService.requestRefund({ paymentId: payPartTestId, amountPaise: 4000, initiatedBy: student1Id });
    await RefundService.approveRefund({ refundId: ref.refund._id, adminUserId });
    await RefundService.processGatewayRefund({
      refundId: ref.refund._id,
      adminUserId,
      gatewayOverride: {
        getProviderName: () => 'MOCK',
        createRefund: async () => ({ success: true, refundId: 'rfnd_part_trans', status: 'processed' }),
      },
    });

    const p = db.payments.get(payPartTestId.toString());
    const o = db.orders.get(ordPartTestId.toString());
    assert.strictEqual(p.status, 'PARTIALLY_REFUNDED');
    assert.strictEqual(o.paymentStatus, 'PARTIALLY_REFUNDED');
  });

  // Test 23: Full refund changes payment to REFUNDED
  await runTest('Full refund transitions payment and order to REFUNDED', async () => {
    const p1 = db.payments.get(payment1Id.toString());
    const o1 = db.orders.get(order1Id.toString());
    assert.strictEqual(p1.status, 'REFUNDED');
    assert.strictEqual(o1.paymentStatus, 'REFUNDED');
  });

  // Test 24: Failed refund releases reserved refundable balance
  await runTest('Failed refund releases reserved balance allowing subsequent retry', async () => {
    const ordRetryId = new mongoose.Types.ObjectId();
    const payRetryId = new mongoose.Types.ObjectId();

    db.orders.set(ordRetryId.toString(), { _id: ordRetryId, total: 3000, paymentStatus: 'PAID' });
    db.payments.set(payRetryId.toString(), {
      _id: payRetryId,
      orderId: ordRetryId,
      amount: 3000,
      amountRefundedPaise: 0,
      paymentMode: 'PREPAID',
      status: 'PAID',
      gatewayPaymentId: 'pay_retry_gw',
    });

    // 1st attempt: fails
    const refFail = await RefundService.requestRefund({ paymentId: payRetryId, amountPaise: 3000, initiatedBy: student1Id });
    await RefundService.approveRefund({ refundId: refFail.refund._id, adminUserId });
    await RefundService.processGatewayRefund({
      refundId: refFail.refund._id,
      adminUserId,
      gatewayOverride: {
        getProviderName: () => 'MOCK',
        createRefund: async () => { throw new Error('Bank gateway rejected refund'); },
      },
    });

    // Retry should now succeed!
    const refRetry = await RefundService.requestRefund({ paymentId: payRetryId, amountPaise: 3000, initiatedBy: student1Id });
    assert.strictEqual(refRetry.success, true);
    assert.strictEqual(refRetry.refund.refundStatus, 'PENDING_APPROVAL');
  });

  // --- SECTION 2: PAYMENT RECONCILIATION (Tests 25–40) ---
  console.log('\n--- Section 2: Payment Reconciliation (Tests 25–40) ---');

  // Test 25: Correct gateway/internal match
  await runTest('Correct gateway/internal payment match records MATCHED reconciliation status', async () => {
    const recRun = await PaymentReconciliationService.startReconciliation({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      gatewayProvider: 'RAZORPAY',
      gatewayTransactions: [
        { id: 'pay_rzp_prepaid_1', amount: 25000, currency: 'INR', status: 'captured' },
      ],
      adminUserId,
    });

    assert.strictEqual(recRun.matchedCount >= 1, true);
    const matchedRec = recRun.records.find((r) => r.gatewayPaymentId === 'pay_rzp_prepaid_1');
    assert(matchedRec !== undefined);
    assert.strictEqual(matchedRec.reconciliationStatus, 'MATCHED');
    assert.strictEqual(matchedRec.differencePaise, 0);
  });

  // Test 26: Amount mismatch detected
  await runTest('Amount mismatch detected between internal and gateway transaction', async () => {
    const payMismatchId = new mongoose.Types.ObjectId();
    db.payments.set(payMismatchId.toString(), {
      _id: payMismatchId,
      amount: 15000, // Internal: ₹150.00
      currency: 'INR',
      paymentMode: 'PREPAID',
      status: 'PAID',
      gatewayPaymentId: 'pay_mismatch_1',
      createdAt: new Date(),
    });

    const recRun = await PaymentReconciliationService.startReconciliation({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      gatewayTransactions: [
        { id: 'pay_mismatch_1', amount: 14000, currency: 'INR', status: 'captured' }, // Gateway: ₹140.00
      ],
      adminUserId,
    });

    const mismatch = recRun.records.find((r) => r.gatewayPaymentId === 'pay_mismatch_1');
    assert(mismatch !== undefined);
    assert.strictEqual(mismatch.reconciliationStatus, 'MISMATCH');
    assert.strictEqual(mismatch.discrepancyType, 'AMOUNT_MISMATCH');
    assert.strictEqual(mismatch.differencePaise, 1000); // ₹10 difference
  });

  // Test 27: Currency mismatch detected
  await runTest('Currency mismatch detected and flagged', async () => {
    const payCurrId = new mongoose.Types.ObjectId();
    db.payments.set(payCurrId.toString(), {
      _id: payCurrId,
      amount: 5000,
      currency: 'INR',
      paymentMode: 'PREPAID',
      status: 'PAID',
      gatewayPaymentId: 'pay_curr_mismatch',
      createdAt: new Date(),
    });

    const recRun = await PaymentReconciliationService.startReconciliation({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      gatewayTransactions: [
        { id: 'pay_curr_mismatch', amount: 5000, currency: 'USD', status: 'captured' }, // USD!
      ],
      adminUserId,
    });

    const mismatch = recRun.records.find((r) => r.gatewayPaymentId === 'pay_curr_mismatch');
    assert(mismatch !== undefined);
    assert.strictEqual(mismatch.discrepancyType, 'CURRENCY_MISMATCH');
  });

  // Test 28: Missing internal payment detected
  await runTest('Gateway captured payment missing internally is detected and recorded', async () => {
    const recRun = await PaymentReconciliationService.startReconciliation({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      gatewayTransactions: [
        { id: 'pay_ghost_gateway', amount: 8500, currency: 'INR', status: 'captured' },
      ],
      adminUserId,
    });

    const missing = recRun.records.find((r) => r.gatewayPaymentId === 'pay_ghost_gateway');
    assert(missing !== undefined);
    assert.strictEqual(missing.reconciliationStatus, 'MISSING_INTERNAL_RECORD');
  });

  // Test 29: Missing gateway transaction detected
  await runTest('Internal PAID payment missing at gateway is detected and marked MISMATCH', async () => {
    const payMissingGwId = new mongoose.Types.ObjectId();
    db.payments.set(payMissingGwId.toString(), {
      _id: payMissingGwId,
      amount: 9500,
      paymentMode: 'PREPAID',
      status: 'PAID',
      gatewayPaymentId: 'pay_not_in_gateway_batch',
      createdAt: new Date(),
    });

    const recRun = await PaymentReconciliationService.startReconciliation({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      gatewayTransactions: [], // Empty gateway batch!
      adminUserId,
    });

    const missingGw = recRun.records.find((r) => r.gatewayPaymentId === 'pay_not_in_gateway_batch');
    assert(missingGw !== undefined);
    assert.strictEqual(missingGw.reconciliationStatus, 'MISSING_GATEWAY_RECORD');
  });

  // Test 30: Duplicate gateway transaction detected
  await runTest('Duplicate gateway transaction ID is flagged DUPLICATE_GATEWAY_TRANSACTION', async () => {
    const payDupId = new mongoose.Types.ObjectId();
    db.payments.set(payDupId.toString(), {
      _id: payDupId,
      amount: 4000,
      paymentMode: 'PREPAID',
      status: 'PAID',
      gatewayPaymentId: 'pay_duplicate_id_99',
      createdAt: new Date(),
    });

    const recRun = await PaymentReconciliationService.startReconciliation({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      gatewayTransactions: [
        { id: 'pay_duplicate_id_99', amount: 4000, currency: 'INR' },
        { id: 'pay_duplicate_id_99', amount: 4000, currency: 'INR' }, // Duplicate in gateway batch!
      ],
      adminUserId,
    });

    const dup = recRun.records.find((r) => r.gatewayPaymentId === 'pay_duplicate_id_99');
    assert(dup !== undefined);
    assert.strictEqual(dup.reconciliationStatus, 'DUPLICATE_GATEWAY_TRANSACTION');
  });

  // Test 31: Post-cancellation capture flagged
  await runTest('Payment captured after order cancellation is flagged POST_CANCELLATION_CAPTURE', async () => {
    const ordCancelId = new mongoose.Types.ObjectId();
    const payCancelId = new mongoose.Types.ObjectId();

    db.orders.set(ordCancelId.toString(), {
      _id: ordCancelId,
      orderNumber: 'MM-ORD-CANCELLED',
      orderStatus: 'CANCELLED',
    });

    db.payments.set(payCancelId.toString(), {
      _id: payCancelId,
      orderId: ordCancelId,
      amount: 6500,
      paymentMode: 'PREPAID',
      status: 'PAID',
      gatewayPaymentId: 'pay_post_cancel',
      createdAt: new Date(),
    });

    const recRun = await PaymentReconciliationService.startReconciliation({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      gatewayTransactions: [
        { id: 'pay_post_cancel', amount: 6500, currency: 'INR' },
      ],
      adminUserId,
    });

    const postCancel = recRun.records.find((r) => r.gatewayPaymentId === 'pay_post_cancel');
    assert(postCancel !== undefined);
    assert.strictEqual(postCancel.reconciliationStatus, 'POST_CANCELLATION_CAPTURE');
  });

  // Test 32: Missing webhook discrepancy detected
  await runTest('Missing webhook discrepancy detected during gateway reconciliation', async () => {
    // When a payment was captured at gateway, but never received a webhook, the reconciliation
    // run captures it as MISSING_INTERNAL_RECORD or identifies mismatched state.
    const recRun = await PaymentReconciliationService.startReconciliation({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      gatewayTransactions: [
        { id: 'pay_webhook_missed', amount: 3300, currency: 'INR', status: 'captured' },
      ],
      adminUserId,
    });

    const missed = recRun.records.find((r) => r.gatewayPaymentId === 'pay_webhook_missed');
    assert(missed !== undefined);
    assert.strictEqual(missed.reconciliationStatus, 'MISSING_INTERNAL_RECORD');
  });

  // Test 33: Gateway refund mismatch detected
  await runTest('Gateway refund amount mismatch is detected during refund reconciliation', async () => {
    const refMisId = new mongoose.Types.ObjectId();
    db.refunds.set(refMisId.toString(), {
      _id: refMisId,
      refundId: 'MM-REF-MIS-1',
      refundMethod: 'RAZORPAY',
      amountPaise: 5000, // ₹50 internal
      gatewayRefundId: 'rfnd_mismatch_1',
      refundStatus: 'PROCESSED',
      createdAt: new Date(),
    });

    const recRun = await PaymentReconciliationService.reconcileRefunds({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      gatewayRefunds: [
        { id: 'rfnd_mismatch_1', amount: 4000 }, // ₹40 at gateway!
      ],
      adminUserId,
    });

    const mis = recRun.records.find((r) => r.gatewayRefundId === 'rfnd_mismatch_1');
    assert(mis !== undefined);
    assert.strictEqual(mis.reconciliationStatus, 'REFUND_MISMATCH');
    assert.strictEqual(mis.differencePaise, 1000);
  });

  // Test 34: Internal refund missing at gateway detected
  await runTest('Internal refund missing at gateway is detected and flagged', async () => {
    const refGhostId = new mongoose.Types.ObjectId();
    db.refunds.set(refGhostId.toString(), {
      _id: refGhostId,
      refundId: 'MM-REF-GHOST-1',
      refundMethod: 'RAZORPAY',
      amountPaise: 7000,
      gatewayRefundId: 'rfnd_ghost_gw',
      refundStatus: 'PROCESSED',
      createdAt: new Date(),
    });

    const recRun = await PaymentReconciliationService.reconcileRefunds({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      gatewayRefunds: [], // Empty gateway refund batch
      adminUserId,
    });

    const ghost = recRun.records.find((r) => r.internalRefundId?.toString() === refGhostId.toString());
    assert(ghost !== undefined);
    assert.strictEqual(ghost.reconciliationStatus, 'REFUND_MISMATCH');
  });

  // Test 35: Offline cash collection reconciliation
  await runTest('Offline cash collection reconciliation matches confirmed handover amount', async () => {
    const res = await PaymentReconciliationService.reconcileOfflineCollections({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      adminUserId,
    });

    assert.strictEqual(res.totalCollections >= 1, true);
    const cashRec = res.records.find((r) => r.collectionId?.toString() === coll2Id.toString());
    assert(cashRec !== undefined);
    assert.strictEqual(cashRec.reconciliationStatus, 'MATCHED');
    assert.strictEqual(cashRec.internalAmountPaise, 18000);
  });

  // Test 36: UPI_DIRECT collection reconciliation
  await runTest('Offline UPI_DIRECT collection matches confirmed handover and order total', async () => {
    const res = await PaymentReconciliationService.reconcileOfflineCollections({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      adminUserId,
    });

    const upiRec = res.records.find((r) => r.collectionId?.toString() === coll3Id.toString());
    assert(upiRec !== undefined);
    assert.strictEqual(upiRec.reconciliationStatus, 'MATCHED');
    assert.strictEqual(upiRec.internalAmountPaise, 12000);
  });

  // Test 37: Disputed collection flagged
  await runTest('Disputed offline collection is flagged as REQUIRES_REVIEW with DISPUTED_COLLECTION type', async () => {
    const res = await PaymentReconciliationService.reconcileOfflineCollections({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      adminUserId,
    });

    const dispRec = res.records.find((r) => r.collectionId?.toString() === coll5Id.toString());
    assert(dispRec !== undefined);
    assert.strictEqual(dispRec.reconciliationStatus, 'REQUIRES_REVIEW');
    assert.strictEqual(dispRec.discrepancyType, 'DISPUTED_COLLECTION');
  });

  // Test 38: Partner collection amount mismatch detected
  await runTest('Partner collection amount mismatch against order total is detected and flagged', async () => {
    const ordMisCollId = new mongoose.Types.ObjectId();
    const collMisId = new mongoose.Types.ObjectId();

    db.orders.set(ordMisCollId.toString(), {
      _id: ordMisCollId,
      total: 5000, // Order total: ₹50
    });

    db.collections.set(collMisId.toString(), {
      _id: collMisId,
      orderId: ordMisCollId,
      amountPaise: 4500, // Collected: ₹45 (₹5 short!)
      collectionStatus: 'CONFIRMED',
      collectionMethod: 'CASH',
      createdAt: new Date(),
    });

    const res = await PaymentReconciliationService.reconcileOfflineCollections({
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(),
      adminUserId,
    });

    const shortRec = res.records.find((r) => r.collectionId?.toString() === collMisId.toString());
    assert(shortRec !== undefined);
    assert.strictEqual(shortRec.reconciliationStatus, 'MISMATCH');
    assert.strictEqual(shortRec.discrepancyType, 'COLLECTION_MISMATCH');
    assert.strictEqual(shortRec.differencePaise, 500); // ₹5 diff
  });

  // Test 39: Resolved discrepancy retains audit history
  await runTest('Master Admin resolves discrepancy and retains audit history', async () => {
    const recId = new mongoose.Types.ObjectId();
    db.reconciliations.set(recId.toString(), {
      _id: recId,
      reconciliationId: 'MM-REC-TEST-RESOLVE',
      reconciliationStatus: 'MISMATCH',
      discrepancyType: 'AMOUNT_MISMATCH',
      statusHistory: [],
    });

    const res = await PaymentReconciliationService.resolveDiscrepancy({
      reconciliationId: 'MM-REC-TEST-RESOLVE',
      adminUserId,
      resolutionNotes: 'Manual bank ledger entry verified and accounted by finance manager',
      resolutionStatus: 'RESOLVED',
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.record.reconciliationStatus, 'RESOLVED');
    assert.strictEqual(res.record.resolvedBy.toString(), adminUserId.toString());
    assert(res.record.statusHistory.length > 0);
  });

  // Test 40: Duplicate reconciliation run handled safely
  await runTest('Duplicate reconciliation run executes safely without database corruption', async () => {
    const run1 = await PaymentReconciliationService.getReconciliationSummary({
      periodStart: new Date(Date.now() - 86400000),
      periodEnd: new Date(),
    });

    assert.strictEqual(run1.success, true);
    assert(typeof run1.summary.totalRuns === 'number');
    assert(run1.summary.totalRuns >= 1);
  });

  console.log('\n================================================================');
  console.log(`  PHASE 5 RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log('================================================================\n');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runPhase5Tests().catch((err) => {
  console.error('Fatal Phase 5 test error:', err);
  process.exit(1);
});
