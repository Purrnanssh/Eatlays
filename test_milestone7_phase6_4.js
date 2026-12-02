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
const { getSettlementHealth } = require('./server/src/controllers/minuteman/settlementController');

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
    throw err;
  }
};

async function runPhase6_4Tests() {
  console.log('\n================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 7 PHASE 6.4 AUDIT TEST SUITE');
  console.log('  (MongoDB Atlas Transaction & Crash-Recovery Integration Verification)');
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

  // Advanced Mock Session supporting driver error labels and abort/commit hooks
  class MockSession {
    constructor() {
      this.inTransaction = false;
      this.stageOperations = [];
      this.commitHooks = [];
      this.abortHooks = [];
      this.commitAttempts = 0;
      this.abortCalls = 0;
    }
    startTransaction() {
      this.inTransaction = true;
      this.stageOperations = [];
    }
    async commitTransaction() {
      this.commitAttempts++;
      for (const hook of this.commitHooks) {
        await hook(this.commitAttempts);
      }
      this.inTransaction = false;
      this.stageOperations = [];
    }
    async abortTransaction() {
      this.abortCalls++;
      for (const hook of this.abortHooks) {
        await hook(this.abortCalls);
      }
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

  const createBatchDoc = (doc) => {
    const id = doc._id || new mongoose.Types.ObjectId();
    const item = {
      ...doc,
      _id: id,
      periodStart: doc.periodStart ? new Date(doc.periodStart) : undefined,
      periodEnd: doc.periodEnd ? new Date(doc.periodEnd) : undefined,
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
    db.batches.set(item._id.toString(), { ...item });
    return createBatchDoc(item);
  };

  // Helper to create driver error with labels
  function createDriverError(message, labels = []) {
    const err = new Error(message);
    err.errorLabels = labels;
    err.hasErrorLabel = (label) => labels.includes(label);
    return err;
  }

  // --- Seed Data Setup ---
  const adminUserId = new mongoose.Types.ObjectId();
  const testPartnerId = new mongoose.Types.ObjectId();

  db.partners.set(testPartnerId.toString(), {
    _id: testPartnerId,
    fullName: 'Atlas Integration Test Partner',
    studentId: 'STU_ATLAS_01',
    phone: '9876543100',
    verificationStatus: 'APPROVED',
    isOnline: true,
    deliveryPayoutPaise: 1500, // ₹15.00
    totalDeliveries: 0,
    totalEarnings: 0,
    paidEarnings: 0,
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

  // Ensure settlement config exists and is confirmed
  await SettlementService.confirmSettlementConfig({ adminUserId });

  // ====================================================================
  // SECTION 1: REAL TRANSACTION CAPABILITY PROBE (Tests 1–6)
  // ====================================================================
  console.log('--- Section 1: Real Transaction Capability Probe (Tests 1–6) ---');

  await runTest('Test 1: verifyTransactionCapability returns capable: false when connection disconnected', async () => {
    const origState = mongoose.connection.readyState;
    mongoose.connection.readyState = 0; // Disconnected
    try {
      const report = await SettlementService.verifyTransactionCapability();
      assert.strictEqual(report.capable, false);
      assert.strictEqual(report.topology, 'DISCONNECTED');
      assert.ok(report.reason.includes('not in connected state'));
    } finally {
      mongoose.connection.readyState = origState;
    }
  });

  await runTest('Test 2: verifyTransactionCapability fails closed when session creation fails', async () => {
    const origStartSession = mongoose.startSession;
    mongoose.startSession = async () => {
      throw new Error('ServerSelectionTimeoutError: No replica set primary available');
    };
    try {
      const report = await SettlementService.verifyTransactionCapability();
      assert.strictEqual(report.capable, false);
      assert.strictEqual(report.topology, 'UNSUPPORTED');
      assert.ok(report.reason.includes('Session creation failed'));
    } finally {
      mongoose.startSession = origStartSession;
    }
  });

  await runTest('Test 3: verifyTransactionCapability executes canary write, aborts, and confirms rollback', async () => {
    const report = await SettlementService.verifyTransactionCapability();
    assert.strictEqual(report.capable, true);
    assert.strictEqual(report.deploymentRequirement.includes('SATISFIED'), true);
    assert.ok(report.reason.includes('canary operation executed inside transaction, transaction aborted'));
    // Verify canary doc was rolled back and does not persist
    assert.strictEqual(db.canaryDocs.size, 0);
  });

  await runTest('Test 4: verifyTransactionCapability detects un-aborted canary write and fails closed', async () => {
    // Simulate broken driver/deployment where abort does NOT remove the canary write
    const origCreate = MinuteManTxHealthCheck.create;
    MinuteManTxHealthCheck.create = async (doc) => {
      const data = Array.isArray(doc) ? doc[0] : doc;
      const item = { ...data, _id: new mongoose.Types.ObjectId() };
      db.canaryDocs.set(item.probeId, item);
      // Intentionally omit session.stageRevert so write persists despite abort!
      return Array.isArray(doc) ? [item] : item;
    };

    try {
      const report = await SettlementService.verifyTransactionCapability();
      assert.strictEqual(report.capable, false);
      assert.strictEqual(report.topology, 'UNRELIABLE_ROLLBACK');
      assert.ok(report.reason.includes('Canary document persisted after transaction abort'));
    } finally {
      MinuteManTxHealthCheck.create = origCreate;
      db.canaryDocs.clear();
    }
  });

  await runTest('Test 5: verifyTransactionCapability leaves zero production records in earnings or batches', async () => {
    const beforeBatches = db.batches.size;
    const beforeEarnings = db.earnings.size;
    const beforePartners = db.partners.size;

    await SettlementService.verifyTransactionCapability();

    assert.strictEqual(db.batches.size, beforeBatches);
    assert.strictEqual(db.earnings.size, beforeEarnings);
    assert.strictEqual(db.partners.size, beforePartners);
    assert.strictEqual(db.canaryDocs.size, 0);
  });

  await runTest('Test 6: GET /api/minuteman/admin/settlements/health returns structured status', async () => {
    let statusCode = null;
    let jsonResult = null;
    const mockRes = {
      status: (code) => {
        statusCode = code;
        return { json: (data) => { jsonResult = data; } };
      },
    };

    await getSettlementHealth({}, mockRes);
    assert.strictEqual(statusCode, 200);
    assert.strictEqual(jsonResult.success, true);
    assert.strictEqual(jsonResult.capable, true);
    assert.ok(jsonResult.topology);
  });

  // ====================================================================
  // SECTION 2: UNCERTAIN COMMIT & DRIVER ERROR RETRIES (Tests 7–12)
  // ====================================================================
  console.log('\n--- Section 2: Uncertain Commit & Driver Error Retries (Tests 7–12) ---');

  await runTest('Test 7: UnknownTransactionCommitResult retries commit on same session until success', async () => {
    let commitAttemptsObserved = 0;
    const origStartSession = mongoose.startSession;

    mongoose.startSession = async () => {
      const sess = new MockSession();
      sess.commitHooks.push(async (attempt) => {
        commitAttemptsObserved = attempt;
        if (attempt === 1) {
          // First attempt: network timeout on commit
          throw createDriverError('Connection reset by peer during commitTransaction', [
            'UnknownTransactionCommitResult',
          ]);
        }
        // Second attempt: commit succeeds
      });
      return sess;
    };

    let executed = false;
    try {
      const res = await SettlementService.executeInTransaction(async (session) => {
        executed = true;
        return 'SUCCESS_COMMITTED';
      }, { retryBackoffMs: 10 });

      assert.strictEqual(res, 'SUCCESS_COMMITTED');
      assert.strictEqual(executed, true);
      assert.strictEqual(commitAttemptsObserved, 2, 'commitTransaction should have been retried exactly once');
    } finally {
      mongoose.startSession = origStartSession;
    }
  });

  await runTest('Test 8: Exhausted commit retries with UnknownTransactionCommitResult throws TRANSACTION_COMMIT_UNCERTAIN without calling abort', async () => {
    let abortCalled = false;
    const origStartSession = mongoose.startSession;

    mongoose.startSession = async () => {
      const sess = new MockSession();
      sess.commitHooks.push(async () => {
        throw createDriverError('ServerSelectionTimeout during commit', [
          'UnknownTransactionCommitResult',
        ]);
      });
      sess.abortHooks.push(async () => {
        abortCalled = true;
      });
      return sess;
    };

    try {
      await SettlementService.executeInTransaction(async () => 'OK', {
        maxCommitRetries: 3,
        retryBackoffMs: 5,
      });
      assert.fail('Should have thrown on exhausted commit retries');
    } catch (err) {
      assert.strictEqual(err.code, 'TRANSACTION_COMMIT_UNCERTAIN');
      assert.strictEqual(err.statusCode, 500);
      assert.strictEqual(err.isUncertain, true);
      assert.strictEqual(abortCalled, false, 'Driver spec: abortTransaction must NOT be called after UnknownTransactionCommitResult');
    } finally {
      mongoose.startSession = origStartSession;
    }
  });

  await runTest('Test 9: TransientTransactionError during workFn aborts attempt and retries transaction block', async () => {
    let executionAttempts = 0;
    let abortCalls = 0;
    const origStartSession = mongoose.startSession;

    mongoose.startSession = async () => {
      const sess = new MockSession();
      sess.abortHooks.push(async () => {
        abortCalls++;
      });
      return sess;
    };

    try {
      const res = await SettlementService.executeInTransaction(async () => {
        executionAttempts++;
        if (executionAttempts === 1) {
          throw createDriverError('Write conflict on batch document', ['TransientTransactionError']);
        }
        return 'TRANSIENT_RECOVERED';
      }, { maxTransientRetries: 3, retryBackoffMs: 5 });

      assert.strictEqual(res, 'TRANSIENT_RECOVERED');
      assert.strictEqual(executionAttempts, 2);
      assert.strictEqual(abortCalls, 1, 'Failed transient attempt should have aborted transaction before retry');
    } finally {
      mongoose.startSession = origStartSession;
    }
  });

  await runTest('Test 10: TransientTransactionError on commit aborts and retries transaction block', async () => {
    let executionAttempts = 0;
    const origStartSession = mongoose.startSession;

    mongoose.startSession = async () => {
      const sess = new MockSession();
      sess.commitHooks.push(async () => {
        if (executionAttempts === 1) {
          throw createDriverError('Transient network failure on commit', ['TransientTransactionError']);
        }
      });
      return sess;
    };

    try {
      const res = await SettlementService.executeInTransaction(async () => {
        executionAttempts++;
        return 'COMMIT_TRANSIENT_RECOVERED';
      }, { maxTransientRetries: 3, retryBackoffMs: 5 });

      assert.strictEqual(res, 'COMMIT_TRANSIENT_RECOVERED');
      assert.strictEqual(executionAttempts, 2);
    } finally {
      mongoose.startSession = origStartSession;
    }
  });

  await runTest('Test 11: Non-retryable error during workFn aborts transaction immediately without retry', async () => {
    let executionAttempts = 0;
    let abortCalls = 0;
    const origStartSession = mongoose.startSession;

    mongoose.startSession = async () => {
      const sess = new MockSession();
      sess.abortHooks.push(async () => { abortCalls++; });
      return sess;
    };

    try {
      await SettlementService.executeInTransaction(async () => {
        executionAttempts++;
        throw new Error('E11000 duplicate key error collection index');
      }, { maxTransientRetries: 3 });
      assert.fail('Should fail on non-retryable error');
    } catch (err) {
      assert.strictEqual(executionAttempts, 1);
      assert.strictEqual(abortCalls, 1);
      assert.ok(err.message.includes('duplicate key error'));
    } finally {
      mongoose.startSession = origStartSession;
    }
  });

  await runTest('Test 12: Non-retryable error on commit aborts transaction immediately without retry', async () => {
    let commitCalls = 0;
    let abortCalls = 0;
    const origStartSession = mongoose.startSession;

    mongoose.startSession = async () => {
      const sess = new MockSession();
      sess.commitHooks.push(async () => {
        commitCalls++;
        throw new Error('Transaction 1 has been aborted by server (NoSuchTransaction)');
      });
      sess.abortHooks.push(async () => { abortCalls++; });
      return sess;
    };

    try {
      await SettlementService.executeInTransaction(async () => 'OK', {
        maxCommitRetries: 3,
      });
      assert.fail('Should fail on non-retryable commit error');
    } catch (err) {
      assert.strictEqual(commitCalls, 1);
      assert.strictEqual(abortCalls, 1);
      assert.ok(err.message.includes('NoSuchTransaction'));
    } finally {
      mongoose.startSession = origStartSession;
    }
  });

  // ====================================================================
  // SECTION 3: PAYOUT RECORDING IDEMPOTENCY & UNCERTAIN COMMIT (Tests 13–15)
  // ====================================================================
  console.log('\n--- Section 3: Payout Recording Idempotency & Uncertain Commit (Tests 13–15) ---');

  // Generate and approve a clean batch for payout testing
  const genResult = await SettlementService.generateSettlementBatches({
    periodStart,
    periodEnd,
    partnerId: testPartnerId,
    adminUserId,
  });
  const auditBatch = genResult.batches[0];
  await SettlementService.approveBatch({ batchId: auditBatch.batchId, adminUserId });

  await runTest('Test 13: Client retry of recordManualPayout after uncertain commit returns isIdempotentReplay without duplicate disbursement', async () => {
    // 1. Initial payout succeeds
    const res1 = await SettlementService.recordManualPayout({
      batchId: auditBatch.batchId,
      adminUserId,
      payoutMethod: 'BANK_TRANSFER',
      payoutReference: 'TXN-UNCERTAIN-001',
    });
    assert.strictEqual(res1.success, true);
    assert.strictEqual(Boolean(res1.isIdempotentReplay), false);

    // 2. Client retries with exact matching reference (e.g. timeout recovery retry)
    const res2 = await SettlementService.recordManualPayout({
      batchId: auditBatch.batchId,
      adminUserId,
      payoutMethod: 'BANK_TRANSFER',
      payoutReference: 'TXN-UNCERTAIN-001',
    });
    assert.strictEqual(res2.success, true);
    assert.strictEqual(res2.isIdempotentReplay, true);
    assert.strictEqual(res2.batch.batchStatus, 'PAID');
  });

  await runTest('Test 14: Client retry of recordManualPayout does not increment partner paidEarnings twice', async () => {
    const partner = db.partners.get(testPartnerId.toString());
    // Initial payout was for 3 deliveries * 1500 = 4500 paise
    assert.strictEqual(partner.paidEarnings, 4500);

    // Third retry with matching reference
    await SettlementService.recordManualPayout({
      batchId: auditBatch.batchId,
      adminUserId,
      payoutMethod: 'BANK_TRANSFER',
      payoutReference: 'TXN-UNCERTAIN-001',
    });

    const partnerAfter = db.partners.get(testPartnerId.toString());
    assert.strictEqual(partnerAfter.paidEarnings, 4500, 'paidEarnings must NOT double-increment');
  });

  await runTest('Test 15: Client retry of recordManualPayout preserves settled earnings ledger without corruption', async () => {
    for (const id of earnIds) {
      const e = db.earnings.get(id.toString());
      assert.strictEqual(e.earningStatus, 'SETTLED');
      assert.strictEqual(e.payoutStatus, 'PAID');
      assert.strictEqual(e.payoutReference, 'TXN-UNCERTAIN-001');
    }
  });

  // ====================================================================
  // SECTION 4: FAIL-CLOSED FINANCIAL MUTATIONS (Tests 16–17)
  // ====================================================================
  console.log('\n--- Section 4: Fail-Closed Financial Mutations (Tests 16–17) ---');

  await runTest('Test 16: generateSettlementBatches fails closed with 503 TRANSACTION_SUPPORT_UNAVAILABLE when connection fails', async () => {
    const failPartnerId = new mongoose.Types.ObjectId();
    db.partners.set(failPartnerId.toString(), {
      _id: failPartnerId,
      fullName: 'Fail Closed Partner',
      verificationStatus: 'APPROVED',
      deliveryPayoutPaise: 1500,
    });
    const newPStart = new Date('2026-11-23T00:00:00.000Z');
    const newPEnd = new Date('2026-11-29T23:59:59.999Z');
    const newEarnId = new mongoose.Types.ObjectId();
    db.earnings.set(newEarnId.toString(), {
      _id: newEarnId,
      partnerId: failPartnerId,
      earningStatus: 'ELIGIBLE',
      amountPaise: 1500,
      eligibleAt: new Date('2026-11-25T10:00:00.000Z'),
      settlementBatchId: null,
    });

    const origState = mongoose.connection.readyState;
    mongoose.connection.readyState = 2; // Connecting (not connected)

    try {
      await SettlementService.generateSettlementBatches({
        periodStart: newPStart,
        periodEnd: newPEnd,
        partnerId: failPartnerId,
        adminUserId,
      });
      assert.fail('Should have failed closed with 503');
    } catch (err) {
      assert.strictEqual(err.statusCode, 503);
      assert.strictEqual(err.code, 'TRANSACTION_SUPPORT_UNAVAILABLE');
    } finally {
      mongoose.connection.readyState = origState;
    }
  });

  await runTest('Test 17: recordManualPayout fails closed with 503 TRANSACTION_SUPPORT_UNAVAILABLE when session cannot start', async () => {
    const origStartSession = mongoose.startSession;
    mongoose.startSession = async () => {
      throw new Error('Transaction numbers are only allowed on a replica set member or mongos');
    };

    // Create a new draft/approved batch
    const newBatchId = 'MM-SETTLE-FAILCLOSED-01';
    const draftBatch = createBatchDoc({
      batchId: newBatchId,
      partnerId: testPartnerId,
      periodStart,
      periodEnd,
      batchStatus: 'APPROVED',
      netPayablePaise: 1500,
      totalEligibleEarningsPaise: 1500,
      earningIds: [],
      earningSnapshots: [],
    });

    try {
      await SettlementService.recordManualPayout({
        batchId: newBatchId,
        adminUserId,
        payoutMethod: 'CASH_MANUAL',
        payoutReference: 'REF-FAILCLOSED',
      });
      assert.fail('Should have failed closed with 503');
    } catch (err) {
      assert.strictEqual(err.statusCode, 503);
      assert.strictEqual(err.code, 'TRANSACTION_SUPPORT_UNAVAILABLE');
      // Batch must remain APPROVED and NOT transition to PAID
      const batchCheck = db.batches.get(draftBatch._id.toString());
      assert.strictEqual(batchCheck.batchStatus, 'APPROVED');
    } finally {
      mongoose.startSession = origStartSession;
    }
  });

  console.log('\n================================================================');
  console.log(`  PHASE 6.4 RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log('================================================================\n');

  if (passedTests === totalTests) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runPhase6_4Tests().catch((err) => {
  console.error('Fatal test error in Phase 6.4:', err);
  process.exit(1);
});
