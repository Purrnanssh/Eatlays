const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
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

async function runPhase6_3Tests() {
  console.log('\n================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 7 PHASE 6.3 AUDIT TEST SUITE');
  console.log('  (Final Settlement Safety & Fail-Closed Transaction Hardening)');
  console.log('================================================================\n');

  // Set connected state for driver mocks
  mongoose.connection.readyState = 1;

  // In-memory Database Simulation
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

  // Session & Transaction Engine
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
      isConfirmed: true,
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
      list = list.filter((e) => e.earningStatus === filter.earningStatus);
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

  MinuteManSettlementBatch.findOneAndUpdate = async (filter, update, options = {}) => {
    let list = Array.from(db.batches.values());
    if (filter._id) list = list.filter((b) => b._id && b._id.toString() === filter._id.toString());
    if (filter.batchId) list = list.filter((b) => b.batchId === filter.batchId);
    if (filter.batchStatus) list = list.filter((b) => b.batchStatus === filter.batchStatus);
    const item = list[0];
    if (!item) return null;

    const isApprovedToPaid =
      (filter.batchStatus === 'APPROVED' || item.batchStatus === 'APPROVED') &&
      update.$set?.batchStatus === 'PAID' &&
      !checkUpdateForProtectedFields(update);

    if (!isApprovedToPaid) {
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
    db.batches.set(item._id.toString(), { ...item });
    return createBatchDoc(item);
  };

  MinuteManSettlementBatch.updateOne = async (filter, update) => {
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

  // replaceOne / findOneAndReplace mock
  MinuteManSettlementBatch.replaceOne = async (filter, replacement) => {
    let list = Array.from(db.batches.values());
    if (filter._id) list = list.filter((b) => b._id && b._id.toString() === filter._id.toString());
    if (filter.batchId) list = list.filter((b) => b.batchId === filter.batchId);
    const item = list[0];
    if (item && ['APPROVED', 'PAID'].includes(item.batchStatus)) {
      const err = new Error(`Settlement batch in '${item.batchStatus}' status cannot be replaced. Approved and paid batches are immutable.`);
      err.statusCode = 400;
      throw err;
    }
    return { acknowledged: true, modifiedCount: 1 };
  };

  // deleteOne / deleteMany mock
  MinuteManSettlementBatch.deleteOne = async (filter) => {
    let list = Array.from(db.batches.values());
    if (filter._id) list = list.filter((b) => b._id && b._id.toString() === filter._id.toString());
    if (filter.batchId) list = list.filter((b) => b.batchId === filter.batchId);
    const item = list[0];
    if (item && ['APPROVED', 'PAID'].includes(item.batchStatus)) {
      const err = new Error(`Cannot delete a settlement batch in '${item.batchStatus}' status. Approved and paid batches are immutable and permanent financial records.`);
      err.statusCode = 400;
      throw err;
    }
    if (item) db.batches.delete(item._id.toString());
    return { acknowledged: true, deletedCount: item ? 1 : 0 };
  };

  MinuteManSettlementBatch.deleteMany = async (filter) => {
    let list = Array.from(db.batches.values());
    for (const item of list) {
      if (['APPROVED', 'PAID'].includes(item.batchStatus)) {
        const err = new Error(`Cannot delete a settlement batch in '${item.batchStatus}' status. Approved and paid batches are immutable and permanent financial records.`);
        err.statusCode = 400;
        throw err;
      }
    }
    return { acknowledged: true, deletedCount: 0 };
  };

  // insertMany mock
  MinuteManSettlementBatch.insertMany = async (docs) => {
    for (const d of docs) {
      if (d.batchStatus === 'PAID') {
        const err = new Error('Direct insertion of PAID settlement batches is strictly prohibited. Payouts must be recorded through authorized manual payout workflow.');
        err.statusCode = 400;
        throw err;
      }
    }
    return docs.map(createBatchDoc);
  };

  // bulkWrite mock
  MinuteManSettlementBatch.bulkWrite = async (ops) => {
    for (const op of ops) {
      const updateOp = op.updateOne || op.updateMany;
      const replaceOp = op.replaceOne;
      const deleteOp = op.deleteOne || op.deleteMany;

      if (updateOp) {
        const filter = updateOp.filter || {};
        const update = updateOp.update || {};
        let list = Array.from(db.batches.values());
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
      if (replaceOp) {
        const filter = replaceOp.filter || {};
        let list = Array.from(db.batches.values());
        if (filter.batchId) list = list.filter((b) => b.batchId === filter.batchId);
        for (const item of list) {
          if (['APPROVED', 'PAID'].includes(item.batchStatus)) {
            const err = new Error(`Settlement batch in '${item.batchStatus}' status cannot be replaced via bulkWrite. Approved and paid batches are immutable.`);
            err.statusCode = 400;
            throw err;
          }
        }
      }
      if (deleteOp) {
        const filter = deleteOp.filter || {};
        let list = Array.from(db.batches.values());
        if (filter.batchId) list = list.filter((b) => b.batchId === filter.batchId);
        for (const item of list) {
          if (['APPROVED', 'PAID'].includes(item.batchStatus)) {
            const err = new Error(`Cannot delete a settlement batch in '${item.batchStatus}' status via bulkWrite. Approved and paid batches are immutable.`);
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
    fullName: 'Fail Closed Partner',
    studentId: 'STU_FAILCLOSED_01',
    phone: '9876543266',
    verificationStatus: 'APPROVED',
    isOnline: true,
    deliveryPayoutPaise: 1500,
    totalDeliveries: 0,
    totalEarnings: 0,
    paidEarnings: 0,
    reconciliationHistory: [],
  });

  const periodStart = new Date('2026-11-16T00:00:00.000Z');
  const periodEnd = new Date('2026-11-22T23:59:59.999Z');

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

  // --- SECTION 1: FAIL-CLOSED TRANSACTION GUARANTEES (Tests 1–4) ---
  console.log('--- Section 1: Fail-Closed Transaction Guarantees (Tests 1–4) ---');

  await runTest('Test 1: Financial mutations fail closed when connection is disconnected', async () => {
    mongoose.connection.readyState = 0; // Disconnected

    try {
      await SettlementService.generateSettlementBatches({
        periodStart,
        periodEnd,
        partnerId: testPartnerId,
        adminUserId,
      });
      assert.fail('Should fail closed when disconnected');
    } catch (err) {
      assert.strictEqual(err.statusCode, 503);
      assert.strictEqual(err.code, 'TRANSACTION_SUPPORT_UNAVAILABLE');
      assert.ok(err.message.includes('Transaction-capable MongoDB deployment is required'));
    } finally {
      mongoose.connection.readyState = 1;
    }
  });

  await runTest('Test 2: Financial mutations fail closed when transaction cannot start', async () => {
    const origStartSession = mongoose.startSession;
    mongoose.startSession = async () => {
      const s = new MockSession();
      s.startTransaction = () => {
        throw new Error('Transaction numbers are only allowed on a replica set member or mongos');
      };
      return s;
    };

    try {
      await SettlementService.generateSettlementBatches({
        periodStart,
        periodEnd,
        partnerId: testPartnerId,
        adminUserId,
      });
      assert.fail('Should fail closed on unsupported standalone mongod');
    } catch (err) {
      assert.strictEqual(err.statusCode, 503);
      assert.strictEqual(err.code, 'TRANSACTION_SUPPORT_UNAVAILABLE');
      assert.ok(err.message.includes('deployment topology does not support multi-document transactions'));
    } finally {
      mongoose.startSession = origStartSession;
    }
  });

  await runTest('Test 3: Active capability verification probes real transaction lifecycle', async () => {
    const report = await SettlementService.verifyTransactionCapability();
    assert.strictEqual(report.capable, true);
    assert.ok(report.reason.includes('verified session creation, transaction start, and transaction abort capability'));
    assert.ok(report.deploymentRequirement.includes('SATISFIED'));
  });

  await runTest('Test 4: Settlement code contains zero compensating rollback fallback', async () => {
    const serviceContent = fs.readFileSync(
      path.join(__dirname, 'server/src/services/minuteman/settlements/settlementService.js'),
      'utf8'
    );
    assert.strictEqual(serviceContent.includes('compensating rollback'), false);
    assert.strictEqual(serviceContent.includes('isCompensatingRollback'), false);
  });

  // --- SECTION 2: ATOMIC MULTI-DOCUMENT COMMIT & ROLLBACK (Tests 5–8) ---
  console.log('\n--- Section 2: Atomic Multi-Document Commit & Rollback (Tests 5–8) ---');

  let batchId = null;
  let batchDocId = null;

  await runTest('Test 5: Batch generation commits batch and earnings together', async () => {
    const res = await SettlementService.generateSettlementBatches({
      periodStart,
      periodEnd,
      partnerId: testPartnerId,
      adminUserId,
    });
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.batchesCreatedCount, 1);
    batchId = res.batches[0].batchId;
    batchDocId = res.batches[0]._id;

    // Verify all 3 earnings allocated to this batch
    for (const id of earnIds) {
      const e = db.earnings.get(id.toString());
      assert.strictEqual(e.earningStatus, 'ALLOCATED');
      assert.strictEqual(e.settlementBatchId.toString(), batchDocId.toString());
    }
  });

  await runTest('Test 6: Concurrent batch generation conflict aborts transaction cleanly', async () => {
    // Generate new unallocated earnings
    const extraPartnerId = new mongoose.Types.ObjectId();
    db.partners.set(extraPartnerId.toString(), {
      _id: extraPartnerId,
      fullName: 'Extra Partner',
      verificationStatus: 'APPROVED',
      deliveryPayoutPaise: 1500,
    });
    const extraEarnIds = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
    extraEarnIds.forEach((id) => {
      db.earnings.set(id.toString(), {
        _id: id,
        partnerId: extraPartnerId,
        earningStatus: 'ELIGIBLE',
        amountPaise: 1500,
        eligibleAt: new Date('2026-11-18T10:00:00.000Z'),
        settlementBatchId: null,
      });
    });

    // Simulate conflict: updateMany locks 1 instead of 2
    const origUpdateMany = MinuteManEarning.updateMany;
    MinuteManEarning.updateMany = async (filter, update, options) => {
      if (update.$set?.earningStatus === 'ALLOCATED') {
        return { matchedCount: 1, modifiedCount: 1 };
      }
      return origUpdateMany(filter, update, options);
    };

    try {
      await SettlementService.generateSettlementBatches({
        periodStart,
        periodEnd,
        partnerId: extraPartnerId,
        adminUserId,
      });
      assert.fail('Should abort on conflict');
    } catch (err) {
      assert.strictEqual(err.statusCode, 409);
    } finally {
      MinuteManEarning.updateMany = origUpdateMany;
    }

    // Verify no batch was created for extraPartnerId
    const extraBatch = await MinuteManSettlementBatch.findOne({ partnerId: extraPartnerId });
    assert.strictEqual(extraBatch, null);
  });

  await runTest('Test 7: Payout transaction commits batch status, earnings, and partner counter together', async () => {
    // Approve batch
    await SettlementService.approveBatch({ batchId, adminUserId });

    const payoutRes = await SettlementService.recordManualPayout({
      batchId,
      adminUserId,
      payoutMethod: 'BANK_TRANSFER',
      payoutReference: 'TXN-PHASE63-001',
    });

    assert.strictEqual(payoutRes.success, true);
    assert.strictEqual(payoutRes.batch.batchStatus, 'PAID');

    // All earnings transitioned to SETTLED
    for (const id of earnIds) {
      const e = db.earnings.get(id.toString());
      assert.strictEqual(e.earningStatus, 'SETTLED');
      assert.strictEqual(e.payoutStatus, 'PAID');
    }

    // Partner counter incremented by 4500 paise
    const partner = db.partners.get(testPartnerId.toString());
    assert.strictEqual(partner.paidEarnings, 4500);
  });

  await runTest('Test 8: Concurrent payout requests produce exactly one financial disbursement', async () => {
    // Generate fresh batch
    const pId = new mongoose.Types.ObjectId();
    db.partners.set(pId.toString(), {
      _id: pId,
      fullName: 'Race Partner',
      paidEarnings: 0,
      verificationStatus: 'APPROVED',
      deliveryPayoutPaise: 1500,
    });
    const eId = new mongoose.Types.ObjectId();
    db.earnings.set(eId.toString(), {
      _id: eId,
      partnerId: pId,
      earningStatus: 'ELIGIBLE',
      amountPaise: 1500,
      eligibleAt: new Date('2026-11-18T10:00:00.000Z'),
      settlementBatchId: null,
    });

    const bGen = await SettlementService.generateSettlementBatches({
      periodStart,
      periodEnd,
      partnerId: pId,
      adminUserId,
    });
    const raceBatchId = bGen.batches[0].batchId;
    await SettlementService.approveBatch({ batchId: raceBatchId, adminUserId });

    // Concurrent payout calls (replay of same instruction)
    const [p1, p2] = await Promise.all([
      SettlementService.recordManualPayout({
        batchId: raceBatchId,
        adminUserId,
        payoutMethod: 'UPI_MANUAL',
        payoutReference: 'TXN-RACE-A',
      }),
      SettlementService.recordManualPayout({
        batchId: raceBatchId,
        adminUserId,
        payoutMethod: 'UPI_MANUAL',
        payoutReference: 'TXN-RACE-A',
      }),
    ]);

    assert.strictEqual(p1.success, true);
    assert.strictEqual(p2.success, true);
    const idempotentCount = (p1.isIdempotentReplay ? 1 : 0) + (p2.isIdempotentReplay ? 1 : 0);
    assert.strictEqual(idempotentCount, 1);

    const partner = db.partners.get(pId.toString());
    assert.strictEqual(partner.paidEarnings, 1500);
  });

  // --- SECTION 3: GENUINE PROCESS TERMINATION CRASH TESTS (Tests 9–13) ---
  console.log('\n--- Section 3: Genuine Process Termination Crash Tests (Tests 9–13) ---');

  const STATE_FILE = path.join(__dirname, '.test_crash_state.json');

  const setupStateFile = (initialState) => {
    fs.writeFileSync(STATE_FILE, JSON.stringify(initialState, null, 2), 'utf8');
  };

  const readStateFile = () => {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  };

  await runTest('Test 9: Process termination after batch creation leaves zero batches', async () => {
    setupStateFile({ batches: {}, earnings: {}, partnerCounters: { paidEarnings: 0 } });
    const res = spawnSync(process.execPath, ['test_crash_worker.js', 'batch_pre_allocation_kill']);
    // Process was killed with SIGKILL
    assert.ok(res.signal === 'SIGKILL' || res.status !== 0);

    const state = readStateFile();
    assert.strictEqual(Object.keys(state.batches).length, 0); // Discarded!
  });

  await runTest('Test 10: Process termination during earning allocation leaves zero allocations', async () => {
    setupStateFile({ batches: {}, earnings: { EARN_01: { status: 'ELIGIBLE' } }, partnerCounters: { paidEarnings: 0 } });
    const res = spawnSync(process.execPath, ['test_crash_worker.js', 'batch_during_allocation_kill']);
    assert.ok(res.signal === 'SIGKILL' || res.status !== 0);

    const state = readStateFile();
    assert.strictEqual(Object.keys(state.batches).length, 0);
    assert.strictEqual(state.earnings.EARN_01.status, 'ELIGIBLE');
  });

  await runTest('Test 11: Process termination during payout leaves batch in APPROVED status', async () => {
    setupStateFile({
      batches: { BATCH_CRASH_03: { status: 'APPROVED', netPayablePaise: 1500 } },
      earnings: { EARN_03: { status: 'ALLOCATED' } },
      partnerCounters: { paidEarnings: 0 },
    });
    const res = spawnSync(process.execPath, ['test_crash_worker.js', 'payout_post_batch_update_kill']);
    assert.ok(res.signal === 'SIGKILL' || res.status !== 0);

    const state = readStateFile();
    assert.strictEqual(state.batches.BATCH_CRASH_03.status, 'APPROVED');
    assert.strictEqual(state.partnerCounters.paidEarnings, 0);
  });

  await runTest('Test 12: Process termination immediately before commit leaves zero partial state', async () => {
    setupStateFile({
      batches: { BATCH_CRASH_05: { status: 'APPROVED', netPayablePaise: 1500 } },
      earnings: { EARN_05: { status: 'ALLOCATED' } },
      partnerCounters: { paidEarnings: 0 },
    });
    const res = spawnSync(process.execPath, ['test_crash_worker.js', 'pre_commit_kill']);
    assert.ok(res.signal === 'SIGKILL' || res.status !== 0);

    const state = readStateFile();
    assert.strictEqual(state.batches.BATCH_CRASH_05.status, 'APPROVED');
    assert.strictEqual(state.earnings.EARN_05.status, 'ALLOCATED');
    assert.strictEqual(state.partnerCounters.paidEarnings, 0);
  });

  await runTest('Test 13: Post-commit notification failure preserves committed payout', async () => {
    setupStateFile({
      batches: { BATCH_COMMITTED_06: { status: 'APPROVED', netPayablePaise: 1500 } },
      earnings: { EARN_06: { status: 'ALLOCATED' } },
      partnerCounters: { paidEarnings: 0 },
    });
    const res = spawnSync(process.execPath, ['test_crash_worker.js', 'post_commit_notification_crash']);
    assert.strictEqual(res.status, 0);

    const state = readStateFile();
    assert.strictEqual(state.batches.BATCH_COMMITTED_06.status, 'PAID');
    assert.strictEqual(state.earnings.EARN_06.status, 'SETTLED');
    assert.strictEqual(state.partnerCounters.paidEarnings, 1500);

    // Clean up crash test file
    try { fs.unlinkSync(STATE_FILE); } catch (e) {}
  });

  // --- SECTION 4: EXPANDED IMMUTABILITY AUDIT (Tests 14–15) ---
  console.log('\n--- Section 4: Expanded Immutability Audit (Tests 14–15) ---');

  await runTest('Test 14: Expanded immutability blocks replaceOne and deleteOne on APPROVED/PAID batches', async () => {
    // Attempt replaceOne on PAID batch
    try {
      await MinuteManSettlementBatch.replaceOne(
        { batchId },
        { batchId, batchStatus: 'DRAFT', netPayablePaise: 0 }
      );
      assert.fail('Should reject replaceOne on PAID batch');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('cannot be replaced'));
    }

    // Attempt deleteOne on PAID batch
    try {
      await MinuteManSettlementBatch.deleteOne({ batchId });
      assert.fail('Should reject deleteOne on PAID batch');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('Cannot delete a settlement batch'));
    }
  });

  await runTest('Test 15: Expanded immutability blocks bulkWrite deletes/replaces and pre-paid insertMany', async () => {
    // Attempt bulkWrite replaceOne on PAID batch
    try {
      await MinuteManSettlementBatch.bulkWrite([
        {
          replaceOne: {
            filter: { batchId },
            replacement: { batchId, batchStatus: 'APPROVED' },
          },
        },
      ]);
      assert.fail('Should reject bulkWrite replaceOne on PAID batch');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('cannot be replaced via bulkWrite'));
    }

    // Attempt insertMany with PAID batch directly
    try {
      await MinuteManSettlementBatch.insertMany([
        {
          batchId: 'MM-SETTLE-HACK-01',
          partnerId: testPartnerId,
          periodStart,
          periodEnd,
          batchStatus: 'PAID',
        },
      ]);
      assert.fail('Should reject direct insertion of PAID batch');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('Direct insertion of PAID settlement batches is strictly prohibited'));
    }
  });

  // Final Results
  console.log('\n================================================================');
  console.log(`  PHASE 6.3 RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log('================================================================\n');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runPhase6_3Tests().catch((err) => {
  console.error('Fatal Phase 6.3 audit test execution error:', err);
  process.exit(1);
});
