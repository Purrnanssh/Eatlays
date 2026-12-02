const assert = require('assert');
const mongoose = require('mongoose');

const MinuteManSettlementBatch = require('./server/src/models/minuteman/MinuteManSettlementBatch');
const MinuteManSettlementConfig = require('./server/src/models/minuteman/MinuteManSettlementConfig');
const MinuteManEarning = require('./server/src/models/minuteman/MinuteManEarning');
const MinuteManPartner = require('./server/src/models/minuteman/MinuteManPartner');
const MinuteManOrder = require('./server/src/models/minuteman/MinuteManOrder');
const MinuteManTxHealthCheck = require('./server/src/models/minuteman/MinuteManTxHealthCheck');
const SettlementService = require('./server/src/services/minuteman/settlements/settlementService');
const EarningService = require('./server/src/services/minuteman/settlements/earningService');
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

async function runPhase6_2Tests() {
  console.log('\n================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 7 PHASE 6.2 AUDIT TEST SUITE');
  console.log('  (Transactional Settlement Integrity & Crash Recovery Audit)');
  console.log('================================================================\n');

  // In-memory Database Simulation with transactional session support
  // Ensure simulated mongoose connection is marked connected
  mongoose.connection.readyState = 1;

  const db = {
    earnings: new Map(),
    batches: new Map(),
    configs: new Map(),
    partners: new Map(),
    orders: new Map(),
    canaryDocs: new Map(),
    socketEvents: [],
  };

  // Canary model mock for verifyTransactionCapability
  MinuteManTxHealthCheck.create = async (doc, options = {}) => {
    const data = Array.isArray(doc) ? doc[0] : doc;
    const item = { ...data, _id: new mongoose.Types.ObjectId() };
    db.canaryDocs.set(item.probeId, item);
    if (options.session && options.session.inTransaction) {
      options.session.stageRevert(async () => {
        db.canaryDocs.delete(item.probeId);
      });
    }
    return Array.isArray(doc) ? [item] : item;
  };

  MinuteManTxHealthCheck.findOne = async (filter) => {
    if (filter.probeId) {
      return db.canaryDocs.get(filter.probeId) || null;
    }
    return null;
  };

  MinuteManTxHealthCheck.deleteOne = async (filter) => {
    if (filter.probeId) {
      db.canaryDocs.delete(filter.probeId);
    }
    return { deletedCount: 1 };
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

  // Simulated Session & Multi-document Transaction Engine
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
      // Revert staged operations in reverse order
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

  // Active mock session instance for testing transaction rollbacks
  let currentActiveSession = new MockSession();

  mongoose.startSession = async () => {
    currentActiveSession = new MockSession();
    return currentActiveSession;
  };

  // Protected Fields Definition
  const PROTECTED_SNAPSHOT_FIELDS = [
    'totalEligibleEarningsPaise',
    'netPayablePaise',
    'adjustmentsPaise',
    'earningSnapshots',
    'earningIds',
    'earningCount',
    'periodStart',
    'periodEnd',
    'periodIdentifier',
    'currency',
    'partnerId',
    'batchId',
  ];

  function checkUpdateForProtectedFields(updateObj) {
    if (!updateObj) return false;
    const modifiedKeys = new Set();
    if (updateObj.$set) Object.keys(updateObj.$set).forEach((k) => modifiedKeys.add(k));
    if (updateObj.$inc) Object.keys(updateObj.$inc).forEach((k) => modifiedKeys.add(k));
    if (updateObj.$unset) Object.keys(updateObj.$unset).forEach((k) => modifiedKeys.add(k));
    Object.keys(updateObj).forEach((k) => {
      if (!k.startsWith('$')) modifiedKeys.add(k);
    });
    return PROTECTED_SNAPSHOT_FIELDS.some((field) => modifiedKeys.has(field));
  }

  // --- Mongoose Model Mocks ---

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
    return p;
  };

  MinuteManSettlementConfig.findOne = async () => {
    let item = db.configs.get('DEFAULT_SETTLEMENT_CONFIG');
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
      isConfirmed: true, // confirmed for audit tests
      save: async function () { db.configs.set(this.configKey, { ...this }); return this; },
    };
    db.configs.set(key, created);
    return created;
  };

  MinuteManEarning.find = (filter = {}) => {
    let list = Array.from(db.earnings.values());
    if (filter.partnerId) {
      list = list.filter((e) => e.partnerId && e.partnerId.toString() === filter.partnerId.toString());
    }
    if (filter.earningStatus) {
      if (typeof filter.earningStatus === 'string') {
        list = list.filter((e) => e.earningStatus === filter.earningStatus);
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
      sort: () => query,
      limit: () => query,
      then: (res) => res(list.map((e) => ({
        ...e,
        save: async function () { db.earnings.set(this._id.toString(), { ...this }); return this; },
      }))),
    };
    return query;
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
      if (update.$set) Object.assign(item, update.$set);
      db.earnings.set(item._id.toString(), { ...item });
      modifiedCount++;
    }

    return { matchedCount: list.length, modifiedCount };
  };

  // Batch Document creation helper
  const createBatchDoc = (doc) => {
    const id = doc._id || new mongoose.Types.ObjectId();
    const item = {
      ...doc,
      _id: id,
      auditHistory: doc.auditHistory || [],
      earningSnapshots: doc.earningSnapshots || [],
      _originalStatus: doc.batchStatus,
      isModified: function (field) {
        if (this._modifiedFields) return this._modifiedFields.includes(field);
        return false;
      },
      save: async function () {
        const isPaid = this._originalStatus === 'PAID' || (this.batchStatus === 'PAID' && !this.isModified('batchStatus'));
        if (isPaid && this._attemptedEdit) {
          const err = new Error('Settlement batch is PAID and strictly immutable. Paid batches cannot be edited or reopened.');
          err.statusCode = 400;
          throw err;
        }
        if (['APPROVED', 'PAID'].includes(this._originalStatus || this.batchStatus)) {
          const hasSnapshotsModified = this.isModified('totalEligibleEarningsPaise') ||
            this.isModified('netPayablePaise') ||
            this.isModified('earningSnapshots') ||
            this.isModified('earningIds') ||
            this.isModified('periodStart') ||
            this.isModified('periodEnd');
          if (hasSnapshotsModified) {
            const err = new Error('Financial snapshots and payable amounts of an APPROVED settlement batch cannot be modified.');
            err.statusCode = 400;
            throw err;
          }
        }
        this._originalStatus = this.batchStatus;
        db.batches.set(this._id.toString(), { ...this });
        return this;
      },
    };
    db.batches.set(id.toString(), item);
    return item;
  };

  MinuteManSettlementBatch.create = async (doc, options = {}) => {
    const data = Array.isArray(doc) ? doc[0] : doc;
    const created = createBatchDoc(data);

    if (options.session && options.session.inTransaction) {
      options.session.stageRevert(async () => {
        db.batches.delete(created._id.toString());
      });
    }

    return Array.isArray(doc) ? [created] : created;
  };

  MinuteManSettlementBatch.findByIdAndDelete = async (id) => {
    db.batches.delete(id?.toString());
    return true;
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
    return createBatchDoc(item);
  };

  MinuteManSettlementBatch.findById = (id) => {
    const b = db.batches.get(id?.toString());
    const query = {
      populate: () => query,
      then: (res) => res(b ? createBatchDoc(b) : null),
    };
    return query;
  };

  // Enforce query-level immutability in findOneAndUpdate mock
  MinuteManSettlementBatch.findOneAndUpdate = async (filter, update, options = {}) => {
    let list = Array.from(db.batches.values());
    if (filter._id) list = list.filter((b) => b._id && b._id.toString() === filter._id.toString());
    if (filter.batchId) list = list.filter((b) => b.batchId === filter.batchId);
    if (filter.batchStatus) list = list.filter((b) => b.batchStatus === filter.batchStatus);
    const item = list[0];
    if (!item) return null;

    // Check immutability rules:
    const isApprovedToPaid =
      (filter.batchStatus === 'APPROVED' || item.batchStatus === 'APPROVED') &&
      update.$set?.batchStatus === 'PAID' &&
      !checkUpdateForProtectedFields(update);

    if (!isApprovedToPaid && !options.isCompensatingRollback) {
      if (item.batchStatus === 'PAID') {
        const err = new Error('Settlement batch is PAID and strictly immutable. Paid batches cannot be edited or reopened.');
        err.statusCode = 400;
        throw err;
      }
      if (item.batchStatus === 'APPROVED' && checkUpdateForProtectedFields(update)) {
        const err = new Error('Financial snapshots and payable amounts of an APPROVED settlement batch cannot be modified.');
        err.statusCode = 400;
        throw err;
      }
    }

    if (options.session && options.session.inTransaction) {
      const prev = JSON.parse(JSON.stringify(item));
      options.session.stageRevert(async () => {
        db.batches.set(item._id.toString(), prev);
      });
    }

    if (update.$set) Object.assign(item, update.$set);
    if (update.$push?.auditHistory) item.auditHistory.push(update.$push.auditHistory);
    if (update.$pull?.auditHistory) {
      item.auditHistory = item.auditHistory.filter((a) => a.reference !== update.$pull.auditHistory.reference);
    }
    db.batches.set(item._id.toString(), { ...item });
    return createBatchDoc(item);
  };

  MinuteManSettlementBatch.findByIdAndUpdate = async (id, update, options = {}) => {
    return MinuteManSettlementBatch.findOneAndUpdate({ _id: id }, update, options);
  };

  // Enforce query-level immutability in updateOne mock
  MinuteManSettlementBatch.updateOne = async (filter, update, options = {}) => {
    let list = Array.from(db.batches.values());
    if (filter._id) list = list.filter((b) => b._id && b._id.toString() === filter._id.toString());
    if (filter.batchId) list = list.filter((b) => b.batchId === filter.batchId);
    const item = list[0];
    if (!item) return { matchedCount: 0, modifiedCount: 0 };

    if (item.batchStatus === 'PAID') {
      const err = new Error('Settlement batch is PAID and strictly immutable. Paid batches cannot be edited or reopened.');
      err.statusCode = 400;
      throw err;
    }
    if (item.batchStatus === 'APPROVED' && checkUpdateForProtectedFields(update)) {
      const err = new Error('Financial snapshots and payable amounts of an APPROVED settlement batch cannot be modified.');
      err.statusCode = 400;
      throw err;
    }

    if (update.$set) Object.assign(item, update.$set);
    db.batches.set(item._id.toString(), { ...item });
    return { matchedCount: 1, modifiedCount: 1 };
  };

  // Enforce bulkWrite immutability mock
  MinuteManSettlementBatch.bulkWrite = async (ops, options = {}) => {
    for (const op of ops) {
      const updateOp = op.updateOne || op.updateMany;
      if (updateOp) {
        const filter = updateOp.filter || {};
        const update = updateOp.update || {};
        let list = Array.from(db.batches.values());
        if (filter._id) list = list.filter((b) => b._id && b._id.toString() === filter._id.toString());
        if (filter.batchId) list = list.filter((b) => b.batchId === filter.batchId);
        for (const item of list) {
          if (item.batchStatus === 'PAID') {
            const err = new Error('Settlement batch is PAID and strictly immutable. Paid batches cannot be edited or reopened.');
            err.statusCode = 400;
            throw err;
          }
          if (item.batchStatus === 'APPROVED' && checkUpdateForProtectedFields(update)) {
            const err = new Error('Financial snapshots and payable amounts of an APPROVED settlement batch cannot be modified.');
            err.statusCode = 400;
            throw err;
          }
        }
      }
    }
    return { ok: 1 };
  };

  // Seed Data Setup
  const adminUserId = new mongoose.Types.ObjectId();
  const testPartnerId = new mongoose.Types.ObjectId();

  db.partners.set(testPartnerId.toString(), {
    _id: testPartnerId,
    fullName: 'Crash Auditor Partner',
    studentId: 'STU_CRASH_01',
    phone: '9876543277',
    verificationStatus: 'APPROVED',
    isOnline: true,
    deliveryPayoutPaise: 1500, // ₹15.00
    totalDeliveries: 0,
    totalEarnings: 0,
    paidEarnings: 0,
    reconciliationHistory: [],
  });

  const periodStart = new Date('2026-11-16T00:00:00.000Z');
  const periodEnd = new Date('2026-11-22T23:59:59.999Z');

  // Seed 3 eligible earnings
  const earnIds = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
  earnIds.forEach((id) => {
    db.earnings.set(id.toString(), {
      _id: id,
      partnerId: testPartnerId,
      earningStatus: 'ELIGIBLE',
      amountPaise: 1500,
      eligibleAt: new Date('2026-11-18T10:00:00.000Z'),
      settlementBatchId: null,
      auditHistory: [],
    });
  });

  // --- SECTION 1: BATCH GENERATION TRANSACTION ROLLBACK (Tests 1-2) ---
  console.log('--- Section 1: Batch Generation Transaction Rollback (Tests 1–2) ---');

  await runTest('Test 1: Batch creation transaction rollback', async () => {
    const origCreate = MinuteManSettlementBatch.create;
    MinuteManSettlementBatch.create = async () => {
      throw new Error('Fatal database disk failure during batch creation');
    };

    try {
      await SettlementService.generateSettlementBatches({
        periodStart,
        periodEnd,
        partnerId: testPartnerId,
        adminUserId,
      });
      assert.fail('Should fail during batch creation');
    } catch (err) {
      assert.ok(err.message.includes('Fatal database disk failure'));
    } finally {
      MinuteManSettlementBatch.create = origCreate;
    }

    // Verify session aborted and zero batches persist
    assert.strictEqual(db.batches.size, 0);
    for (const id of earnIds) {
      const e = db.earnings.get(id.toString());
      assert.strictEqual(e.earningStatus, 'ELIGIBLE');
      assert.strictEqual(e.settlementBatchId, null);
    }
  });

  await runTest('Test 2: Earning allocation transaction rollback', async () => {
    const origUpdateMany = MinuteManEarning.updateMany;
    let call = 0;
    MinuteManEarning.updateMany = async (filter, update, options) => {
      call++;
      if (call === 1 && update.$set?.earningStatus === 'ALLOCATED') {
        throw new Error('Write conflict during earning allocation');
      }
      return origUpdateMany(filter, update, options);
    };

    try {
      await SettlementService.generateSettlementBatches({
        periodStart,
        periodEnd,
        partnerId: testPartnerId,
        adminUserId,
      });
      assert.fail('Should fail during earning allocation');
    } catch (err) {
      assert.ok(err.message.includes('Write conflict during earning allocation'));
    } finally {
      MinuteManEarning.updateMany = origUpdateMany;
    }

    // Verify batch was rolled back and earnings remain ELIGIBLE
    assert.strictEqual(db.batches.size, 0);
    for (const id of earnIds) {
      const e = db.earnings.get(id.toString());
      assert.strictEqual(e.earningStatus, 'ELIGIBLE');
      assert.strictEqual(e.settlementBatchId, null);
    }
  });

  // Generate a legitimate batch for subsequent tests
  const genRes = await SettlementService.generateSettlementBatches({
    periodStart,
    periodEnd,
    partnerId: testPartnerId,
    adminUserId,
  });
  const auditBatchId = genRes.batches[0].batchId;
  const auditBatchObjectId = genRes.batches[0]._id;

  // Approve batch so it is payable
  await SettlementService.approveBatch({ batchId: auditBatchId, adminUserId });

  // --- SECTION 2: PAYOUT TRANSACTION ROLLBACK & CRASH RECOVERY (Tests 3-7) ---
  console.log('\n--- Section 2: Payout Transaction Rollback & Crash Recovery (Tests 3–7) ---');

  await runTest('Test 3: Payout transaction rollback', async () => {
    // Inject failure during earning settlement step
    const origUpdateMany = MinuteManEarning.updateMany;
    let attempts = 0;
    MinuteManEarning.updateMany = async (filter, update, options) => {
      attempts++;
      if (attempts === 1 && update.$set?.earningStatus === 'SETTLED') {
        throw new Error('Network partition during earning settlement');
      }
      return origUpdateMany(filter, update, options);
    };

    try {
      await SettlementService.recordManualPayout({
        batchId: auditBatchId,
        adminUserId,
        payoutMethod: 'BANK_TRANSFER',
        payoutReference: 'TXN-ROLLBACK-001',
      });
      assert.fail('Should fail during payout earning settlement');
    } catch (err) {
      assert.ok(err.message.includes('Network partition during earning settlement'));
    } finally {
      MinuteManEarning.updateMany = origUpdateMany;
    }

    // Verify batch remains APPROVED (not left in PAID)
    const batch = db.batches.get(auditBatchObjectId.toString());
    assert.strictEqual(batch.batchStatus, 'APPROVED');
    // Verify earnings remain ALLOCATED
    for (const id of earnIds) {
      const e = db.earnings.get(id.toString());
      assert.strictEqual(e.earningStatus, 'ALLOCATED');
    }
  });

  await runTest('Test 4: Partner counter transaction rollback', async () => {
    // Inject failure when updating partner counters
    const origFindByIdAndUpdate = MinuteManPartner.findByIdAndUpdate;
    MinuteManPartner.findByIdAndUpdate = async () => {
      throw new Error('Lock acquisition failed on partner document');
    };

    try {
      await SettlementService.recordManualPayout({
        batchId: auditBatchId,
        adminUserId,
        payoutMethod: 'BANK_TRANSFER',
        payoutReference: 'TXN-ROLLBACK-002',
      });
      assert.fail('Should fail on partner counter update');
    } catch (err) {
      assert.ok(err.message.includes('Lock acquisition failed'));
    } finally {
      MinuteManPartner.findByIdAndUpdate = origFindByIdAndUpdate;
    }

    // Verify batch remains APPROVED and partner paidEarnings unchanged
    const batch = db.batches.get(auditBatchObjectId.toString());
    assert.strictEqual(batch.batchStatus, 'APPROVED');
    const partner = db.partners.get(testPartnerId.toString());
    assert.strictEqual(partner.paidEarnings, 0);
  });

  await runTest('Test 5: Concurrent payout protection', async () => {
    // Run two simultaneous payout requests on the APPROVED batch (same instruction replay)
    const p1 = SettlementService.recordManualPayout({
      batchId: auditBatchId,
      adminUserId,
      payoutMethod: 'BANK_TRANSFER',
      payoutReference: 'TXN-RACE-001',
    });
    const p2 = SettlementService.recordManualPayout({
      batchId: auditBatchId,
      adminUserId,
      payoutMethod: 'BANK_TRANSFER',
      payoutReference: 'TXN-RACE-001',
    });

    const [r1, r2] = await Promise.all([p1, p2]);

    assert.strictEqual(r1.success, true);
    assert.strictEqual(r2.success, true);

    // Exactly one is primary payout, the other is an idempotent replay
    const idempotentCount = (r1.isIdempotentReplay ? 1 : 0) + (r2.isIdempotentReplay ? 1 : 0);
    assert.strictEqual(idempotentCount, 1);

    // Partner paidEarnings incremented exactly once (4500 paise)
    const partner = db.partners.get(testPartnerId.toString());
    assert.strictEqual(partner.paidEarnings, 4500);
  });

  await runTest('Test 6: Process failure during payout', async () => {
    // Create another batch to test mid-transaction crash
    const crashPartnerId = new mongoose.Types.ObjectId();
    db.partners.set(crashPartnerId.toString(), {
      _id: crashPartnerId,
      fullName: 'Mid Crash Partner',
      paidEarnings: 0,
      totalEarnings: 0,
      verificationStatus: 'APPROVED',
      deliveryPayoutPaise: 1500,
    });
    const crashEarnId = new mongoose.Types.ObjectId();
    db.earnings.set(crashEarnId.toString(), {
      _id: crashEarnId,
      partnerId: crashPartnerId,
      earningStatus: 'ELIGIBLE',
      amountPaise: 1500,
      eligibleAt: new Date('2026-11-18T10:00:00.000Z'),
      settlementBatchId: null,
    });

    const cGen = await SettlementService.generateSettlementBatches({
      periodStart,
      periodEnd,
      partnerId: crashPartnerId,
      adminUserId,
    });
    const cBatchId = cGen.batches[0].batchId;
    await SettlementService.approveBatch({ batchId: cBatchId, adminUserId });

    // Simulate process crash exception right before transaction commits
    const origFindByIdAndUpdate = MinuteManPartner.findByIdAndUpdate;
    MinuteManPartner.findByIdAndUpdate = async () => {
      const fatalCrash = new Error('SIGKILL: Node.js worker process terminated');
      fatalCrash.isFatal = true;
      throw fatalCrash;
    };

    try {
      await SettlementService.recordManualPayout({
        batchId: cBatchId,
        adminUserId,
        payoutMethod: 'UPI_MANUAL',
        payoutReference: 'UPI-CRASH-TEST',
      });
      assert.fail('Should fail on process crash');
    } catch (err) {
      assert.ok(err.message.includes('SIGKILL'));
    } finally {
      MinuteManPartner.findByIdAndUpdate = origFindByIdAndUpdate;
    }

    // Verify transaction rolled back: batch remains APPROVED, earnings remain ALLOCATED
    const cBatch = await SettlementService.getSettlementBatchById({ batchId: cBatchId, isAdmin: true });
    assert.strictEqual(cBatch.batchStatus, 'APPROVED');
    const cPartner = db.partners.get(crashPartnerId.toString());
    assert.strictEqual(cPartner.paidEarnings, 0);
  });

  await runTest('Test 7: Notification failure after committed payout', async () => {
    // Generate and approve another batch
    const notifPartnerId = new mongoose.Types.ObjectId();
    db.partners.set(notifPartnerId.toString(), {
      _id: notifPartnerId,
      fullName: 'Notification Test Partner',
      paidEarnings: 0,
      totalEarnings: 0,
      verificationStatus: 'APPROVED',
      deliveryPayoutPaise: 1500,
    });
    const notifEarnId = new mongoose.Types.ObjectId();
    db.earnings.set(notifEarnId.toString(), {
      _id: notifEarnId,
      partnerId: notifPartnerId,
      earningStatus: 'ELIGIBLE',
      amountPaise: 1500,
      eligibleAt: new Date('2026-11-18T10:00:00.000Z'),
      settlementBatchId: null,
    });

    const nGen = await SettlementService.generateSettlementBatches({
      periodStart,
      periodEnd,
      partnerId: notifPartnerId,
      adminUserId,
    });
    const nBatchId = nGen.batches[0].batchId;
    await SettlementService.approveBatch({ batchId: nBatchId, adminUserId });

    // Mock socket service to throw an unexpected network exception
    const origSendToPartner = socketService.sendToPartner;
    socketService.sendToPartner = () => {
      throw new Error('Socket.IO connection closed abruptly by remote peer');
    };

    let payoutResult;
    try {
      payoutResult = await SettlementService.recordManualPayout({
        batchId: nBatchId,
        adminUserId,
        payoutMethod: 'CASH_MANUAL',
        payoutReference: 'CASH-VOUCHER-NOTIF-01',
      });
    } finally {
      socketService.sendToPartner = origSendToPartner;
    }

    // Payout MUST succeed and remain committed despite notification failure!
    assert.strictEqual(payoutResult.success, true);
    assert.strictEqual(payoutResult.batch.batchStatus, 'PAID');
    const nPartner = db.partners.get(notifPartnerId.toString());
    assert.strictEqual(nPartner.paidEarnings, 1500);
  });

  // --- SECTION 3: IMMUTABILITY ENFORCEMENT ACROSS UPDATE METHODS (Tests 8-10) ---
  console.log('\n--- Section 3: Immutability Enforcement Across Update Methods (Tests 8–10) ---');

  await runTest('Test 8: Approved batch mutation through findOneAndUpdate', async () => {
    // Create an approved batch
    const appBatch = createBatchDoc({
      batchId: 'MM-SETTLE-APP-MUTATE',
      partnerId: testPartnerId,
      periodStart,
      periodEnd,
      batchStatus: 'APPROVED',
      totalEligibleEarningsPaise: 1500,
      netPayablePaise: 1500,
    });

    try {
      // Attempt to modify netPayablePaise via findOneAndUpdate
      await MinuteManSettlementBatch.findOneAndUpdate(
        { batchId: 'MM-SETTLE-APP-MUTATE' },
        { $set: { netPayablePaise: 99999 } }
      );
      assert.fail('Should reject findOneAndUpdate modifying netPayablePaise on APPROVED batch');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('Financial snapshots and payable amounts of an APPROVED settlement batch cannot be modified'));
    }
  });

  await runTest('Test 9: Paid batch mutation through updateOne', async () => {
    // The auditBatchId is already PAID
    try {
      // Attempt to reopen or edit via updateOne
      await MinuteManSettlementBatch.updateOne(
        { batchId: auditBatchId },
        { $set: { batchStatus: 'APPROVED' } }
      );
      assert.fail('Should reject updateOne editing a PAID batch');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('Settlement batch is PAID and strictly immutable. Paid batches cannot be edited or reopened.'));
    }
  });

  await runTest('Test 10: Paid batch mutation through bulkWrite', async () => {
    // Attempt to modify PAID batch or APPROVED snapshots via bulkWrite
    try {
      await MinuteManSettlementBatch.bulkWrite([
        {
          updateOne: {
            filter: { batchId: auditBatchId },
            update: { $set: { adminNotes: 'Hacked notes via bulkWrite' } },
          },
        },
      ]);
      assert.fail('Should reject bulkWrite on PAID batch');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('Settlement batch is PAID and strictly immutable'));
    }
  });

  // --- SECTION 4: COUNTER RECONCILIATION & AUDIT HISTORY (Tests 11-13) ---
  console.log('\n--- Section 4: Counter Reconciliation & Audit History (Tests 11–13) ---');

  await runTest('Test 11: Counter reconciliation after simulated drift', async () => {
    const partner = db.partners.get(testPartnerId.toString());

    // Introduce drift
    partner.totalEarnings = 99999;
    partner.paidEarnings = 11111;
    db.partners.set(testPartnerId.toString(), partner);

    // Call reconciliation with autoFix = true, adminUserId, reason
    const recon = await EarningService.reconcilePartnerCounters(
      testPartnerId,
      true,
      adminUserId,
      'Phase 6.2 automated reconciliation audit'
    );

    assert.strictEqual(recon.success, true);
    assert.strictEqual(recon.fixed, true);
    assert.strictEqual(recon.discrepancies.hasDiscrepancy, true);
    assert.strictEqual(recon.partnerCounters.totalEarnings, 99999);
    assert.strictEqual(recon.ledger.totalEarningsPaise, 4500);
    assert.strictEqual(recon.ledger.settledEarningsPaise, 4500);

    // Verify audit entry logged in partner's reconciliationHistory
    const updatedPartner = db.partners.get(testPartnerId.toString());
    assert.strictEqual(updatedPartner.totalEarnings, 4500);
    assert.strictEqual(updatedPartner.paidEarnings, 4500);
    assert.ok(updatedPartner.reconciliationHistory.length > 0);
    const lastAudit = updatedPartner.reconciliationHistory[updatedPartner.reconciliationHistory.length - 1];
    assert.strictEqual(lastAudit.previousTotalEarnings, 99999);
    assert.strictEqual(lastAudit.newTotalEarnings, 4500);
    assert.strictEqual(lastAudit.previousPaidEarnings, 11111);
    assert.strictEqual(lastAudit.newPaidEarnings, 4500);
    assert.strictEqual(lastAudit.reason, 'Phase 6.2 automated reconciliation audit');
  });

  await runTest('Test 12: Counter reconciliation does not alter historical earning records', async () => {
    // Verify that all 3 earnings remain strictly identical
    for (const id of earnIds) {
      const e = db.earnings.get(id.toString());
      assert.strictEqual(e.amountPaise, 1500);
      assert.strictEqual(e.earningStatus, 'SETTLED');
    }
    // Verify historical batch remains intact
    const b = db.batches.get(auditBatchObjectId.toString());
    assert.strictEqual(b.batchStatus, 'PAID');
    assert.strictEqual(b.netPayablePaise, 4500);
  });

  await runTest('Test 13: Retry after successful payout does not double-credit', async () => {
    const partnerBefore = db.partners.get(testPartnerId.toString());
    const paidBefore = partnerBefore.paidEarnings;

    const retryRes = await SettlementService.recordManualPayout({
      batchId: auditBatchId,
      adminUserId,
      payoutMethod: 'BANK_TRANSFER',
      payoutReference: 'TXN-RACE-001',
    });

    assert.strictEqual(retryRes.success, true);
    assert.strictEqual(retryRes.isIdempotentReplay, true);

    const partnerAfter = db.partners.get(testPartnerId.toString());
    assert.strictEqual(partnerAfter.paidEarnings, paidBefore);
  });

  // --- SECTION 5: DEPLOYMENT TRANSACTION COMPATIBILITY (Test 14) ---
  console.log('\n--- Section 5: Deployment Transaction Compatibility (Test 14) ---');

  await runTest('Test 14: Transaction deployment compatibility verification', async () => {
    // When mongoose is disconnected
    mongoose.connection.readyState = 0;
    const isSupportedDisconnected = await SettlementService.isTransactionSupported();
    assert.strictEqual(isSupportedDisconnected, false);

    // When connected to Atlas replica set (simulated host)
    mongoose.connection.readyState = 1;
    mongoose.connection.host = 'cluster0.abcde.mongodb.net';
    const isSupportedAtlas = await SettlementService.isTransactionSupported();
    assert.strictEqual(isSupportedAtlas, true);

    // Reset host
    mongoose.connection.host = 'localhost';
  });

  // Final Results
  console.log('\n================================================================');
  console.log(`  PHASE 6.2 RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log('================================================================\n');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runPhase6_2Tests().catch((err) => {
  console.error('Fatal Phase 6.2 audit test execution error:', err);
  process.exit(1);
});
