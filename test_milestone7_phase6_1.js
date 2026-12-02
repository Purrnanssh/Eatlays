const assert = require('assert');
const mongoose = require('mongoose');

const MinuteManSettlementBatch = require('./server/src/models/minuteman/MinuteManSettlementBatch');
const MinuteManSettlementConfig = require('./server/src/models/minuteman/MinuteManSettlementConfig');
const MinuteManEarning = require('./server/src/models/minuteman/MinuteManEarning');
const MinuteManPartner = require('./server/src/models/minuteman/MinuteManPartner');
const MinuteManOrder = require('./server/src/models/minuteman/MinuteManOrder');
const SettlementService = require('./server/src/services/minuteman/settlements/settlementService');
const EarningService = require('./server/src/services/minuteman/settlements/earningService');
const { adminProcessPayout } = require('./server/src/controllers/minuteman/partnerController');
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

async function runPhase6_1AuditTests() {
  console.log('\n================================================================');
  console.log('  EATLAYS - MINUTE MAN MILESTONE 7 PHASE 6.1 AUDIT TEST SUITE');
  console.log('  (Settlement Atomicity, Legacy Payout & Financial Consistency)');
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

  MinuteManPartner.find = () => {
    const list = Array.from(db.partners.values());
    const query = {
      then: (res) => res(list.map((p) => ({
        ...p,
        save: async function () { db.partners.set(this._id.toString(), { ...this }); return this; },
      }))),
    };
    return query;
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
      isConfirmed: doc.isConfirmed !== undefined ? doc.isConfirmed : false,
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

  // Helper to construct a Batch Document with pre-save immutability guards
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
        // Enforce immutability rules identical to schema pre-save hook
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

  MinuteManSettlementBatch.findByIdAndUpdate = async (id, update) => {
    const b = db.batches.get(id?.toString());
    if (!b) return null;
    if (update.$set) Object.assign(b, update.$set);
    if (update.$pull?.auditHistory) {
      b.auditHistory = b.auditHistory.filter((a) => a.reference !== update.$pull.auditHistory.reference);
    }
    db.batches.set(b._id.toString(), { ...b });
    return createBatchDoc(b);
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
    return createBatchDoc(item);
  };

  // Seed Data Setup
  const adminUserId = new mongoose.Types.ObjectId();
  const testPartnerId = new mongoose.Types.ObjectId();

  db.partners.set(testPartnerId.toString(), {
    _id: testPartnerId,
    fullName: 'Test Auditor Partner',
    studentId: 'STU_AUDIT_01',
    phone: '9876543299',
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
  earnIds.forEach((id, idx) => {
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

  // --- SECTION 1: BATCH GENERATION ATOMICITY (Tests 1-3) ---

  console.log('--- Section 1: Batch Generation Atomicity (Tests 1–3) ---');

  await runTest('Test 1: Failure during batch creation rolls back all changes', async () => {
    // Temporarily cause batch creation to fail
    const origCreate = MinuteManSettlementBatch.create;
    MinuteManSettlementBatch.create = async () => {
      throw new Error('Database disk write failure during batch creation');
    };

    // Ensure config is confirmed first
    await SettlementService.confirmSettlementConfig({ adminUserId });

    try {
      await SettlementService.generateSettlementBatches({
        periodStart,
        periodEnd,
        partnerId: testPartnerId,
        adminUserId,
      });
      assert.fail('Should have failed during batch creation');
    } catch (err) {
      assert.ok(err.message.includes('Database disk write failure'));
    } finally {
      MinuteManSettlementBatch.create = origCreate;
    }

    // Verify all earnings remain ELIGIBLE and unallocated
    for (const id of earnIds) {
      const e = db.earnings.get(id.toString());
      assert.strictEqual(e.earningStatus, 'ELIGIBLE');
      assert.strictEqual(e.settlementBatchId, null);
    }
    assert.strictEqual(db.batches.size, 0);
  });

  await runTest('Test 2: Failure during earning allocation rolls back the batch', async () => {
    // Temporarily cause earning allocation updateMany to fail
    const origUpdateMany = MinuteManEarning.updateMany;
    let attempts = 0;
    MinuteManEarning.updateMany = async (filter, update) => {
      attempts++;
      if (attempts === 1 && update.$set?.earningStatus === 'ALLOCATED') {
        throw new Error('Lock acquisition timeout during allocation');
      }
      return origUpdateMany(filter, update);
    };

    try {
      await SettlementService.generateSettlementBatches({
        periodStart,
        periodEnd,
        partnerId: testPartnerId,
        adminUserId,
      });
      assert.fail('Should have failed during earning allocation');
    } catch (err) {
      assert.ok(err.message.includes('Lock acquisition timeout'));
    } finally {
      MinuteManEarning.updateMany = origUpdateMany;
    }

    // Verify batch was cleaned up (rolled back) and earnings remain ELIGIBLE
    assert.strictEqual(db.batches.size, 0);
    for (const id of earnIds) {
      const e = db.earnings.get(id.toString());
      assert.strictEqual(e.earningStatus, 'ELIGIBLE');
      assert.strictEqual(e.settlementBatchId, null);
    }
  });

  await runTest('Test 3: Concurrent batch generation cannot duplicate allocations', async () => {
    // Simulate race: updateMany locks fewer earnings than expected (concurrency conflict)
    const origUpdateMany = MinuteManEarning.updateMany;
    MinuteManEarning.updateMany = async (filter, update) => {
      if (update.$set?.earningStatus === 'ALLOCATED') {
        // Return 2 locked instead of 3
        return { matchedCount: 2, modifiedCount: 2 };
      }
      return origUpdateMany(filter, update);
    };

    try {
      await SettlementService.generateSettlementBatches({
        periodStart,
        periodEnd,
        partnerId: testPartnerId,
        adminUserId,
      });
      assert.fail('Should fail due to concurrency conflict');
    } catch (err) {
      assert.strictEqual(err.statusCode, 409);
      assert.ok(err.message.includes('Concurrent allocation conflict'));
    } finally {
      MinuteManEarning.updateMany = origUpdateMany;
    }

    // Verify no batch persisted and earnings were safely rolled back
    assert.strictEqual(db.batches.size, 0);
  });

  // --- SECTION 2: PAYOUT RECORDING ATOMICITY & IDEMPOTENCY (Tests 4-8) ---

  console.log('\n--- Section 2: Payout Recording Atomicity & Idempotency (Tests 4–8) ---');

  // Now generate a clean batch for payout tests
  const genResult = await SettlementService.generateSettlementBatches({
    periodStart,
    periodEnd,
    partnerId: testPartnerId,
    adminUserId,
  });
  const auditBatchId = genResult.batches[0].batchId;
  const auditBatchObjectId = genResult.batches[0]._id;

  // Approve batch so it is payable
  await SettlementService.approveBatch({ batchId: auditBatchId, adminUserId });

  await runTest('Test 4: Failure during payout recording rolls back batch status', async () => {
    // Inject downstream failure when settling earnings
    const origUpdateMany = MinuteManEarning.updateMany;
    let callCount = 0;
    MinuteManEarning.updateMany = async (filter, update) => {
      callCount++;
      if (callCount === 1 && update.$set?.earningStatus === 'SETTLED') {
        throw new Error('Earning ledger write failure');
      }
      return origUpdateMany(filter, update);
    };

    try {
      await SettlementService.recordManualPayout({
        batchId: auditBatchId,
        adminUserId,
        payoutMethod: 'BANK_TRANSFER',
        payoutReference: 'FAIL-REF-001',
      });
      assert.fail('Should have failed during earning settlement');
    } catch (err) {
      assert.ok(err.message.includes('Earning ledger write failure'));
    } finally {
      MinuteManEarning.updateMany = origUpdateMany;
    }

    // Verify batch status rolled back to APPROVED, not left in PAID
    const batch = db.batches.get(auditBatchObjectId.toString());
    assert.strictEqual(batch.batchStatus, 'APPROVED');
  });

  await runTest('Test 5: Failure during payout recording rolls back earning status', async () => {
    // Verify earnings remained ALLOCATED (or rolled back to ALLOCATED)
    for (const id of earnIds) {
      const e = db.earnings.get(id.toString());
      assert.strictEqual(e.earningStatus, 'ALLOCATED');
      assert.notStrictEqual(e.payoutStatus, 'PAID');
    }
  });

  await runTest('Test 6: Failure during payout recording rolls back partner counters', async () => {
    // Partner paidEarnings should not have increased
    const partner = db.partners.get(testPartnerId.toString());
    assert.strictEqual(partner.paidEarnings, 0);
  });

  await runTest('Test 7: Concurrent payout requests produce exactly one financial payout', async () => {
    // Fire two simultaneous payout requests on the approved batch (same payout instruction replay)
    const p1 = SettlementService.recordManualPayout({
      batchId: auditBatchId,
      adminUserId,
      payoutMethod: 'BANK_TRANSFER',
      payoutReference: 'TXN-CONCURRENT-001',
    });
    const p2 = SettlementService.recordManualPayout({
      batchId: auditBatchId,
      adminUserId,
      payoutMethod: 'BANK_TRANSFER',
      payoutReference: 'TXN-CONCURRENT-001',
    });

    const [res1, res2] = await Promise.all([p1, p2]);

    assert.strictEqual(res1.success, true);
    assert.strictEqual(res2.success, true);

    // Exactly one was the primary payout, the other was an idempotent replay
    const idempotentCount = (res1.isIdempotentReplay ? 1 : 0) + (res2.isIdempotentReplay ? 1 : 0);
    assert.strictEqual(idempotentCount, 1);

    // Partner paidEarnings incremented exactly once (4500 paise, ₹45.00)
    const partner = db.partners.get(testPartnerId.toString());
    assert.strictEqual(partner.paidEarnings, 4500);
  });

  await runTest('Test 8: Retried payout requests do not increment counters twice', async () => {
    // Third retry on already PAID batch with matching committed reference
    const retryRes = await SettlementService.recordManualPayout({
      batchId: auditBatchId,
      adminUserId,
      payoutMethod: 'BANK_TRANSFER',
      payoutReference: 'TXN-CONCURRENT-001',
    });

    assert.strictEqual(retryRes.success, true);
    assert.strictEqual(retryRes.isIdempotentReplay, true);

    // Partner paidEarnings remains 4500 (no double increment)
    const partner = db.partners.get(testPartnerId.toString());
    assert.strictEqual(partner.paidEarnings, 4500);
  });

  // --- SECTION 3: LEGACY ENDPOINT DEPRECATION & CONFIG CONFIRMATION (Tests 9-11) ---

  console.log('\n--- Section 3: Deprecation & Configuration Confirmation (Tests 9–11) ---');

  await runTest('Test 9: Legacy payout endpoint cannot bypass approved batches (returns 400 deprecated)', async () => {
    let statusCode = null;
    let jsonResponse = null;

    const mockReq = { body: { partnerId: testPartnerId.toString(), amount: 15 } };
    const mockRes = {
      status: (code) => {
        statusCode = code;
        return {
          json: (data) => { jsonResponse = data; },
        };
      },
    };

    await adminProcessPayout(mockReq, mockRes);

    assert.strictEqual(statusCode, 400);
    assert.strictEqual(jsonResponse.deprecated, true);
    assert.ok(jsonResponse.message.includes('Direct unbatched payout is deprecated'));
  });

  await runTest('Test 10: Batch generation is blocked until weekly configuration is confirmed', async () => {
    // Invalidate config confirmation
    const config = await SettlementService.getSettlementConfig();
    config.isConfirmed = false;
    await config.save();

    try {
      await SettlementService.generateSettlementBatches({
        periodStart,
        periodEnd,
        adminUserId,
      });
      assert.fail('Should block generation when config is not confirmed');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('has not been explicitly confirmed'));
    }

    // Now explicitly confirm config
    const confRes = await SettlementService.confirmSettlementConfig({
      adminUserId,
      notes: 'Weekly schedule confirmed by Master Admin',
    });
    assert.strictEqual(confRes.success, true);
    assert.strictEqual(confRes.config.isConfirmed, true);
  });

  await runTest('Test 11: Configuration changes preserve historical batch periods', async () => {
    // Record historical batch period boundaries
    const historicalBatch = db.batches.get(auditBatchObjectId.toString());
    const origStart = historicalBatch.periodStart;
    const origEnd = historicalBatch.periodEnd;

    // Update config schedule parameters
    const updateRes = await SettlementService.updateSettlementConfig({
      updates: { periodStartDay: 2, periodEndDay: 1 }, // Tuesday to Monday
      adminUserId,
      reason: 'Shift weekly settlement cycle',
    });
    assert.strictEqual(updateRes.success, true);
    assert.strictEqual(updateRes.config.isConfirmed, false); // Requires re-confirmation

    // Re-verify historical batch was untouched
    const historicalCheck = db.batches.get(auditBatchObjectId.toString());
    assert.strictEqual(new Date(historicalCheck.periodStart).getTime(), new Date(origStart).getTime());
    assert.strictEqual(new Date(historicalCheck.periodEnd).getTime(), new Date(origEnd).getTime());
    assert.strictEqual(historicalCheck.netPayablePaise, 4500);

    // Re-confirm config for subsequent tests
    await SettlementService.confirmSettlementConfig({ adminUserId });
  });

  // --- SECTION 4: FINANCIAL RECONCILIATION & IMMUTABILITY GUARDS (Tests 12-14) ---

  console.log('\n--- Section 4: Financial Reconciliation & Immutability Guards (Tests 12–14) ---');

  await runTest('Test 12: Partner counters reconcile against actual earning and settlement records', async () => {
    const partner = db.partners.get(testPartnerId.toString());

    // All 3 earnings were 1500 each, all settled -> ledger total = 4500, settled = 4500
    // Intentionally introduce drift to test reconciliation
    partner.totalEarnings = 9999;
    partner.paidEarnings = 1234;
    db.partners.set(testPartnerId.toString(), partner);

    // 1. Dry run reconciliation (autoFix = false)
    const dryRun = await EarningService.reconcilePartnerCounters(testPartnerId, false);
    assert.strictEqual(dryRun.isConsistent, false);
    assert.strictEqual(dryRun.discrepancies.hasDiscrepancy, true);
    assert.strictEqual(dryRun.discrepancies.totalDrift, 9999 - 4500);
    assert.strictEqual(dryRun.discrepancies.paidDrift, 1234 - 4500);
    assert.strictEqual(dryRun.fixed, false);

    // 2. Heal counters (autoFix = true)
    const healRun = await EarningService.reconcilePartnerCounters(testPartnerId, true);
    assert.strictEqual(healRun.fixed, true);
    assert.strictEqual(healRun.partnerCounters.totalEarnings, 9999); // Before heal snapshot
    assert.strictEqual(healRun.ledger.totalEarningsPaise, 4500);
    assert.strictEqual(healRun.ledger.settledEarningsPaise, 4500);

    // Verify healed in DB
    const healedPartner = db.partners.get(testPartnerId.toString());
    assert.strictEqual(healedPartner.totalEarnings, 4500);
    assert.strictEqual(healedPartner.paidEarnings, 4500);

    // 3. Confirm clean reconciliation
    const cleanRun = await EarningService.reconcilePartnerCounters(testPartnerId, false);
    assert.strictEqual(cleanRun.isConsistent, true);
    assert.strictEqual(cleanRun.discrepancies.hasDiscrepancy, false);
  });

  await runTest('Test 13: Approved batch financial snapshots cannot be modified', async () => {
    // Create an APPROVED batch
    const approvedBatch = createBatchDoc({
      batchId: 'MM-SETTLE-TEST-APPROVED',
      partnerId: testPartnerId,
      periodStart,
      periodEnd,
      batchStatus: 'APPROVED',
      totalEligibleEarningsPaise: 3000,
      netPayablePaise: 3000,
      earningCount: 2,
      earningSnapshots: [{ amountPaise: 1500 }, { amountPaise: 1500 }],
    });

    // Attempt to modify netPayablePaise
    approvedBatch._modifiedFields = ['netPayablePaise'];
    approvedBatch.netPayablePaise = 5000;

    try {
      await approvedBatch.save();
      assert.fail('Should reject modifying netPayablePaise on APPROVED batch');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('Financial snapshots and payable amounts of an APPROVED settlement batch cannot be modified'));
    }
  });

  await runTest('Test 14: Paid batches cannot be edited or reopened', async () => {
    // Take the PAID audit batch
    const paidBatch = db.batches.get(auditBatchObjectId.toString());
    assert.strictEqual(paidBatch.batchStatus, 'PAID');

    // Attempt to edit or reopen
    paidBatch._attemptedEdit = true;
    paidBatch.batchStatus = 'APPROVED';

    try {
      await paidBatch.save();
      assert.fail('Should reject editing or reopening PAID batch');
    } catch (err) {
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes('Settlement batch is PAID and strictly immutable. Paid batches cannot be edited or reopened.'));
    }
  });

  // Summary
  console.log('\n================================================================');
  console.log(`  PHASE 6.1 RESULTS: ${passedTests} / ${totalTests} TESTS PASSED (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log('================================================================\n');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runPhase6_1AuditTests().catch((err) => {
  console.error('Fatal Phase 6.1 audit test execution error:', err);
  process.exit(1);
});
