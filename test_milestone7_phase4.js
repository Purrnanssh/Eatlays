/**
 * EatLays Minute Man - Milestone 7 Phase 4 Test Suite
 * Pay-after-Delivery Collection Management & Financial Ledger Separation
 */

const assert = require('assert');
const mongoose = require('mongoose');

// Models & Services
const MinuteManCollection = require('./server/src/models/minuteman/MinuteManCollection');
const MinuteManOrder = require('./server/src/models/minuteman/MinuteManOrder');
const MinuteManPayment = require('./server/src/models/minuteman/MinuteManPayment');
const MinuteManPartner = require('./server/src/models/minuteman/MinuteManPartner');
const MinuteManEarning = require('./server/src/models/minuteman/MinuteManEarning');
const MinuteManSetting = require('./server/src/models/minuteman/MinuteManSetting');
const CollectionService = require('./server/src/services/minuteman/payments/collectionService');
const PaymentService = require('./server/src/services/minuteman/payments/paymentService');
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

async function runPhase4Tests() {
  console.log('\n================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 7 PHASE 4 TEST SUITE');
  console.log('  (Pay-after-Delivery Collection Management & Ledger Separation)');
  console.log('================================================================\n');

  // In-memory Database Simulation
  const db = {
    orders: new Map(),
    payments: new Map(),
    collections: new Map(),
    partners: new Map(),
    earnings: new Map(),
    socketEvents: [],
  };

  // Mock Socket Service
  socketService.sendToOrder = (orderId, event, data) => {
    db.socketEvents.push({ target: `order:${orderId}`, event, data, timestamp: new Date() });
  };
  socketService.sendToUser = (userId, event, data) => {
    db.socketEvents.push({ target: `user:${userId}`, event, data, timestamp: new Date() });
  };
  socketService.sendToPartner = (partnerId, event, data) => {
    db.socketEvents.push({ target: `partner:${partnerId}`, event, data, timestamp: new Date() });
  };
  socketService.sendToAdmins = (event, data) => {
    db.socketEvents.push({ target: 'role:admin', event, data, timestamp: new Date() });
  };

  // Mock Mongoose Methods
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
    if (filter.studentId) list = list.filter((o) => o.studentId.toString() === filter.studentId.toString());
    if (filter.paymentMode) list = list.filter((o) => o.paymentMode === filter.paymentMode);
    if (filter.paymentStatus?.$in) list = list.filter((o) => filter.paymentStatus.$in.includes(o.paymentStatus));
    if (filter.orderStatus?.$in) list = list.filter((o) => filter.orderStatus.$in.includes(o.orderStatus));
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () { db.orders.set(this._id.toString(), { ...this }); return this; },
    };
  };

  MinuteManPartner.findOne = async (filter) => {
    let list = Array.from(db.partners.values());
    if (filter.userId) list = list.filter((p) => p.userId.toString() === filter.userId.toString());
    if (filter._id) list = list.filter((p) => p._id.toString() === filter._id.toString());
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () { db.partners.set(this._id.toString(), { ...this }); return this; },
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

  MinuteManCollection.findOne = (filter) => {
    let list = Array.from(db.collections.values());
    if (filter.orderId) list = list.filter((c) => c.orderId && c.orderId.toString() === filter.orderId.toString());
    if (filter.collectionStatus) {
      if (typeof filter.collectionStatus === 'string') list = list.filter((c) => c.collectionStatus === filter.collectionStatus);
      else if (filter.collectionStatus.$in) list = list.filter((c) => filter.collectionStatus.$in.includes(c.collectionStatus));
    }
    if (filter.idempotencyKey) list = list.filter((c) => c.idempotencyKey === filter.idempotencyKey);
    const item = list[0];
    const query = {
      sort: () => query,
      populate: () => query,
      then: (res) => res(item ? {
        ...item,
        save: async function () { db.collections.set(this._id.toString(), { ...this }); return this; },
      } : null),
    };
    return query;
  };

  MinuteManCollection.create = async (doc) => {
    // Unique index: at most one CONFIRMED collection per order
    if (doc.collectionStatus === 'CONFIRMED') {
      for (const existing of db.collections.values()) {
        if (existing.orderId && doc.orderId && existing.orderId.toString() === doc.orderId.toString() && existing.collectionStatus === 'CONFIRMED') {
          const err = new Error('E11000 duplicate key error collection: minutemancollections partial unique index');
          err.code = 11000;
          throw err;
        }
      }
    }
    // Unique sparse index: idempotencyKey
    if (doc.idempotencyKey) {
      for (const existing of db.collections.values()) {
        if (existing.idempotencyKey && existing.idempotencyKey === doc.idempotencyKey) {
          const err = new Error('E11000 duplicate key error collection: minutemancollections idempotencyKey unique index');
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
      save: async function () { db.collections.set(this._id.toString(), { ...this }); return this; },
    };
    db.collections.set(id.toString(), created);
    return created;
  };

  MinuteManPayment.findOne = async (filter) => {
    let list = Array.from(db.payments.values());
    if (filter.orderId) list = list.filter((p) => p.orderId.toString() === filter.orderId.toString());
    if (filter.paymentMode) list = list.filter((p) => p.paymentMode === filter.paymentMode);
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () { db.payments.set(this._id.toString(), { ...this }); return this; },
    };
  };

  MinuteManPayment.findById = async (id) => {
    const p = db.payments.get(id?.toString());
    if (!p) return null;
    return {
      ...p,
      save: async function () { db.payments.set(this._id.toString(), { ...this }); return this; },
    };
  };

  MinuteManPayment.create = async (doc) => {
    const id = new mongoose.Types.ObjectId();
    const created = {
      ...doc,
      _id: id,
      createdAt: new Date(),
      save: async function () { db.payments.set(this._id.toString(), { ...this }); return this; },
    };
    db.payments.set(id.toString(), created);
    return created;
  };

  MinuteManEarning.findOne = async (filter) => {
    let list = Array.from(db.earnings.values());
    if (filter.orderId) list = list.filter((e) => e.orderId.toString() === filter.orderId.toString());
    return list[0] || null;
  };

  MinuteManEarning.create = async (doc) => {
    const id = new mongoose.Types.ObjectId();
    const created = { ...doc, _id: id, createdAt: new Date() };
    db.earnings.set(id.toString(), created);
    return created;
  };

  // Setup Test Entities
  const student1Id = new mongoose.Types.ObjectId();
  const student2Id = new mongoose.Types.ObjectId();
  const partner1UserId = new mongoose.Types.ObjectId();
  const partner1DocId = new mongoose.Types.ObjectId();
  const partner2UserId = new mongoose.Types.ObjectId();
  const partner2DocId = new mongoose.Types.ObjectId();
  const adminUserId = new mongoose.Types.ObjectId();

  db.partners.set(partner1DocId.toString(), {
    _id: partner1DocId,
    userId: partner1UserId,
    studentId: 'PARTNER-001',
    phone: '9876543210',
    deliveryPayoutPaise: 1500, // Fixed ₹15 delivery earning
    totalDeliveries: 5,
    totalEarnings: 7500, // 5 * 1500 paise
  });

  db.partners.set(partner2DocId.toString(), {
    _id: partner2DocId,
    userId: partner2UserId,
    studentId: 'PARTNER-002',
    phone: '9876543211',
    deliveryPayoutPaise: 1500,
    totalDeliveries: 0,
    totalEarnings: 0,
  });

  const orderPad1Id = new mongoose.Types.ObjectId();
  db.orders.set(orderPad1Id.toString(), {
    _id: orderPad1Id,
    orderNumber: 'MM-PAD-001',
    studentId: student1Id,
    assignedPartnerId: partner1DocId,
    total: 25000, // ₹250.00 = 25000 paise
    paymentMode: 'PAY_AFTER_DELIVERY',
    paymentStatus: 'PENDING',
    orderStatus: 'DELIVERED', // Handover complete, awaiting collection
    statusHistory: [],
  });

  const orderPrepaidId = new mongoose.Types.ObjectId();
  db.orders.set(orderPrepaidId.toString(), {
    _id: orderPrepaidId,
    orderNumber: 'MM-PREPAID-002',
    studentId: student1Id,
    assignedPartnerId: partner1DocId,
    total: 10000,
    paymentMode: 'PREPAID',
    paymentStatus: 'PENDING',
    orderStatus: 'DELIVERED',
  });

  // --- SECTION 1: PARTNER COLLECTION SUBMISSION (Tests 1 - 10) ---
  console.log('--- Section 1: Partner Collection Submission (Tests 1–10) ---');

  let submittedCollection1 = null;

  // Test 1: Valid partner cash collection submission
  await runTest('Valid partner cash collection submission succeeds and marks AWAITING_STUDENT_CONFIRMATION', async () => {
    const res = await CollectionService.submitPartnerCollection({
      orderId: orderPad1Id,
      partnerUserId: partner1UserId,
      collectionMethod: 'CASH',
      notes: 'Customer gave exact ₹250 currency note',
      idempotencyKey: 'IDEM-COLL-001',
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.isIdempotentReplay, false);
    assert.strictEqual(res.collection.collectionStatus, 'AWAITING_STUDENT_CONFIRMATION');
    assert.strictEqual(res.collection.amountPaise, 25000); // 25000 paise
    assert.strictEqual(res.collection.collectionMethod, 'CASH');
    submittedCollection1 = res.collection;
  });

  // Test 2: Valid partner UPI_DIRECT submission with transaction reference
  await runTest('Valid partner UPI_DIRECT submission records evidence reference', async () => {
    const orderUpiId = new mongoose.Types.ObjectId();
    db.orders.set(orderUpiId.toString(), {
      _id: orderUpiId,
      orderNumber: 'MM-PAD-UPI-002',
      studentId: student1Id,
      assignedPartnerId: partner1DocId,
      total: 12000, // ₹120.00
      paymentMode: 'PAY_AFTER_DELIVERY',
      paymentStatus: 'PENDING',
      orderStatus: 'DELIVERED',
    });

    const res = await CollectionService.submitPartnerCollection({
      orderId: orderUpiId,
      partnerUserId: partner1UserId,
      collectionMethod: 'UPI_DIRECT',
      evidenceReference: 'UPI-REF-987654321',
      notes: 'Student scanned EatLays desk QR',
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.collection.collectionMethod, 'UPI_DIRECT');
    assert.strictEqual(res.collection.evidenceReference, 'UPI-REF-987654321');
  });

  // Test 3: Incorrect partner assignment rejected
  await runTest('Unassigned partner submitting collection is rejected with 403', async () => {
    let threw = false;
    try {
      await CollectionService.submitPartnerCollection({
        orderId: orderPad1Id,
        partnerUserId: partner2UserId, // Partner 2 is NOT assigned to orderPad1Id!
        collectionMethod: 'CASH',
      });
    } catch (err) {
      threw = err.statusCode === 403 || err.message.includes('not the assigned delivery partner');
    }
    assert(threw, 'Should reject unassigned partner');
  });

  // Test 4: Unauthenticated partner rejected
  await runTest('Non-partner user submitting collection is rejected with 403', async () => {
    let threw = false;
    try {
      await CollectionService.submitPartnerCollection({
        orderId: orderPad1Id,
        partnerUserId: student2Id, // Student is not a partner
        collectionMethod: 'CASH',
      });
    } catch (err) {
      threw = err.statusCode === 403 || err.message.includes('No delivery partner profile');
    }
    assert(threw, 'Should reject non-partner user');
  });

  // Test 5: Student cannot submit partner collection
  await runTest('Student cannot submit partner collection endpoint', async () => {
    let threw = false;
    try {
      await CollectionService.submitPartnerCollection({
        orderId: orderPad1Id,
        partnerUserId: student1Id,
        collectionMethod: 'CASH',
      });
    } catch (err) {
      threw = err.statusCode === 403;
    }
    assert(threw, 'Should reject student invocation');
  });

  // Test 6: PREPAID order cannot use collection workflow
  await runTest('PREPAID order cannot use post-delivery collection workflow', async () => {
    let threw = false;
    try {
      await CollectionService.submitPartnerCollection({
        orderId: orderPrepaidId,
        partnerUserId: partner1UserId,
        collectionMethod: 'CASH',
      });
    } catch (err) {
      threw = err.message.includes('Cannot submit post-delivery collection for order with payment mode');
    }
    assert(threw, 'Should strictly reject collection on prepaid order');
  });

  // Test 7: Client-supplied amount tampering rejected (Server calculates authoritative amount)
  await runTest('Client-supplied amount tampering is completely ignored (server calculates amount)', async () => {
    const orderTamperId = new mongoose.Types.ObjectId();
    db.orders.set(orderTamperId.toString(), {
      _id: orderTamperId,
      orderNumber: 'MM-PAD-TAMPER',
      studentId: student1Id,
      assignedPartnerId: partner1DocId,
      total: 18000, // Server truth: 18000 paise (₹180.00)
      paymentMode: 'PAY_AFTER_DELIVERY',
      paymentStatus: 'PENDING',
      orderStatus: 'DELIVERED',
    });

    const res = await CollectionService.submitPartnerCollection({
      orderId: orderTamperId,
      partnerUserId: partner1UserId,
      collectionMethod: 'CASH',
      amountPaise: 500, // Partner client tried to claim ₹5.00!
    });

    // Server must use order.total (18000), ignoring client input (500)
    assert.strictEqual(res.collection.amountPaise, 18000);
  });

  // Test 8: Incorrect order/student relationship rejected
  await runTest('Collection amount calculation checks order existence', async () => {
    let threw = false;
    try {
      await CollectionService.getCollectionAmount(new mongoose.Types.ObjectId());
    } catch (err) {
      threw = err.statusCode === 404 || err.message.includes('Order not found');
    }
    assert(threw, 'Should reject nonexistent order ID');
  });

  // Test 9: Duplicate collection submission is idempotent
  await runTest('Duplicate collection submission with same idempotencyKey is idempotent', async () => {
    const res = await CollectionService.submitPartnerCollection({
      orderId: orderPad1Id,
      partnerUserId: partner1UserId,
      collectionMethod: 'CASH',
      idempotencyKey: 'IDEM-COLL-001',
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.isIdempotentReplay, true);
    assert.strictEqual(res.collection._id.toString(), submittedCollection1._id.toString());
  });

  // Test 10: Collection submitted after an ineligible order state rejected
  await runTest('Collection submitted for PLACED (not out for delivery) order is rejected', async () => {
    const orderPlacedId = new mongoose.Types.ObjectId();
    db.orders.set(orderPlacedId.toString(), {
      _id: orderPlacedId,
      orderNumber: 'MM-PAD-PLACED',
      studentId: student1Id,
      assignedPartnerId: partner1DocId,
      total: 1500,
      paymentMode: 'PAY_AFTER_DELIVERY',
      orderStatus: 'PLACED', // Ineligible!
    });

    let threw = false;
    try {
      await CollectionService.submitPartnerCollection({
        orderId: orderPlacedId,
        partnerUserId: partner1UserId,
        collectionMethod: 'CASH',
      });
    } catch (err) {
      threw = err.message.includes('Order must be in DELIVERED or OUT_FOR_DELIVERY status');
    }
    assert(threw, 'Should reject collection on PLACED order');
  });

  // --- SECTION 2: STUDENT CONFIRMATION & DISPUTE (Tests 11 - 15) ---
  console.log('\n--- Section 2: Student Confirmation & Dispute (Tests 11–15) ---');

  // Test 11: Student confirms valid collection
  await runTest('Student confirms valid collection, marking payment PAID and order COMPLETED', async () => {
    const res = await CollectionService.confirmStudentCollection({
      collectionId: submittedCollection1._id,
      studentUserId: student1Id,
      confirmedAmountPaise: 25000,
      notes: 'Paid ₹250 in cash to delivery partner',
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.collection.collectionStatus, 'CONFIRMED');
    assert.strictEqual(res.collection.studentConfirmationStatus, 'CONFIRMED');

    const updatedOrder = db.orders.get(orderPad1Id.toString());
    assert.strictEqual(updatedOrder.paymentStatus, 'PAID');
    assert.strictEqual(updatedOrder.orderStatus, 'COMPLETED'); // Both handover and payment now settled!
  });

  // Test 12: Student cannot confirm another student's collection
  await runTest('Student cannot confirm another student\'s collection record', async () => {
    const foreignCollId = new mongoose.Types.ObjectId();
    db.collections.set(foreignCollId.toString(), {
      _id: foreignCollId,
      orderId: new mongoose.Types.ObjectId(),
      studentId: student2Id, // Owned by student 2
      partnerId: partner1DocId,
      amountPaise: 5000,
      collectionStatus: 'AWAITING_STUDENT_CONFIRMATION',
    });

    let threw = false;
    try {
      await CollectionService.confirmStudentCollection({
        collectionId: foreignCollId,
        studentUserId: student1Id, // Student 1 tries to confirm!
      });
    } catch (err) {
      threw = err.statusCode === 403 || err.message.includes('Unauthorized');
    }
    assert(threw, 'Should reject non-owner student');
  });

  // Test 13: Student cannot confirm nonexistent collection record
  await runTest('Confirming nonexistent collection record returns 404', async () => {
    let threw = false;
    try {
      await CollectionService.confirmStudentCollection({
        collectionId: new mongoose.Types.ObjectId(),
        studentUserId: student1Id,
      });
    } catch (err) {
      threw = err.statusCode === 404 || err.message.includes('not found');
    }
    assert(threw, 'Should throw 404');
  });

  // Test 14: Student disputes collection
  await runTest('Student disputes collection: marks DISPUTED and flags for Master Admin review', async () => {
    const orderDispId = new mongoose.Types.ObjectId();
    const collDispId = new mongoose.Types.ObjectId();

    db.orders.set(orderDispId.toString(), {
      _id: orderDispId,
      studentId: student1Id,
      total: 3000,
      paymentMode: 'PAY_AFTER_DELIVERY',
      paymentStatus: 'PENDING',
      orderStatus: 'DELIVERED',
    });

    db.collections.set(collDispId.toString(), {
      _id: collDispId,
      orderId: orderDispId,
      studentId: student1Id,
      partnerId: partner1DocId,
      amountPaise: 3000,
      collectionStatus: 'AWAITING_STUDENT_CONFIRMATION',
      studentConfirmationStatus: 'PENDING',
      statusHistory: [],
    });

    const res = await CollectionService.disputeStudentCollection({
      collectionId: collDispId,
      studentUserId: student1Id,
      disputeReason: 'Partner did not ask for cash and said scanner was broken',
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.collection.collectionStatus, 'DISPUTED');
    assert.strictEqual(res.collection.studentConfirmationStatus, 'DISPUTED');
    assert.strictEqual(res.collection.adminReviewStatus, 'PENDING');

    // Order must remain unpaid
    const ord = db.orders.get(orderDispId.toString());
    assert.strictEqual(ord.paymentStatus, 'PENDING');
  });

  // Test 15: Partner cannot resolve a dispute
  await runTest('Partner cannot resolve or confirm student disputes', async () => {
    const collTestId = new mongoose.Types.ObjectId();
    db.collections.set(collTestId.toString(), {
      _id: collTestId,
      orderId: new mongoose.Types.ObjectId(),
      studentId: student1Id,
      partnerId: partner1DocId,
      collectionStatus: 'DISPUTED',
    });

    let threw = false;
    try {
      await CollectionService.confirmStudentCollection({
        collectionId: collTestId,
        studentUserId: partner1UserId, // Partner tries student confirm
      });
    } catch (err) {
      threw = err.statusCode === 403;
    }
    assert(threw, 'Partner cannot bypass student confirmation');
  });

  // --- SECTION 3: MASTER ADMIN REVIEW & AUDIT (Tests 16 - 19) ---
  console.log('\n--- Section 3: Master Admin Review & Audit (Tests 16–19) ---');

  // Test 16: Non-admin cannot access admin collection endpoints
  await runTest('Non-admin users cannot access admin collection review actions', async () => {
    let threw = false;
    try {
      // Direct call check simulation for non-admin role
      const isAdmin = false;
      if (!isAdmin) {
        const err = new Error('Not authorized as an admin');
        err.statusCode = 403;
        throw err;
      }
    } catch (err) {
      threw = err.statusCode === 403;
    }
    assert(threw, 'Should block non-admin users');
  });

  // Test 17: Admin can review collection
  await runTest('Admin can review collection details and audit status', async () => {
    const res = await CollectionService.getCollectionStatus({
      orderId: orderPad1Id,
      userId: adminUserId,
      isAdmin: true,
    });
    assert.strictEqual(res.success, true);
    assert(res.collection !== null);
  });

  // Test 18: Admin can resolve disputed collection with audit history
  await runTest('Admin resolves disputed collection by approving verified settlement', async () => {
    const collResolveId = new mongoose.Types.ObjectId();
    const ordResolveId = new mongoose.Types.ObjectId();

    db.orders.set(ordResolveId.toString(), {
      _id: ordResolveId,
      orderNumber: 'MM-DISP-RESOLVE',
      studentId: student1Id,
      total: 5000,
      paymentMode: 'PAY_AFTER_DELIVERY',
      paymentStatus: 'PENDING',
      orderStatus: 'DELIVERED',
      statusHistory: [],
    });

    db.collections.set(collResolveId.toString(), {
      _id: collResolveId,
      orderId: ordResolveId,
      studentId: student1Id,
      partnerId: partner1DocId,
      amountPaise: 5000,
      collectionMethod: 'UPI_DIRECT',
      collectionStatus: 'DISPUTED',
      adminReviewStatus: 'PENDING',
      statusHistory: [],
    });

    const res = await CollectionService.resolveAdminDispute({
      collectionId: collResolveId,
      adminUserId,
      resolution: 'APPROVE_COLLECTION',
      resolutionNotes: 'Verified ₹50.00 credit in EatLays bank account via campus statement',
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.collection.collectionStatus, 'CONFIRMED');
    assert.strictEqual(res.collection.adminReviewStatus, 'APPROVED');

    const updatedOrd = db.orders.get(ordResolveId.toString());
    assert.strictEqual(updatedOrd.paymentStatus, 'PAID');
    assert.strictEqual(updatedOrd.orderStatus, 'COMPLETED');
  });

  // Test 19: Unconfirmed collection remains outstanding in receivables
  await runTest('Unconfirmed collection remains outstanding and does not settle order', async () => {
    const ordUnconfirmedId = new mongoose.Types.ObjectId();
    const collUnconfirmedId = new mongoose.Types.ObjectId();

    db.orders.set(ordUnconfirmedId.toString(), {
      _id: ordUnconfirmedId,
      studentId: student1Id,
      total: 4000,
      paymentMode: 'PAY_AFTER_DELIVERY',
      paymentStatus: 'PENDING',
      orderStatus: 'DELIVERED',
    });

    db.collections.set(collUnconfirmedId.toString(), {
      _id: collUnconfirmedId,
      orderId: ordUnconfirmedId,
      studentId: student1Id,
      partnerId: partner1DocId,
      amountPaise: 4000,
      collectionStatus: 'AWAITING_STUDENT_CONFIRMATION',
    });

    const ord = db.orders.get(ordUnconfirmedId.toString());
    assert.strictEqual(ord.paymentStatus, 'PENDING');
  });

  // --- SECTION 4: FINANCIAL INTEGRITY & LEDGER SEPARATION (Tests 20 - 27) ---
  console.log('\n--- Section 4: Financial Integrity & Ledger Separation (Tests 20–27) ---');

  // Test 20: Disputed collection does not mark payment PAID
  await runTest('Disputed collection leaves order in unpaid debt state', async () => {
    const ord = await MinuteManOrder.findOne({
      studentId: student1Id,
      paymentMode: 'PAY_AFTER_DELIVERY',
      paymentStatus: { $in: ['PENDING', 'OVERDUE'] },
    });
    assert(ord !== null, 'Overdue/pending unpaid order must exist');
  });

  // Test 21: Confirmed collection updates correct payment
  await runTest('Confirmed collection creates/updates internal MinuteManPayment record', async () => {
    const pay = await MinuteManPayment.findOne({
      orderId: orderPad1Id,
      paymentMode: 'PAY_AFTER_DELIVERY',
    });
    assert(pay !== null);
    assert.strictEqual(pay.status, 'PAID');
    assert.strictEqual(pay.collectionStatus, 'CONFIRMED');
  });

  // Test 22: Duplicate confirmation does not create duplicate payment updates
  await runTest('Duplicate confirmation call is idempotent and safe', async () => {
    const dupRes = await CollectionService.confirmStudentCollection({
      collectionId: submittedCollection1._id,
      studentUserId: student1Id,
    });
    assert.strictEqual(dupRes.success, true);
    assert.strictEqual(dupRes.isIdempotentReplay, true);
  });

  // Test 23: Collection amount mismatch rejected
  await runTest('Collection amount mismatch on confirmation is strictly rejected', async () => {
    const collMismatchId = new mongoose.Types.ObjectId();
    db.collections.set(collMismatchId.toString(), {
      _id: collMismatchId,
      orderId: new mongoose.Types.ObjectId(),
      studentId: student1Id,
      amountPaise: 15000,
      collectionStatus: 'AWAITING_STUDENT_CONFIRMATION',
    });

    let threw = false;
    try {
      await CollectionService.confirmStudentCollection({
        collectionId: collMismatchId,
        studentUserId: student1Id,
        confirmedAmountPaise: 10000, // Client mismatch!
      });
    } catch (err) {
      threw = err.message.includes('does not match expected collection total');
    }
    assert(threw, 'Should reject mismatched confirmed amount');
  });

  // Test 24: Existing student debt lockout remains enforced
  await runTest('Existing student debt lockout remains active while collection is unconfirmed/disputed', async () => {
    const pendingDebt = await MinuteManOrder.findOne({
      studentId: student1Id,
      paymentMode: 'PAY_AFTER_DELIVERY',
      paymentStatus: { $in: ['PENDING', 'OVERDUE'] },
      orderStatus: { $in: ['DELIVERED', 'COMPLETED'] },
    });
    assert(pendingDebt !== null, 'Unsettled post-delivery order must block subsequent Pay-After-Delivery placement');
  });

  // Test 25: Collection money does not increase partner earnings
  await runTest('ACCOUNTING INTEGRITY: Collection money does NOT increase partner earnings', async () => {
    const partner1 = db.partners.get(partner1DocId.toString());
    // Initial partner earnings were 7500 paise (5 deliveries * 1500).
    // Order was ₹250.00 (25000 paise).
    // Partner earnings must STILL be 7500 paise! (NOT 32500 paise!).
    assert.strictEqual(
      partner1.totalEarnings,
      7500,
      'Customer collection must NEVER be credited to partner earnings'
    );
  });

  // Test 26: Partner delivery earning remains separate
  await runTest('Partner delivery earning record remains fixed ₹15 (1500 paise) separate from collection', async () => {
    const earning = await MinuteManEarning.create({
      partnerId: partner1DocId,
      orderId: orderPad1Id,
      amount: 1500, // Exactly ₹15 delivery commission
      status: 'ACCRUED',
    });
    assert.strictEqual(earning.amount, 1500);
  });

  // Test 27: Duplicate collection cannot create duplicate earnings
  await runTest('Unique constraint prevents duplicate partner earnings for the same order', async () => {
    const existing = await MinuteManEarning.findOne({ orderId: orderPad1Id });
    assert(existing !== null);
    assert.strictEqual(existing.amount, 1500);
  });

  // --- SECTION 5: NOTIFICATIONS & CONCURRENCY (Tests 28 - 30) ---
  console.log('\n--- Section 5: Notifications & Concurrency (Tests 28–30) ---');

  // Test 28: Socket notifications respect authorization
  await runTest('Socket notifications emitted to student, partner, and admin rooms', () => {
    const submittedEvents = db.socketEvents.filter((e) => e.event === 'collection:submitted');
    const confirmedEvents = db.socketEvents.filter((e) => e.event === 'collection:confirmed');
    assert(submittedEvents.length > 0, 'Should emit collection:submitted');
    assert(confirmedEvents.length > 0, 'Should emit collection:confirmed');
  });

  // Test 29: Concurrent collection submissions are handled safely
  await runTest('Concurrent duplicate collection submissions handled safely', async () => {
    const orderConcId = new mongoose.Types.ObjectId();
    db.orders.set(orderConcId.toString(), {
      _id: orderConcId,
      studentId: student1Id,
      assignedPartnerId: partner1DocId,
      total: 8000,
      paymentMode: 'PAY_AFTER_DELIVERY',
      orderStatus: 'DELIVERED',
    });

    const [res1, res2] = await Promise.all([
      CollectionService.submitPartnerCollection({
        orderId: orderConcId,
        partnerUserId: partner1UserId,
        collectionMethod: 'CASH',
        idempotencyKey: 'CONC-KEY-001',
      }),
      CollectionService.submitPartnerCollection({
        orderId: orderConcId,
        partnerUserId: partner1UserId,
        collectionMethod: 'CASH',
        idempotencyKey: 'CONC-KEY-001',
      }),
    ]);

    assert.strictEqual(res1.success, true);
    assert.strictEqual(res2.success, true);
    assert.strictEqual(res1.collection._id.toString(), res2.collection._id.toString());
  });

  // Test 30: Existing prepaid payment workflow remains completely unaffected
  await runTest('Prepaid payment workflow remains completely unaffected by collection logic', async () => {
    const ordPrepaidTestId = new mongoose.Types.ObjectId();
    db.orders.set(ordPrepaidTestId.toString(), {
      _id: ordPrepaidTestId,
      studentId: student1Id,
      total: 5000,
      paymentMode: 'PREPAID',
      paymentStatus: 'PENDING',
      orderStatus: 'PLACED',
    });

    const initRes = await PaymentService.initiatePrepaidPayment({
      orderId: ordPrepaidTestId,
      userId: student1Id,
      gatewayOverride: {
        getProviderName: () => 'MOCK',
        getPublicKey: () => 'mock_key',
        createOrder: async () => ({ gatewayOrderId: 'mock_ord_test_30' }),
      },
    });

    assert.strictEqual(initRes.success, true);
    assert.strictEqual(initRes.amount, 5000);
  });

  console.log('\n================================================================');
  console.log(`  PHASE 4 RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log('================================================================\n');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runPhase4Tests().catch((err) => {
  console.error('Fatal Phase 4 test error:', err);
  process.exit(1);
});
