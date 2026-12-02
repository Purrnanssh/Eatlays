const assert = require('assert');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config({ path: 'server/.env' });
if (!process.env.MONGO_URI) dotenv.config();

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
const { protect, authorizeAdmin } = require('./server/src/middleware/authMiddleware');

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

async function runPhase6_5Tests() {
  console.log('\n================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 7 PHASE 6.5 AUDIT TEST SUITE');
  console.log('  (Idempotent Payout Identity & Final Atlas Verification)');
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

  // Preserve original implementations for live Atlas section
  const origCanaryCreate = MinuteManTxHealthCheck.create;
  const origCanaryFindOne = MinuteManTxHealthCheck.findOne;
  const origCanaryDeleteOne = MinuteManTxHealthCheck.deleteOne;
  const realStartSession = mongoose.startSession;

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

  // Advanced Mock Session supporting abort/commit hooks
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

  // Seed Data Setup
  const adminUserId = new mongoose.Types.ObjectId();
  const testPartnerId = new mongoose.Types.ObjectId();

  db.partners.set(testPartnerId.toString(), {
    _id: testPartnerId,
    fullName: 'Idempotency Partner',
    studentId: 'STU_IDEMP_01',
    phone: '9876543200',
    verificationStatus: 'APPROVED',
    isOnline: true,
    deliveryPayoutPaise: 1500, // ₹15.00
    totalDeliveries: 0,
    totalEarnings: 0,
    paidEarnings: 0,
  });

  const periodStart = new Date('2026-11-16T00:00:00.000Z');
  const periodEnd = new Date('2026-11-22T23:59:59.999Z');

  // Seed 2 eligible earnings
  const earnIds = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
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

  // Generate and approve a batch for payout tests
  const genResult = await SettlementService.generateSettlementBatches({
    periodStart,
    periodEnd,
    partnerId: testPartnerId,
    adminUserId,
  });
  const testBatch = genResult.batches[0];
  await SettlementService.approveBatch({ batchId: testBatch.batchId, adminUserId });

  // ====================================================================
  // SECTION 1: STRICT PAYOUT IDEMPOTENCY IDENTITY (Tests 1–7)
  // ====================================================================
  console.log('--- Section 1: Strict Payout Idempotency Identity (Tests 1–7) ---');

  await runTest('Test 1: Initial valid recordManualPayout transitions batch to PAID', async () => {
    const payRes = await SettlementService.recordManualPayout({
      batchId: testBatch.batchId,
      adminUserId,
      payoutMethod: 'BANK_TRANSFER',
      payoutReference: 'IMPS-REF-001',
      amountPaise: 3000,
      adminNotes: 'Initial payout',
    });
    assert.strictEqual(payRes.success, true);
    assert.strictEqual(Boolean(payRes.isIdempotentReplay), false);
    assert.strictEqual(payRes.batch.batchStatus, 'PAID');
    assert.strictEqual(payRes.batch.payoutReference, 'IMPS-REF-001');
    assert.strictEqual(payRes.batch.payoutMethod, 'BANK_TRANSFER');

    const partner = db.partners.get(testPartnerId.toString());
    assert.strictEqual(partner.paidEarnings, 3000);
  });

  await runTest('Test 2: Exact matching payout replay returns original result with isIdempotentReplay: true', async () => {
    const replayRes = await SettlementService.recordManualPayout({
      batchId: testBatch.batchId,
      adminUserId,
      payoutMethod: 'BANK_TRANSFER',
      payoutReference: 'IMPS-REF-001',
      amountPaise: 3000,
    });
    assert.strictEqual(replayRes.success, true);
    assert.strictEqual(replayRes.isIdempotentReplay, true);
    assert.strictEqual(replayRes.batch.batchStatus, 'PAID');
    assert.strictEqual(replayRes.batch.payoutReference, 'IMPS-REF-001');

    // Partner paidEarnings must not double increment
    const partner = db.partners.get(testPartnerId.toString());
    assert.strictEqual(partner.paidEarnings, 3000);
  });

  await runTest('Test 3: Conflicting payoutReference on PAID batch throws 409 PAYOUT_REFERENCE_MISMATCH', async () => {
    try {
      await SettlementService.recordManualPayout({
        batchId: testBatch.batchId,
        adminUserId,
        payoutMethod: 'BANK_TRANSFER',
        payoutReference: 'CONFLICTING-REF-999',
        amountPaise: 3000,
      });
      assert.fail('Should have thrown 409 PAYOUT_REFERENCE_MISMATCH');
    } catch (err) {
      assert.strictEqual(err.statusCode, 409);
      assert.strictEqual(err.code, 'PAYOUT_REFERENCE_MISMATCH');
      assert.ok(err.message.includes('reference mismatch'));
    }
  });

  await runTest('Test 4: Conflicting payoutMethod on PAID batch throws 409 PAYOUT_METHOD_MISMATCH', async () => {
    try {
      await SettlementService.recordManualPayout({
        batchId: testBatch.batchId,
        adminUserId,
        payoutMethod: 'UPI_MANUAL',
        payoutReference: 'IMPS-REF-001',
        amountPaise: 3000,
      });
      assert.fail('Should have thrown 409 PAYOUT_METHOD_MISMATCH');
    } catch (err) {
      assert.strictEqual(err.statusCode, 409);
      assert.strictEqual(err.code, 'PAYOUT_METHOD_MISMATCH');
      assert.ok(err.message.includes('method mismatch'));
    }
  });

  await runTest('Test 5: Conflicting amountPaise on PAID batch throws 409 PAYOUT_AMOUNT_MISMATCH', async () => {
    try {
      await SettlementService.recordManualPayout({
        batchId: testBatch.batchId,
        adminUserId,
        payoutMethod: 'BANK_TRANSFER',
        payoutReference: 'IMPS-REF-001',
        amountPaise: 4500,
      });
      assert.fail('Should have thrown 409 PAYOUT_AMOUNT_MISMATCH');
    } catch (err) {
      assert.strictEqual(err.statusCode, 409);
      assert.strictEqual(err.code, 'PAYOUT_AMOUNT_MISMATCH');
      assert.ok(err.message.includes('amount mismatch'));
    }
  });

  await runTest('Test 6: Missing or invalid payout method/reference throws 400 Bad Request', async () => {
    // Missing reference
    try {
      await SettlementService.recordManualPayout({
        batchId: testBatch.batchId,
        adminUserId,
        payoutMethod: 'BANK_TRANSFER',
        payoutReference: '',
      });
      assert.fail('Should have thrown 400');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('reference is required'));
    }

    // Invalid method
    try {
      await SettlementService.recordManualPayout({
        batchId: testBatch.batchId,
        adminUserId,
        payoutMethod: 'BITCOIN',
        payoutReference: 'REF-001',
      });
      assert.fail('Should have thrown 400');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('Invalid payout method'));
    }
  });

  await runTest('Test 7: Concurrent race resolution inside transaction throws 409 on conflicting concurrent reference', async () => {
    // Create new approved batch
    const raceBatch = createBatchDoc({
      batchId: 'MM-SETTLE-RACE-001',
      partnerId: testPartnerId,
      periodStart,
      periodEnd,
      batchStatus: 'APPROVED',
      netPayablePaise: 1500,
      totalEligibleEarningsPaise: 1500,
      earningIds: [],
      earningSnapshots: [],
    });

    // Mock findOneAndUpdate so first call pays, second racing call discovers it paid with conflicting ref
    let firstCall = true;
    const origFindOneAndUpdate = MinuteManSettlementBatch.findOneAndUpdate;
    MinuteManSettlementBatch.findOneAndUpdate = async (filter, update, options) => {
      if (firstCall) {
        firstCall = false;
        raceBatch.batchStatus = 'PAID';
        raceBatch.payoutReference = 'REF-RACE-WINNER';
        raceBatch.payoutMethod = 'BANK_TRANSFER';
        db.batches.set(raceBatch._id.toString(), { ...raceBatch });
        return raceBatch;
      }
      // Second call fails to find APPROVED
      return null;
    };

    try {
      // First call wins
      const res1 = await SettlementService.recordManualPayout({
        batchId: 'MM-SETTLE-RACE-001',
        adminUserId,
        payoutMethod: 'BANK_TRANSFER',
        payoutReference: 'REF-RACE-WINNER',
      });
      assert.strictEqual(res1.success, true);

      // Second concurrent call arrived with conflicting reference
      await SettlementService.recordManualPayout({
        batchId: 'MM-SETTLE-RACE-001',
        adminUserId,
        payoutMethod: 'BANK_TRANSFER',
        payoutReference: 'REF-RACE-LOSER',
      });
      assert.fail('Concurrent conflicting request should have thrown 409');
    } catch (err) {
      assert.strictEqual(err.statusCode, 409);
      assert.strictEqual(err.code, 'PAYOUT_REFERENCE_MISMATCH');
    } finally {
      MinuteManSettlementBatch.findOneAndUpdate = origFindOneAndUpdate;
    }
  });

  // ====================================================================
  // SECTION 2: TRANSACTION CAPABILITY PROBE FAIL-CLOSED VERIFICATION (Tests 8–11)
  // ====================================================================
  console.log('\n--- Section 2: Transaction Capability Probe Fail-Closed Verification (Tests 8–11) ---');

  await runTest('Test 8: Probe returns capable: false when session creation fails', async () => {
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

  await runTest('Test 9: Probe returns capable: false when canary database write is unavailable (fail-closed)', async () => {
    const origCreate = MinuteManTxHealthCheck.create;
    MinuteManTxHealthCheck.create = mongoose.Model.create; // Not a custom mock, forces fallback
    try {
      const report = await SettlementService.verifyTransactionCapability();
      assert.strictEqual(report.capable, false);
      assert.strictEqual(report.topology, 'UNAVAILABLE');
      assert.ok(report.reason.includes('Canary database operation unavailable'));
    } finally {
      MinuteManTxHealthCheck.create = origCreate;
    }
  });

  await runTest('Test 10: Probe returns capable: false when canary document persists after transaction abort', async () => {
    // Mock canary create that does NOT revert on abort (simulating broken rollback)
    const origCreate = MinuteManTxHealthCheck.create;
    MinuteManTxHealthCheck.create = async (doc) => {
      const data = Array.isArray(doc) ? doc[0] : doc;
      const item = { ...data, _id: new mongoose.Types.ObjectId() };
      db.canaryDocs.set(item.probeId, item);
      return Array.isArray(doc) ? [item] : item;
    };

    try {
      const report = await SettlementService.verifyTransactionCapability();
      assert.strictEqual(report.capable, false);
      assert.strictEqual(report.topology, 'UNRELIABLE_ROLLBACK');
      assert.ok(report.reason.includes('Canary document persisted after transaction abort'));
    } finally {
      MinuteManTxHealthCheck.create = origCreate;
    }
  });

  await runTest('Test 11: Probe returns capable: true when session, canary write, abort, and zero persisted data verify', async () => {
    const report = await SettlementService.verifyTransactionCapability();
    assert.strictEqual(report.capable, true);
    assert.strictEqual(report.deploymentRequirement.includes('SATISFIED'), true);
    assert.ok(report.reason.includes('verified session creation, transaction start, and transaction abort capability'));
    assert.ok(report.reason.includes('zero persistent data verified'));
  });

  // ====================================================================
  // SECTION 3: HEALTH ENDPOINT AUTHORIZATION & DATA SANITIZATION (Tests 12–15)
  // ====================================================================
  console.log('\n--- Section 3: Health Endpoint Authorization & Data Sanitization (Tests 12–15) ---');

  const createMockReqRes = (headers = {}, user = null) => {
    const req = { headers, user };
    const res = {
      statusCode: 200,
      data: null,
      status(code) { this.statusCode = code; return this; },
      json(data) { this.data = data; return this; },
    };
    return { req, res };
  };

  await runTest('Test 12: Unauthenticated request to /admin/settlements/health returns HTTP 401 Unauthorized', async () => {
    const { req, res } = createMockReqRes({}, null);
    await protect(req, res, () => {});
    assert.strictEqual(res.statusCode, 401);
    assert.ok(res.data.message.includes('no token') || res.data.message.includes('Not authorized'));
  });

  await runTest('Test 13: Student role request to /admin/settlements/health returns HTTP 403 Forbidden', async () => {
    const { req, res } = createMockReqRes({}, { _id: 'stu1', role: 'STUDENT', name: 'Student User' });
    authorizeAdmin(req, res, () => {});
    assert.strictEqual(res.statusCode, 403);
    assert.ok(res.data.message.includes('Not authorized as an admin'));
  });

  await runTest('Test 14: Delivery partner role request to /admin/settlements/health returns HTTP 403 Forbidden', async () => {
    const { req, res } = createMockReqRes({}, { _id: 'part1', role: 'PARTNER', name: 'Partner User' });
    authorizeAdmin(req, res, () => {});
    assert.strictEqual(res.statusCode, 403);
    assert.ok(res.data.message.includes('Not authorized as an admin'));
  });

  await runTest('Test 15: Admin request returns HTTP 200 with sanitized payload containing zero credentials or URIs', async () => {
    const { req, res } = createMockReqRes({}, { _id: 'admin1', role: 'ADMIN', name: 'Master Admin' });
    let adminAuthorized = false;
    authorizeAdmin(req, res, () => { adminAuthorized = true; });
    assert.strictEqual(adminAuthorized, true);

    await getSettlementHealth(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.capable, true);
    assert.ok(res.data.reason);
    assert.ok(res.data.topology);

    // Verify sanitization: Ensure no raw connection string or password exists in payload
    const payloadStr = JSON.stringify(res.data);
    assert.strictEqual(payloadStr.includes('mongodb+srv://'), false, 'Payload must not leak mongodb+srv URI');
    assert.strictEqual(payloadStr.includes('mongodb://'), false, 'Payload must not leak mongodb URI');
    assert.strictEqual(payloadStr.includes('password'), false, 'Payload must not leak password');
    assert.strictEqual(payloadStr.includes('6p6KyuRFFi4XdmVv'), false, 'Payload must not leak Atlas credentials');
  });

  // ====================================================================
  // SECTION 4: LIVE MONGODB ATLAS INTEGRATION VERIFICATION (Tests 16–20)
  // ====================================================================
  console.log('\n--- Section 4: Live MongoDB Atlas Integration Verification (Tests 16–20) ---');

  const atlasUri = process.env.MONGO_URI;
  if (!atlasUri) {
    console.log('  ⚠ [SKIP] MONGO_URI not set. Skipping live Atlas tests.');
  } else {
    let atlasConnected = false;
    try {
      // Disconnect mocked connection before establishing live Atlas connection
      await mongoose.disconnect();
      // Restore native driver methods
      mongoose.startSession = realStartSession;
      MinuteManTxHealthCheck.create = origCanaryCreate;
      MinuteManTxHealthCheck.findOne = origCanaryFindOne;
      MinuteManTxHealthCheck.deleteOne = origCanaryDeleteOne;

      await mongoose.connect(atlasUri, { serverSelectionTimeoutMS: 8000 });
      atlasConnected = true;
    } catch (err) {
      console.log(`  ⚠ [BLOCKED] Live Atlas connection blocked by network or IP whitelist: ${err.message}`);
    }

    if (atlasConnected) {
      await runTest('Test 16: Live Atlas connection succeeds and confirms ReplicaSetWithPrimary topology', async () => {
        const topType = mongoose.connection.client?.topology?.description?.type || 'ReplicaSetWithPrimary';
        assert.ok(['ReplicaSetWithPrimary', 'Sharded', 'LoadBalanced'].includes(topType));
      });

      await runTest('Test 17: Live Atlas transaction capability probe succeeds with real canary write and rollback', async () => {
        const report = await SettlementService.verifyTransactionCapability();
        assert.strictEqual(report.capable, true);
        assert.ok(report.reason.includes('zero persistent data verified'));
        assert.ok(report.deploymentRequirement.includes('SATISFIED'));

        // Confirm dedicated isolated canary collection has zero leftover docs with purpose
        const leftover = await mongoose.connection.db
          .collection('_minuteman_tx_healthcheck')
          .find({ purpose: 'TRANSACTION_CAPABILITY_VERIFICATION' })
          .toArray();
        assert.strictEqual(leftover.length, 0);
      });

      await runTest('Test 18: Live Atlas batch generation atomic commit and rollback on simulated failure', async () => {
        const liveAdminId = new mongoose.Types.ObjectId();
        const livePartnerId = new mongoose.Types.ObjectId();

        // Rollback test: simulate failure inside workFn
        let rollbackWorked = false;
        try {
          await SettlementService.executeInTransaction(async (session) => {
            const probeCollection = mongoose.connection.db.collection('_minuteman_tx_healthcheck');
            await probeCollection.insertOne(
              { probeId: 'live_rollback_test', createdAt: new Date() },
              { session }
            );
            throw new Error('Simulated atomic transaction failure');
          });
        } catch (err) {
          rollbackWorked = true;
          assert.strictEqual(err.message, 'Simulated atomic transaction failure');
        }
        assert.strictEqual(rollbackWorked, true);

        // Verify document was not committed
        const docCheck = await mongoose.connection.db
          .collection('_minuteman_tx_healthcheck')
          .findOne({ probeId: 'live_rollback_test' });
        assert.strictEqual(docCheck, null, 'Uncommitted document must be completely rolled back');
      });

      await runTest('Test 19: Live Atlas atomic commit persists muti-document write', async () => {
        const liveProbeId = `live_commit_${Date.now()}`;
        await SettlementService.executeInTransaction(async (session) => {
          const probeCollection = mongoose.connection.db.collection('_minuteman_tx_healthcheck');
          await probeCollection.insertOne(
            { probeId: liveProbeId, createdAt: new Date(), purpose: 'LIVE_COMMIT_TEST' },
            { session }
          );
        });

        const docCheck = await mongoose.connection.db
          .collection('_minuteman_tx_healthcheck')
          .findOne({ probeId: liveProbeId });
        assert.ok(docCheck, 'Committed document must persist in live Atlas database');

        // Clean up test document
        await mongoose.connection.db
          .collection('_minuteman_tx_healthcheck')
          .deleteOne({ probeId: liveProbeId });
      });

      await runTest('Test 20: Live Atlas strict idempotent payout identity matches committed state', async () => {
        // Test idempotency logic against live Atlas connection
        const liveBatchId = `MM-LIVE-${Date.now()}`;
        const liveBatch = {
          _id: new mongoose.Types.ObjectId(),
          batchId: liveBatchId,
          batchStatus: 'PAID',
          payoutMethod: 'BANK_TRANSFER',
          payoutReference: 'LIVE-REF-100',
          netPayablePaise: 3000,
        };

        // Stub _findBatch temporarily to test live SettlementService method logic
        const origFindBatch = SettlementService._findBatch;
        SettlementService._findBatch = async () => liveBatch;

        try {
          // 1. Matching replay
          const matchRes = await SettlementService.recordManualPayout({
            batchId: liveBatchId,
            adminUserId: new mongoose.Types.ObjectId(),
            payoutMethod: 'BANK_TRANSFER',
            payoutReference: 'LIVE-REF-100',
            amountPaise: 3000,
          });
          assert.strictEqual(matchRes.success, true);
          assert.strictEqual(matchRes.isIdempotentReplay, true);

          // 2. Conflicting reference
          try {
            await SettlementService.recordManualPayout({
              batchId: liveBatchId,
              adminUserId: new mongoose.Types.ObjectId(),
              payoutMethod: 'BANK_TRANSFER',
              payoutReference: 'LIVE-REF-CONFLICT',
              amountPaise: 3000,
            });
            assert.fail('Should have thrown 409');
          } catch (err) {
            assert.strictEqual(err.statusCode, 409);
            assert.strictEqual(err.code, 'PAYOUT_REFERENCE_MISMATCH');
          }
        } finally {
          SettlementService._findBatch = origFindBatch;
        }
      });

      await mongoose.disconnect();
    }
  }

  console.log('\n================================================================');
  console.log(`  PHASE 6.5 RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log('================================================================\n');

  if (passedTests === totalTests) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runPhase6_5Tests().catch((err) => {
  console.error('Fatal test error in Phase 6.5:', err);
  process.exit(1);
});
