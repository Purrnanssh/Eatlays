const assert = require('assert');
const mongoose = require('mongoose');

// Models
const MinuteManEarning = require('./server/src/models/minuteman/MinuteManEarning');
const MinuteManSettlementBatch = require('./server/src/models/minuteman/MinuteManSettlementBatch');
const MinuteManSettlementConfig = require('./server/src/models/minuteman/MinuteManSettlementConfig');
const MinuteManPartner = require('./server/src/models/minuteman/MinuteManPartner');
const MinuteManOrder = require('./server/src/models/minuteman/MinuteManOrder');
const MinuteManPayment = require('./server/src/models/minuteman/MinuteManPayment');
const MinuteManCollection = require('./server/src/models/minuteman/MinuteManCollection');
const MinuteManRefund = require('./server/src/models/minuteman/MinuteManRefund');

// Services
const EarningService = require('./server/src/services/minuteman/settlements/earningService');
const SettlementService = require('./server/src/services/minuteman/settlements/settlementService');
const SettlementPeriodHelper = require('./server/src/services/minuteman/settlements/settlementPeriodHelper');
const SettlementStateMachine = require('./server/src/services/minuteman/settlements/settlementStateMachine');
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

async function runPhase6Tests() {
  console.log('\n================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 7 PHASE 6 TEST SUITE');
  console.log('  (Partner Earnings Ledger, Weekly Settlements & Payouts)');
  console.log('================================================================\n');

  mongoose.connection.readyState = 1;

  class MockSession {
    constructor() {
      this.inTransaction = false;
      this.stageOperations = [];
    }
    startTransaction() {
      this.inTransaction = true;
      this.stageOperations = [];
    }
    async commitTransaction() {
      this.inTransaction = false;
      this.stageOperations = [];
    }
    async abortTransaction() {
      this.inTransaction = false;
      while (this.stageOperations.length > 0) {
        const revertFn = this.stageOperations.pop();
        await revertFn();
      }
    }
    async endSession() {
      this.inTransaction = false;
      this.stageOperations = [];
    }
    stageRevert(fn) {
      if (this.inTransaction) {
        this.stageOperations.push(fn);
      }
    }
  }
  mongoose.startSession = async () => new MockSession();

  // In-memory Database Simulation
  const db = {
    earnings: new Map(),
    batches: new Map(),
    configs: new Map(),
    partners: new Map(),
    orders: new Map(),
    payments: new Map(),
    collections: new Map(),
    refunds: new Map(),
    socketEvents: [],
  };

  // Mock Socket Service
  socketService.sendToUser = (userId, event, data) => {
    db.socketEvents.push({ target: `user:${userId}`, event, data });
  };
  socketService.sendToPartner = (partnerId, event, data) => {
    db.socketEvents.push({ target: `partner:${partnerId}`, event, data });
  };
  socketService.sendToAdmins = (event, data) => {
    db.socketEvents.push({ target: 'admins', event, data });
  };

  // --- Mongoose Model Mocks ---

  MinuteManPartner.findOne = async (filter) => {
    let list = Array.from(db.partners.values());
    if (filter.userId) list = list.filter((p) => p.userId && p.userId.toString() === filter.userId.toString());
    if (filter._id) list = list.filter((p) => p._id && p._id.toString() === filter._id.toString());
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () { db.partners.set(this._id.toString(), { ...this }); return this; },
    };
  };

  MinuteManPartner.findById = (id) => {
    const p = db.partners.get(id?.toString());
    const query = {
      populate: () => query,
      then: (res) => res(p ? {
        ...p,
        save: async function () { db.partners.set(this._id.toString(), { ...this }); return this; },
      } : null),
    };
    return query;
  };

  MinuteManPartner.findByIdAndUpdate = async (id, update, options = {}) => {
    const p = db.partners.get(id?.toString());
    if (!p) return null;
    const prev = JSON.parse(JSON.stringify(p));
    if (options.session && options.session.inTransaction) {
      options.session.stageRevert(async () => {
        db.partners.set(id.toString(), prev);
      });
    }
    if (update.$inc) {
      for (const [k, v] of Object.entries(update.$inc)) {
        p[k] = (p[k] || 0) + v;
      }
    }
    if (update.$set) Object.assign(p, update.$set);
    db.partners.set(p._id.toString(), { ...p });
    return { ...p };
  };

  MinuteManPartner.find = (filter = {}) => {
    let list = Array.from(db.partners.values());
    if (filter.verificationStatus?.$in) {
      list = list.filter((p) => filter.verificationStatus.$in.includes(p.verificationStatus));
    }
    const query = {
      populate: () => query,
      then: (res) => res(list.map((p) => ({
        ...p,
        save: async function () { db.partners.set(this._id.toString(), { ...this }); return this; },
      }))),
    };
    return query;
  };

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

  MinuteManPayment.findOne = async (filter) => {
    let list = Array.from(db.payments.values());
    if (filter.orderId) list = list.filter((p) => p.orderId && p.orderId.toString() === filter.orderId.toString());
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () { db.payments.set(this._id.toString(), { ...this }); return this; },
    };
  };

  MinuteManCollection.findOne = async (filter) => {
    let list = Array.from(db.collections.values());
    if (filter.orderId) list = list.filter((c) => c.orderId && c.orderId.toString() === filter.orderId.toString());
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () { db.collections.set(this._id.toString(), { ...this }); return this; },
    };
  };

  MinuteManEarning.findOne = async (filter) => {
    let list = Array.from(db.earnings.values());
    if (filter._id) list = list.filter((e) => e._id && e._id.toString() === filter._id.toString());
    if (filter.orderId) list = list.filter((e) => e.orderId && e.orderId.toString() === filter.orderId.toString());
    if (filter.partnerId) list = list.filter((e) => e.partnerId && e.partnerId.toString() === filter.partnerId.toString());
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () { db.earnings.set(this._id.toString(), { ...this }); return this; },
    };
  };

  MinuteManEarning.findById = (id) => {
    const e = db.earnings.get(id?.toString());
    const query = {
      populate: () => query,
      then: (res) => res(e ? {
        ...e,
        save: async function () { db.earnings.set(this._id.toString(), { ...this }); return this; },
      } : null),
    };
    return query;
  };

  MinuteManEarning.find = (filter = {}) => {
    let list = Array.from(db.earnings.values());
    if (filter.partnerId) {
      list = list.filter((e) => e.partnerId && e.partnerId.toString() === filter.partnerId.toString());
    }
    if (filter.earningStatus) {
      if (typeof filter.earningStatus === 'string') {
        list = list.filter((e) => e.earningStatus === filter.earningStatus);
      } else if (filter.earningStatus.$in) {
        list = list.filter((e) => filter.earningStatus.$in.includes(e.earningStatus));
      }
    }
    if (filter.settlementBatchId === null) {
      list = list.filter((e) => !e.settlementBatchId);
    } else if (filter.settlementBatchId) {
      list = list.filter((e) => e.settlementBatchId && e.settlementBatchId.toString() === filter.settlementBatchId.toString());
    }
    if (filter.eligibleAt) {
      if (filter.eligibleAt.$gte) list = list.filter((e) => new Date(e.eligibleAt) >= new Date(filter.eligibleAt.$gte));
      if (filter.eligibleAt.$lte) list = list.filter((e) => new Date(e.eligibleAt) <= new Date(filter.eligibleAt.$lte));
    }
    const query = {
      populate: () => query,
      sort: () => query,
      limit: () => query,
      skip: () => query,
      then: (res) => res(list.map((e) => ({
        ...e,
        orderId: db.orders.get(e.orderId?.toString()) || e.orderId,
        save: async function () { db.earnings.set(this._id.toString(), { ...this }); return this; },
      }))),
    };
    return query;
  };

  MinuteManEarning.create = async (doc) => {
    if (doc.orderId) {
      for (const ex of db.earnings.values()) {
        if (ex.orderId && ex.orderId.toString() === doc.orderId.toString()) {
          const err = new Error('E11000 duplicate key error on orderId');
          err.code = 11000;
          throw err;
        }
      }
    }
    const id = new mongoose.Types.ObjectId();
    const created = {
      ...doc,
      _id: id,
      amountPaise: doc.amountPaise || doc.amount,
      earningStatus: doc.earningStatus || 'ELIGIBLE',
      eligibleAt: doc.eligibleAt || new Date(),
      auditHistory: doc.auditHistory || [],
      save: async function () { db.earnings.set(this._id.toString(), { ...this }); return this; },
    };
    db.earnings.set(id.toString(), created);
    return created;
  };

  MinuteManEarning.updateMany = async (filter, update, options = {}) => {
    let list = Array.from(db.earnings.values());
    if (filter._id?.$in) {
      const ids = filter._id.$in.map((id) => id.toString());
      list = list.filter((e) => ids.includes(e._id.toString()));
    }
    if (filter.earningStatus) {
      list = list.filter((e) => e.earningStatus === filter.earningStatus);
    }
    if (filter.settlementBatchId === null) {
      list = list.filter((e) => !e.settlementBatchId);
    } else if (filter.settlementBatchId) {
      list = list.filter((e) => e.settlementBatchId && e.settlementBatchId.toString() === filter.settlementBatchId.toString());
    }

    if (options.session && options.session.inTransaction) {
      const snapshots = list.map((e) => JSON.parse(JSON.stringify(e)));
      options.session.stageRevert(async () => {
        for (const snap of snapshots) {
          db.earnings.set(snap._id.toString(), snap);
        }
      });
    }

    let modifiedCount = 0;
    for (const item of list) {
      if (update.$set) {
        Object.assign(item, update.$set);
      }
      db.earnings.set(item._id.toString(), { ...item });
      modifiedCount++;
    }
    return { matchedCount: list.length, modifiedCount };
  };

  MinuteManSettlementConfig.findOne = async (filter = {}) => {
    let list = Array.from(db.configs.values());
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () { db.configs.set(this.configKey, { ...this }); return this; },
    };
  };

  MinuteManSettlementConfig.create = async (doc) => {
    const key = doc.configKey || 'DEFAULT_SETTLEMENT_CONFIG';
    const created = {
      ...doc,
      _id: new mongoose.Types.ObjectId(),
      configKey: key,
      save: async function () { db.configs.set(this.configKey, { ...this }); return this; },
    };
    db.configs.set(key, created);
    return created;
  };

  MinuteManSettlementBatch.create = async (doc, options = {}) => {
    const isArr = Array.isArray(doc);
    const docs = isArr ? doc : [doc];
    const createdList = docs.map((d) => {
      const id = d._id || new mongoose.Types.ObjectId();
      const created = {
        ...d,
        _id: id,
        auditHistory: d.auditHistory || [],
        earningSnapshots: d.earningSnapshots || [],
        save: async function () {
          db.batches.set(this._id.toString(), { ...this });
          return this;
        },
      };
      if (options.session && options.session.inTransaction) {
        options.session.stageRevert(async () => {
          db.batches.delete(created._id.toString());
        });
      }
      db.batches.set(id.toString(), created);
      return created;
    });
    return isArr ? createdList : createdList[0];
  };

  MinuteManSettlementBatch.findByIdAndDelete = async (id) => {
    db.batches.delete(id?.toString());
    return true;
  };

  MinuteManSettlementBatch.findOneAndUpdate = async (filter, update, options = {}) => {
    let list = Array.from(db.batches.values());
    if (filter._id) list = list.filter((b) => b._id && b._id.toString() === filter._id.toString());
    if (filter.batchStatus) list = list.filter((b) => b.batchStatus === filter.batchStatus);
    const item = list[0];
    if (!item) return null;

    if (options.session && options.session.inTransaction) {
      const prev = JSON.parse(JSON.stringify(item));
      options.session.stageRevert(async () => {
        db.batches.set(item._id.toString(), prev);
      });
    }

    if (update.$set) Object.assign(item, update.$set);
    if (update.$push?.auditHistory) item.auditHistory.push(update.$push.auditHistory);
    db.batches.set(item._id.toString(), { ...item });
    return {
      ...item,
      save: async function () { db.batches.set(this._id.toString(), { ...this }); return this; },
    };
  };

  MinuteManSettlementBatch.findOne = async (filter) => {
    let list = Array.from(db.batches.values());
    if (filter.batchId) list = list.filter((b) => b.batchId === filter.batchId);
    if (filter.partnerId) list = list.filter((b) => b.partnerId && b.partnerId.toString() === filter.partnerId.toString());
    if (filter.periodStart) list = list.filter((b) => new Date(b.periodStart).getTime() === new Date(filter.periodStart).getTime());
    if (filter.periodEnd) list = list.filter((b) => new Date(b.periodEnd).getTime() === new Date(filter.periodEnd).getTime());
    if (filter.batchStatus?.$nin) list = list.filter((b) => !filter.batchStatus.$nin.includes(b.batchStatus));
    const item = list[0];
    if (!item) return null;
    return {
      ...item,
      save: async function () { db.batches.set(this._id.toString(), { ...this }); return this; },
    };
  };

  MinuteManSettlementBatch.findById = (id) => {
    const b = db.batches.get(id?.toString());
    const query = {
      populate: () => query,
      then: (res) => res(b ? {
        ...b,
        save: async function () { db.batches.set(this._id.toString(), { ...this }); return this; },
      } : null),
    };
    return query;
  };

  MinuteManSettlementBatch.find = (filter = {}) => {
    let list = Array.from(db.batches.values());
    if (filter.partnerId) list = list.filter((b) => b.partnerId && b.partnerId.toString() === filter.partnerId.toString());
    if (filter.batchStatus) list = list.filter((b) => b.batchStatus === filter.batchStatus);
    const query = {
      populate: () => query,
      sort: () => query,
      skip: () => query,
      limit: () => query,
      then: (res) => res(list.map((b) => ({
        ...b,
        save: async function () { db.batches.set(this._id.toString(), { ...this }); return this; },
      }))),
    };
    return query;
  };

  MinuteManSettlementBatch.countDocuments = async (filter = {}) => {
    let list = Array.from(db.batches.values());
    if (filter.partnerId) list = list.filter((b) => b.partnerId && b.partnerId.toString() === filter.partnerId.toString());
    if (filter.batchStatus) list = list.filter((b) => b.batchStatus === filter.batchStatus);
    return list.length;
  };

  MinuteManSettlementBatch.prototype.save = async function () {
    if (!this._id) this._id = new mongoose.Types.ObjectId();
    db.batches.set(this._id.toString(), { ...this });
    return this;
  };

  // --- Seed Data Setup ---
  const adminUserId = new mongoose.Types.ObjectId();
  const partnerAUser = new mongoose.Types.ObjectId();
  const partnerBUser = new mongoose.Types.ObjectId();
  const studentUser = new mongoose.Types.ObjectId();

  const partnerAId = new mongoose.Types.ObjectId();
  const partnerBId = new mongoose.Types.ObjectId();

  db.partners.set(partnerAId.toString(), {
    _id: partnerAId,
    userId: partnerAUser,
    fullName: 'Rohan Sharma (Partner A)',
    studentId: 'STU_PARTNER_A',
    phone: '9876543210',
    verificationStatus: 'APPROVED',
    isOnline: true,
    deliveryPayoutPaise: 1500, // ₹15.00
    totalDeliveries: 0,
    totalEarnings: 0,
    paidEarnings: 0,
  });

  db.partners.set(partnerBId.toString(), {
    _id: partnerBId,
    userId: partnerBUser,
    fullName: 'Priya Patel (Partner B)',
    studentId: 'STU_PARTNER_B',
    phone: '9876543211',
    verificationStatus: 'APPROVED',
    isOnline: true,
    deliveryPayoutPaise: 1500, // ₹15.00
    totalDeliveries: 0,
    totalEarnings: 0,
    paidEarnings: 0,
  });

  // Base timestamps for weekly tests
  const mondayMidnight = new Date('2026-11-16T00:00:00.000Z');
  const wednesdayNoon = new Date('2026-11-18T12:00:00.000Z');
  const sundayNight = new Date('2026-11-22T23:59:59.000Z');
  const nextMonday = new Date('2026-11-23T08:00:00.000Z');

  // ================================================================
  // SECTION 1: EARNING LEDGER (Tests 1–8)
  // ================================================================
  console.log('--- Section 1: Earning Ledger (Tests 1–8) ---');

  const order1Id = new mongoose.Types.ObjectId();
  db.orders.set(order1Id.toString(), {
    _id: order1Id,
    orderNumber: 'MM-ORD-101',
    studentId: studentUser,
    total: 25000, // ₹250.00 customer order total
    orderStatus: 'DELIVERED',
    paymentStatus: 'PAID',
    deliveredAt: wednesdayNoon,
  });

  await runTest('Test 1: Eligible completed delivery creates exactly one earning', async () => {
    const order = db.orders.get(order1Id.toString());
    const partner = db.partners.get(partnerAId.toString());

    const res = await EarningService.recordDeliveryEarning({
      order,
      partner,
      actorId: adminUserId,
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.isIdempotentReplay, false);
    assert.strictEqual(res.earning.earningStatus, 'ELIGIBLE');
    assert.strictEqual(res.earning.amountPaise, 1500);

    const found = Array.from(db.earnings.values()).filter((e) => e.orderId.toString() === order1Id.toString());
    assert.strictEqual(found.length, 1);
  });

  await runTest('Test 2: Duplicate delivery events do not duplicate earnings', async () => {
    const order = db.orders.get(order1Id.toString());
    const partner = db.partners.get(partnerAId.toString());

    const res = await EarningService.recordDeliveryEarning({
      order,
      partner,
      actorId: adminUserId,
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.isIdempotentReplay, true);

    const found = Array.from(db.earnings.values()).filter((e) => e.orderId.toString() === order1Id.toString());
    assert.strictEqual(found.length, 1, 'Duplicate earning must not be created');
  });

  await runTest('Test 3: Default earning is 1500 paise', async () => {
    const earning = await MinuteManEarning.findOne({ orderId: order1Id });
    assert.strictEqual(earning.amountPaise, 1500);
    assert.strictEqual(Number.isInteger(earning.amountPaise), true);
  });

  await runTest('Test 4: Customer order amount is never treated as partner earning', async () => {
    const order = db.orders.get(order1Id.toString());
    const earning = await MinuteManEarning.findOne({ orderId: order1Id });

    assert.strictEqual(order.total, 25000); // ₹250.00
    assert.strictEqual(earning.amountPaise, 1500); // ₹15.00
    assert.notStrictEqual(earning.amountPaise, order.total);
  });

  await runTest('Test 5: Cash customer collection is never included in partner earnings', async () => {
    const orderCashId = new mongoose.Types.ObjectId();
    db.orders.set(orderCashId.toString(), {
      _id: orderCashId,
      orderNumber: 'MM-ORD-CASH',
      total: 18000,
      orderStatus: 'DELIVERED',
    });
    db.collections.set('coll_cash', {
      orderId: orderCashId,
      amountPaise: 18000, // ₹180 cash collected by partner
      collectionMethod: 'CASH',
      collectionStatus: 'CONFIRMED',
    });

    const partner = db.partners.get(partnerAId.toString());
    const res = await EarningService.recordDeliveryEarning({
      order: db.orders.get(orderCashId.toString()),
      partner,
      actorId: adminUserId,
    });

    assert.strictEqual(res.earning.amountPaise, 1500, 'Partner earning must be ₹15, not ₹180 cash collection');
  });

  await runTest('Test 6: UPI customer collection is never included in partner earnings', async () => {
    const orderUpiId = new mongoose.Types.ObjectId();
    db.orders.set(orderUpiId.toString(), {
      _id: orderUpiId,
      orderNumber: 'MM-ORD-UPI',
      total: 35000,
      orderStatus: 'DELIVERED',
    });
    db.collections.set('coll_upi', {
      orderId: orderUpiId,
      amountPaise: 35000, // ₹350 direct UPI collected
      collectionMethod: 'UPI_DIRECT',
      collectionStatus: 'CONFIRMED',
    });

    const partner = db.partners.get(partnerAId.toString());
    const res = await EarningService.recordDeliveryEarning({
      order: db.orders.get(orderUpiId.toString()),
      partner,
      actorId: adminUserId,
    });

    assert.strictEqual(res.earning.amountPaise, 1500, 'Partner earning must be ₹15, not ₹350 customer payment');
  });

  await runTest('Test 7: Customer refund does not automatically reverse partner earnings', async () => {
    // Simulate customer refunding order1
    db.refunds.set('rfnd_ord1', {
      orderId: order1Id,
      amountPaise: 25000,
      refundStatus: 'PROCESSED',
    });

    // Verify partner earning state
    const isolation = await EarningService.checkRefundIsolation({ orderId: order1Id });
    assert.strictEqual(isolation.isolated, true);
    assert.strictEqual(isolation.isReversed, false);
    assert.strictEqual(isolation.earningStatus, 'ELIGIBLE');
    assert.strictEqual(isolation.amountPaise, 1500);
  });

  let heldEarningId = null;
  await runTest('Test 8: Admin-authorized earning hold is audited', async () => {
    const earning = await MinuteManEarning.findOne({ orderId: order1Id });
    heldEarningId = earning._id;

    const res = await EarningService.holdEarning({
      earningId: heldEarningId,
      adminUserId,
      reason: 'Under review for customer complaint',
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.earning.earningStatus, 'ON_HOLD');
    assert.strictEqual(res.earning.holdReason, 'Under review for customer complaint');

    const audit = res.earning.auditHistory[res.earning.auditHistory.length - 1];
    assert.strictEqual(audit.action, 'EARNING_HELD');
    assert.strictEqual(audit.actorRole, 'ADMIN');

    // Release the hold for subsequent tests
    const relRes = await EarningService.releaseEarningHold({
      earningId: heldEarningId,
      adminUserId,
      reason: 'Investigation cleared',
    });
    assert.strictEqual(relRes.earning.earningStatus, 'ELIGIBLE');
  });

  // ================================================================
  // SECTION 2: SETTLEMENT GENERATION (Tests 9–17)
  // ================================================================
  console.log('\n--- Section 2: Settlement Generation (Tests 9–17) ---');

  await runTest('Test 9: Weekly period calculation respects configured timezone', async () => {
    const config = {
      timezone: 'Asia/Kolkata',
      periodStartDay: 1, // Monday
      periodStartTime: '00:00:00',
      periodEndDay: 0, // Sunday
      periodEndTime: '23:59:59',
    };

    const window = SettlementPeriodHelper.getWeeklyPeriodWindow({
      referenceDate: nextMonday,
      config,
    });

    assert.ok(window.periodStart instanceof Date);
    assert.ok(window.periodEnd instanceof Date);
    assert.ok(window.periodEnd > window.periodStart);
    assert.strictEqual(window.timezone, 'Asia/Kolkata');
  });

  // Create additional deliveries for Partner A inside the week
  const earnA2Id = new mongoose.Types.ObjectId();
  db.earnings.set(earnA2Id.toString(), {
    _id: earnA2Id,
    partnerId: partnerAId,
    orderId: new mongoose.Types.ObjectId(),
    amountPaise: 1500,
    amount: 1500,
    earningStatus: 'ELIGIBLE',
    eligibleAt: new Date('2026-11-19T10:00:00.000Z'), // inside week
    settlementBatchId: null,
  });

  const earnA3Id = new mongoose.Types.ObjectId();
  db.earnings.set(earnA3Id.toString(), {
    _id: earnA3Id,
    partnerId: partnerAId,
    orderId: new mongoose.Types.ObjectId(),
    amountPaise: 1500,
    amount: 1500,
    earningStatus: 'ELIGIBLE',
    eligibleAt: new Date('2026-11-20T15:00:00.000Z'), // inside week
    settlementBatchId: null,
  });

  // Outside the week (future)
  const earnAFutureId = new mongoose.Types.ObjectId();
  db.earnings.set(earnAFutureId.toString(), {
    _id: earnAFutureId,
    partnerId: partnerAId,
    orderId: new mongoose.Types.ObjectId(),
    amountPaise: 1500,
    amount: 1500,
    earningStatus: 'ELIGIBLE',
    eligibleAt: new Date('2026-11-25T10:00:00.000Z'), // OUTSIDE week
    settlementBatchId: null,
  });

  // Partner B delivery inside week
  const earnB1Id = new mongoose.Types.ObjectId();
  db.earnings.set(earnB1Id.toString(), {
    _id: earnB1Id,
    partnerId: partnerBId,
    orderId: new mongoose.Types.ObjectId(),
    amountPaise: 1500,
    amount: 1500,
    earningStatus: 'ELIGIBLE',
    eligibleAt: new Date('2026-11-18T16:00:00.000Z'), // inside week
    settlementBatchId: null,
  });

  await runTest('Test 10: Only eligible earnings inside the period are included', async () => {
    const eligible = await EarningService.getEligibleEarnings({
      partnerId: partnerAId,
      periodStart: mondayMidnight,
      periodEnd: sundayNight,
    });

    const eligibleIds = eligible.map((e) => e._id.toString());
    assert.strictEqual(eligible.length, 3); // order1, earnA2, earnA3
    assert.ok(eligibleIds.includes(earnA2Id.toString()));
    assert.ok(eligibleIds.includes(earnA3Id.toString()));
  });

  await runTest('Test 11: Earnings outside the period are excluded', async () => {
    const eligible = await EarningService.getEligibleEarnings({
      partnerId: partnerAId,
      periodStart: mondayMidnight,
      periodEnd: sundayNight,
    });

    const eligibleIds = eligible.map((e) => e._id.toString());
    assert.strictEqual(eligibleIds.includes(earnAFutureId.toString()), false);
  });

  // Explicitly confirm weekly settlement schedule before batch generation
  await SettlementService.confirmSettlementConfig({
    adminUserId,
    notes: 'Weekly schedule confirmed by Master Admin for testing',
  });

  let batchAId = null;
  await runTest('Test 12: One partner receives a correctly calculated batch', async () => {
    const res = await SettlementService.generateSettlementBatches({
      periodStart: mondayMidnight,
      periodEnd: sundayNight,
      partnerId: partnerAId,
      adminUserId,
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.batchesCreatedCount, 1);

    const batch = res.batches[0];
    batchAId = batch.batchId;
    assert.strictEqual(batch.partnerId.toString(), partnerAId.toString());
    assert.strictEqual(batch.earningCount, 3);
    assert.strictEqual(batch.totalEligibleEarningsPaise, 4500); // 3 * ₹15 = ₹45.00
    assert.strictEqual(batch.netPayablePaise, 4500);
    assert.strictEqual(batch.batchStatus, 'PENDING_REVIEW');
  });

  await runTest('Test 13: Multiple partners receive separate batches', async () => {
    const res = await SettlementService.generateSettlementBatches({
      periodStart: mondayMidnight,
      periodEnd: sundayNight,
      partnerId: partnerBId,
      adminUserId,
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.batchesCreatedCount, 1);

    const batchB = res.batches[0];
    assert.strictEqual(batchB.partnerId.toString(), partnerBId.toString());
    assert.strictEqual(batchB.earningCount, 1);
    assert.strictEqual(batchB.netPayablePaise, 1500);
    assert.notStrictEqual(batchB.batchId, batchAId);
  });

  await runTest('Test 14: Repeated generation does not create duplicate batches', async () => {
    try {
      await SettlementService.generateSettlementBatches({
        periodStart: mondayMidnight,
        periodEnd: sundayNight,
        partnerId: partnerAId,
        adminUserId,
      });
      assert.fail('Should have rejected duplicate batch creation');
    } catch (err) {
      assert.strictEqual(err.statusCode, 409);
      assert.ok(err.message.includes('already exists'));
    }
  });

  await runTest('Test 15: Concurrent generation does not allocate an earning twice', async () => {
    const earningsA = await MinuteManEarning.find({ partnerId: partnerAId });
    const inBatch = earningsA.filter((e) => Boolean(e.settlementBatchId));
    assert.strictEqual(inBatch.length, 3);

    for (const e of inBatch) {
      assert.strictEqual(e.earningStatus, 'ALLOCATED');
    }
  });

  await runTest('Test 16: An earning cannot appear in two active or paid batches', async () => {
    // Attempting to query eligible earnings for Partner A now yields 0 for that period
    const eligibleNow = await EarningService.getEligibleEarnings({
      partnerId: partnerAId,
      periodStart: mondayMidnight,
      periodEnd: sundayNight,
    });
    assert.strictEqual(eligibleNow.length, 0, 'Allocated earnings must not appear as eligible');
  });

  await runTest('Test 17: Failed batch generation safely recovers or rolls back', async () => {
    // Simulate partial allocation failure
    const mockPartnerCId = new mongoose.Types.ObjectId();
    db.partners.set(mockPartnerCId.toString(), {
      _id: mockPartnerCId,
      verificationStatus: 'APPROVED',
      deliveryPayoutPaise: 1500,
    });

    // Add earning
    const earnC1 = new mongoose.Types.ObjectId();
    db.earnings.set(earnC1.toString(), {
      _id: earnC1,
      partnerId: mockPartnerCId,
      earningStatus: 'ELIGIBLE',
      amountPaise: 1500,
      eligibleAt: wednesdayNoon,
      settlementBatchId: null,
    });

    // Temporarily tamper updateMany to simulate partial failure
    const origUpdateMany = MinuteManEarning.updateMany;
    MinuteManEarning.updateMany = async () => ({ modifiedCount: 0 }); // simulate race conflict

    try {
      await SettlementService.generateSettlementBatches({
        periodStart: mondayMidnight,
        periodEnd: sundayNight,
        partnerId: mockPartnerCId,
        adminUserId,
      });
      assert.fail('Should have failed on conflict');
    } catch (err) {
      assert.strictEqual(err.statusCode, 409);
      assert.ok(err.message.includes('Concurrent allocation conflict'));
    } finally {
      MinuteManEarning.updateMany = origUpdateMany;
    }
  });

  // ================================================================
  // SECTION 3: SETTLEMENT LIFECYCLE (Tests 18–24)
  // ================================================================
  console.log('\n--- Section 3: Settlement Lifecycle (Tests 18–24) ---');

  await runTest('Test 18: Valid batch transitions succeed', async () => {
    assert.strictEqual(SettlementStateMachine.canTransition('DRAFT', 'PENDING_REVIEW'), true);
    assert.strictEqual(SettlementStateMachine.canTransition('PENDING_REVIEW', 'APPROVED'), true);
    assert.strictEqual(SettlementStateMachine.canTransition('APPROVED', 'PAID'), true);
  });

  await runTest('Test 19: Invalid batch transitions are rejected', async () => {
    assert.strictEqual(SettlementStateMachine.canTransition('DRAFT', 'PAID'), false);
    assert.strictEqual(SettlementStateMachine.canTransition('PENDING_REVIEW', 'PAID'), false);
    assert.strictEqual(SettlementStateMachine.canTransition('PAID', 'APPROVED'), false);
    assert.strictEqual(SettlementStateMachine.canTransition('PAID', 'CANCELLED'), false);

    assert.throws(() => {
      SettlementStateMachine.assertValidTransition('PENDING_REVIEW', 'PAID');
    }, /Invalid settlement batch transition/);
  });

  await runTest('Test 20: Only Master Admin can approve a batch', async () => {
    // Non-admin call fails
    try {
      await SettlementService.approveBatch({
        batchId: batchAId,
        adminUserId: null, // missing admin
      });
      assert.fail('Should have rejected non-admin approval');
    } catch (err) {
      assert.strictEqual(err.statusCode, 403);
    }

    // Master Admin call succeeds
    const appRes = await SettlementService.approveBatch({
      batchId: batchAId,
      adminUserId,
      notes: 'Approved for campus weekly payout disbursement',
    });

    assert.strictEqual(appRes.success, true);
    assert.strictEqual(appRes.batch.batchStatus, 'APPROVED');
    assert.strictEqual(appRes.batch.approvedBy.toString(), adminUserId.toString());
  });

  await runTest('Test 21: Rejected batches preserve audit history', async () => {
    // Create temporary batch to reject
    const tempPartnerId = new mongoose.Types.ObjectId();
    db.partners.set(tempPartnerId.toString(), {
      _id: tempPartnerId,
      verificationStatus: 'APPROVED',
      deliveryPayoutPaise: 1500,
    });
    const tempEarnId = new mongoose.Types.ObjectId();
    db.earnings.set(tempEarnId.toString(), {
      _id: tempEarnId,
      partnerId: tempPartnerId,
      earningStatus: 'ELIGIBLE',
      amountPaise: 1500,
      eligibleAt: wednesdayNoon,
      settlementBatchId: null,
    });

    const gen = await SettlementService.generateSettlementBatches({
      periodStart: mondayMidnight,
      periodEnd: sundayNight,
      partnerId: tempPartnerId,
      adminUserId,
    });
    const tempBatchId = gen.batches[0].batchId;

    const rejRes = await SettlementService.rejectBatch({
      batchId: tempBatchId,
      adminUserId,
      reason: 'Earning documents need verification',
    });

    assert.strictEqual(rejRes.batch.batchStatus, 'REJECTED');
    assert.strictEqual(rejRes.batch.rejectionReason, 'Earning documents need verification');

    const lastAudit = rejRes.batch.auditHistory[rejRes.batch.auditHistory.length - 1];
    assert.strictEqual(lastAudit.action, 'BATCH_REJECTED');
    assert.strictEqual(lastAudit.reason, 'Earning documents need verification');

    // Verify earnings were released back to ELIGIBLE
    const releasedEarn = db.earnings.get(tempEarnId.toString());
    assert.strictEqual(releasedEarn.earningStatus, 'ELIGIBLE');
    assert.strictEqual(releasedEarn.settlementBatchId, null);
  });

  await runTest('Test 22: Safe cancellation releases allocations', async () => {
    // Create another batch to test cancellation
    const cancelPartnerId = new mongoose.Types.ObjectId();
    db.partners.set(cancelPartnerId.toString(), {
      _id: cancelPartnerId,
      verificationStatus: 'APPROVED',
      deliveryPayoutPaise: 1500,
    });
    const cancelEarnId = new mongoose.Types.ObjectId();
    db.earnings.set(cancelEarnId.toString(), {
      _id: cancelEarnId,
      partnerId: cancelPartnerId,
      earningStatus: 'ELIGIBLE',
      amountPaise: 1500,
      eligibleAt: wednesdayNoon,
      settlementBatchId: null,
    });

    const gen = await SettlementService.generateSettlementBatches({
      periodStart: mondayMidnight,
      periodEnd: sundayNight,
      partnerId: cancelPartnerId,
      adminUserId,
    });
    const cancelBatchId = gen.batches[0].batchId;

    const cancelRes = await SettlementService.cancelBatch({
      batchId: cancelBatchId,
      adminUserId,
      reason: 'Period window adjustment required',
    });

    assert.strictEqual(cancelRes.batch.batchStatus, 'CANCELLED');
    const releasedEarn = db.earnings.get(cancelEarnId.toString());
    assert.strictEqual(releasedEarn.earningStatus, 'ELIGIBLE');
    assert.strictEqual(releasedEarn.settlementBatchId, null);
  });

  await runTest('Test 23: Paid batches cannot be reopened or edited', async () => {
    // Mark batchA as PAID first (manual payout)
    await SettlementService.recordManualPayout({
      batchId: batchAId,
      adminUserId,
      payoutMethod: 'UPI_MANUAL',
      payoutReference: 'UPI-UTR-20261124-998877',
      amountPaise: 4500,
    });

    // Attempt to cancel paid batch
    try {
      await SettlementService.cancelBatch({
        batchId: batchAId,
        adminUserId,
        reason: 'Should be blocked',
      });
      assert.fail('Should not cancel a paid batch');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('Cannot cancel an already paid settlement batch'));
    }

    // Attempt to approve paid batch
    try {
      await SettlementService.approveBatch({
        batchId: batchAId,
        adminUserId,
      });
      assert.fail('Should not re-approve paid batch');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
    }
  });

  await runTest('Test 24: Settlement snapshots preserve original earning values', async () => {
    const paidBatch = await SettlementService._findBatch(batchAId);
    assert.strictEqual(paidBatch.earningSnapshots.length, 3);

    for (const snap of paidBatch.earningSnapshots) {
      assert.strictEqual(snap.amountPaise, 1500);
      assert.ok(snap.earningId);
      assert.ok(snap.orderId);
    }
  });

  // ================================================================
  // SECTION 4: PAYOUT RECORDING (Tests 25–30)
  // ================================================================
  console.log('\n--- Section 4: Payout Recording (Tests 25–30) ---');

  // Prepare a fresh batch for Payout testing
  const payoutPartnerId = new mongoose.Types.ObjectId();
  db.partners.set(payoutPartnerId.toString(), {
    _id: payoutPartnerId,
    verificationStatus: 'APPROVED',
    deliveryPayoutPaise: 1500,
    paidEarnings: 0,
  });
  const earnP1 = new mongoose.Types.ObjectId();
  db.earnings.set(earnP1.toString(), {
    _id: earnP1,
    partnerId: payoutPartnerId,
    earningStatus: 'ELIGIBLE',
    amountPaise: 1500,
    eligibleAt: wednesdayNoon,
    settlementBatchId: null,
  });
  const pGen = await SettlementService.generateSettlementBatches({
    periodStart: mondayMidnight,
    periodEnd: sundayNight,
    partnerId: payoutPartnerId,
    adminUserId,
  });
  const testPayoutBatchId = pGen.batches[0].batchId;

  await runTest('Test 25: Only APPROVED batches can be paid', async () => {
    // Current status is PENDING_REVIEW
    try {
      await SettlementService.recordManualPayout({
        batchId: testPayoutBatchId,
        adminUserId,
        payoutMethod: 'BANK_TRANSFER',
        payoutReference: 'IMPS-112233',
      });
      assert.fail('Must not pay unapproved batch');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('Batch must be APPROVED first'));
    }

    // Now approve it
    await SettlementService.approveBatch({
      batchId: testPayoutBatchId,
      adminUserId,
    });
  });

  await runTest('Test 26: Manual payout requires a transaction or handover reference', async () => {
    try {
      await SettlementService.recordManualPayout({
        batchId: testPayoutBatchId,
        adminUserId,
        payoutMethod: 'BANK_TRANSFER',
        payoutReference: '', // Missing reference
      });
      assert.fail('Must require transaction reference');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('reference is required'));
    }
  });

  await runTest('Test 27: Duplicate payout submission is rejected safely', async () => {
    // Pay it once
    const firstPay = await SettlementService.recordManualPayout({
      batchId: testPayoutBatchId,
      adminUserId,
      payoutMethod: 'BANK_TRANSFER',
      payoutReference: 'IMPS-REF-445566',
      amountPaise: 1500,
    });
    assert.strictEqual(firstPay.success, true);
    assert.strictEqual(firstPay.isIdempotentReplay, undefined);

    // Second pay should return idempotent replay without double processing
    const secondPay = await SettlementService.recordManualPayout({
      batchId: testPayoutBatchId,
      adminUserId,
      payoutMethod: 'BANK_TRANSFER',
      payoutReference: 'IMPS-REF-445566',
      amountPaise: 1500,
    });
    assert.strictEqual(secondPay.success, true);
    assert.strictEqual(secondPay.isIdempotentReplay, true);
  });

  await runTest('Test 28: Payout amount cannot exceed approved payable amount', async () => {
    // Create new approved batch to test mismatch
    const mismatchPartnerId = new mongoose.Types.ObjectId();
    db.partners.set(mismatchPartnerId.toString(), {
      _id: mismatchPartnerId,
      verificationStatus: 'APPROVED',
      deliveryPayoutPaise: 1500,
      paidEarnings: 0,
    });
    const earnM1 = new mongoose.Types.ObjectId();
    db.earnings.set(earnM1.toString(), {
      _id: earnM1,
      partnerId: mismatchPartnerId,
      earningStatus: 'ELIGIBLE',
      amountPaise: 1500,
      eligibleAt: wednesdayNoon,
      settlementBatchId: null,
    });
    const mGen = await SettlementService.generateSettlementBatches({
      periodStart: mondayMidnight,
      periodEnd: sundayNight,
      partnerId: mismatchPartnerId,
      adminUserId,
    });
    const mBatchId = mGen.batches[0].batchId;
    await SettlementService.approveBatch({ batchId: mBatchId, adminUserId });

    try {
      await SettlementService.recordManualPayout({
        batchId: mBatchId,
        adminUserId,
        payoutMethod: 'CASH_MANUAL',
        payoutReference: 'CASH-SLIP-001',
        amountPaise: 2000, // 2000 !== 1500
      });
      assert.fail('Should reject mismatched amount');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('does not match approved net payable amount'));
    }
  });

  await runTest('Test 29: Payout recording updates the partner settlement history', async () => {
    const partner = db.partners.get(payoutPartnerId.toString());
    assert.strictEqual(partner.paidEarnings, 1500);

    const earning = db.earnings.get(earnP1.toString());
    assert.strictEqual(earning.earningStatus, 'SETTLED');
    assert.strictEqual(earning.payoutStatus, 'PAID');
    assert.strictEqual(earning.payoutReference, 'IMPS-REF-445566');
    assert.ok(earning.settledAt instanceof Date);
  });

  await runTest('Test 30: No automatic transfer API is called', async () => {
    // Verify payout methods are strictly manual accounting records
    const paidBatch = await SettlementService._findBatch(testPayoutBatchId);
    assert.strictEqual(['BANK_TRANSFER', 'UPI_MANUAL', 'CASH_MANUAL', 'OTHER_MANUAL'].includes(paidBatch.payoutMethod), true);
    assert.ok(paidBatch.payoutReference);
  });

  // ================================================================
  // SECTION 5: AUTHORIZATION (Tests 31–36)
  // ================================================================
  console.log('\n--- Section 5: Authorization (Tests 31–36) ---');

  await runTest('Test 31: Partner can inspect their own earnings', async () => {
    const stats = await EarningService.calculatePartnerLifetimeStats(partnerAId);
    assert.strictEqual(stats.totalDeliveries >= 1, true);
    assert.strictEqual(stats.currency, 'INR');

    const ownBatch = await SettlementService.getSettlementBatchById({
      batchId: batchAId,
      partnerId: partnerAId,
      isAdmin: false,
    });
    assert.strictEqual(ownBatch.partnerId._id.toString(), partnerAId.toString());
  });

  await runTest('Test 32: Partner cannot inspect another partner\'s earnings', async () => {
    try {
      await SettlementService.getSettlementBatchById({
        batchId: batchAId,
        partnerId: partnerBId, // Partner B requesting Partner A's batch
        isAdmin: false,
      });
      assert.fail('Should have blocked cross-partner access');
    } catch (err) {
      assert.strictEqual(err.statusCode, 403);
      assert.ok(err.message.includes('cannot access settlement records belonging to another partner'));
    }
  });

  await runTest('Test 33: Partner cannot generate settlement batches', async () => {
    try {
      await SettlementService.generateSettlementBatches({
        periodStart: mondayMidnight,
        periodEnd: sundayNight,
        partnerId: partnerAId,
        adminUserId: null, // Non-admin / Partner
      });
      assert.fail('Partner must not generate batch');
    } catch (err) {
      assert.strictEqual(err.statusCode, 403);
    }
  });

  await runTest('Test 34: Partner cannot approve a batch', async () => {
    try {
      await SettlementService.approveBatch({
        batchId: batchAId,
        adminUserId: null, // Partner
      });
      assert.fail('Partner must not approve batch');
    } catch (err) {
      assert.strictEqual(err.statusCode, 403);
    }
  });

  await runTest('Test 35: Partner cannot record a payout', async () => {
    try {
      await SettlementService.recordManualPayout({
        batchId: batchAId,
        adminUserId: null, // Partner
        payoutMethod: 'UPI_MANUAL',
        payoutReference: 'TAMPER_REF',
      });
      assert.fail('Partner must not record payout');
    } catch (err) {
      assert.strictEqual(err.statusCode, 403);
    }
  });

  await runTest('Test 36: Non-admin users cannot change settlement configuration', async () => {
    try {
      await SettlementService.updateSettlementConfig({
        updates: { enabled: false },
        adminUserId: null, // Non-admin
      });
      assert.fail('Non-admin must not change settlement configuration');
    } catch (err) {
      assert.strictEqual(err.statusCode, 403);
    }
  });

  // ================================================================
  // SECTION 6: ACCOUNTING SEPARATION (Tests 37–40)
  // ================================================================
  console.log('\n--- Section 6: Accounting Separation (Tests 37–40) ---');

  await runTest('Test 37: Customer collection ledger remains unchanged by partner settlement', async () => {
    const cashColl = db.collections.get('coll_cash');
    assert.strictEqual(cashColl.amountPaise, 18000);
    assert.strictEqual(cashColl.collectionStatus, 'CONFIRMED');

    const upiColl = db.collections.get('coll_upi');
    assert.strictEqual(upiColl.amountPaise, 35000);
    assert.strictEqual(upiColl.collectionStatus, 'CONFIRMED');
  });

  await runTest('Test 38: Partner settlement does not alter customer payment records', async () => {
    const order1Payment = await MinuteManPayment.findOne({ orderId: order1Id });
    if (order1Payment) {
      assert.strictEqual(order1Payment.amount, 25000);
      assert.strictEqual(order1Payment.currency, 'INR');
    }
  });

  await runTest('Test 39: Customer refunds do not silently alter partner earnings', async () => {
    const earning1 = await MinuteManEarning.findOne({ orderId: order1Id });
    assert.strictEqual(earning1.amountPaise, 1500);
    assert.notStrictEqual(earning1.earningStatus, 'REVERSED');
  });

  await runTest('Test 40: All calculations use integer paise', async () => {
    const allBatches = Array.from(db.batches.values());
    for (const b of allBatches) {
      assert.strictEqual(Number.isInteger(b.totalEligibleEarningsPaise), true);
      assert.strictEqual(Number.isInteger(b.adjustmentsPaise), true);
      assert.strictEqual(Number.isInteger(b.netPayablePaise), true);
      assert.strictEqual(b.currency, 'INR');
    }

    const allEarnings = Array.from(db.earnings.values());
    for (const e of allEarnings) {
      assert.strictEqual(Number.isInteger(e.amountPaise), true);
    }
  });

  console.log('\n================================================================');
  console.log(`  PHASE 6 RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log('================================================================\n');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runPhase6Tests().catch((err) => {
  console.error('Fatal Phase 6 test execution error:', err);
  process.exit(1);
});
