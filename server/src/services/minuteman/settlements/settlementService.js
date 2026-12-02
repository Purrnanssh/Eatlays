const crypto = require('crypto');
const mongoose = require('mongoose');
const MinuteManSettlementBatch = require('../../../models/minuteman/MinuteManSettlementBatch');
const MinuteManSettlementConfig = require('../../../models/minuteman/MinuteManSettlementConfig');
const MinuteManEarning = require('../../../models/minuteman/MinuteManEarning');
const MinuteManPartner = require('../../../models/minuteman/MinuteManPartner');
const MinuteManOrder = require('../../../models/minuteman/MinuteManOrder');
const MinuteManTxHealthCheck = require('../../../models/minuteman/MinuteManTxHealthCheck');
const SettlementStateMachine = require('./settlementStateMachine');
const SettlementPeriodHelper = require('./settlementPeriodHelper');
const socketService = require('../socketService');

/**
 * Central Service for Partner Weekly Settlements & Payout Workflow
 * Enforces integer paise arithmetic, database-level atomic allocation,
 * strict state machine transitions, and manual payout recording.
 */
class SettlementService {
  /**
   * 1. Active Capability Verification
   * Probes active database connection for real multi-document transaction readiness.
   * Performs real session creation, transaction start, harmless canary write inside transaction,
   * transaction abort, and verifies rollback cleanup.
   * Does NOT rely exclusively on readyState, hostname, or topology name.
   * Never modifies production financial records.
   *
   * @returns {Promise<Object>} Capability report
   */
  static async verifyTransactionCapability() {
    if (mongoose.connection.readyState !== 1) {
      return {
        capable: false,
        reason: `MongoDB connection is not in connected state (readyState !== 1)`,
        topology: 'DISCONNECTED',
        deploymentRequirement: 'MongoDB 4.0+ replica set or MongoDB Atlas cluster with active primary',
      };
    }

    if (typeof mongoose.startSession !== 'function') {
      return {
        capable: false,
        reason: 'mongoose.startSession is not a function in the active driver environment',
        topology: 'UNSUPPORTED',
        deploymentRequirement: 'MongoDB driver with session transaction support',
      };
    }

    let session = null;
    try {
      session = await mongoose.startSession();
    } catch (err) {
      return {
        capable: false,
        reason: `Session creation failed: ${err.message}`,
        topology: 'UNSUPPORTED',
        deploymentRequirement: 'MongoDB 4.0+ replica set or MongoDB Atlas cluster',
      };
    }

    const probeId = `probe_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    try {
      session.startTransaction();

      // Execute harmless database operation inside the transaction using the same session
      let canaryInserted = false;
      if (mongoose.connection?.db?.collection) {
        const collection = mongoose.connection.db.collection('_minuteman_tx_healthcheck');
        await collection.insertOne(
          { probeId, probeAt: new Date(), purpose: 'TRANSACTION_CAPABILITY_VERIFICATION' },
          { session }
        );
        canaryInserted = true;
      } else if (typeof MinuteManTxHealthCheck.create === 'function' && MinuteManTxHealthCheck.create !== mongoose.Model.create) {
        await MinuteManTxHealthCheck.create(
          [{ probeId, probeAt: new Date(), purpose: 'TRANSACTION_CAPABILITY_VERIFICATION' }],
          { session }
        );
        canaryInserted = true;
      }

      // Fail-closed: Must execute canary database operation. No fallback capable: true allowed.
      if (!canaryInserted) {
        await session.abortTransaction();
        await session.endSession();
        return {
          capable: false,
          reason: 'Canary database operation unavailable. Active driver or connection does not expose collection access.',
          topology: 'UNAVAILABLE',
          deploymentRequirement: 'MongoDB 4.0+ replica set or MongoDB Atlas cluster with active collection access',
        };
      }

      // Abort the transaction
      await session.abortTransaction();
      await session.endSession();
      session = null;

      // Verify cleanup: confirm that canary document does not persist
      let persisted = false;
      if (mongoose.connection?.db?.collection) {
        const check = await mongoose.connection.db
          .collection('_minuteman_tx_healthcheck')
          .findOne({ probeId });
        if (check) persisted = true;
      } else if (typeof MinuteManTxHealthCheck.findOne === 'function') {
        const check = await MinuteManTxHealthCheck.findOne({ probeId });
        if (check) persisted = true;
      }

      if (persisted) {
        try {
          if (mongoose.connection?.db?.collection) {
            await mongoose.connection.db
              .collection('_minuteman_tx_healthcheck')
              .deleteOne({ probeId });
          } else if (typeof MinuteManTxHealthCheck.deleteOne === 'function') {
            await MinuteManTxHealthCheck.deleteOne({ probeId });
          }
        } catch {}
        return {
          capable: false,
          reason: 'Canary document persisted after transaction abort. Transaction rollback is not enforced by deployment.',
          topology: 'UNRELIABLE_ROLLBACK',
          deploymentRequirement: 'MongoDB 4.0+ replica set or MongoDB Atlas cluster with enforced rollback',
        };
      }

      return {
        capable: true,
        reason: 'Active database connection verified session creation, transaction start, and transaction abort capability; canary operation executed inside transaction, transaction aborted, and zero persistent data verified.',
        topology: mongoose.connection.client?.topology?.description?.type || 'ReplicaSetWithPrimary',
        deploymentRequirement: 'SATISFIED: Active transaction-capable replica set or Atlas cluster',
        verifiedAt: new Date(),
      };
    } catch (err) {
      if (session) {
        try { await session.abortTransaction(); } catch {}
        try { await session.endSession(); } catch {}
      }
      return {
        capable: false,
        reason: `Transaction operation failed: ${err.message}. Transactions are only allowed on replica set members or mongos.`,
        topology: 'STANDALONE_OR_UNSUPPORTED',
        deploymentRequirement: 'MongoDB 4.0+ replica set (mongod --replSet) or MongoDB Atlas cluster',
        error: err.message,
      };
    }
  }

  /**
   * Check whether current MongoDB deployment supports multi-document transactions.
   */
  static async isTransactionSupported() {
    const report = await this.verifyTransactionCapability();
    return report.capable;
  }

  /**
   * Fail-Closed Database Transaction Executor for Financial Mutations.
   * Strictly requires a real transaction-capable MongoDB session (replica set or Atlas cluster).
   * Implements MongoDB driver transaction error handling:
   * - Retries commit on UnknownTransactionCommitResult while eligible.
   * - Retries entire transaction block on TransientTransactionError with backoff.
   * - Does NOT call abortTransaction if commitTransaction resulted in UnknownTransactionCommitResult.
   * - Fails closed with 503 TRANSACTION_SUPPORT_UNAVAILABLE if transactions are unsupported.
   *
   * @param {Function} workFn - async (session) => result
   * @param {Object} [options]
   * @param {number} [options.maxCommitRetries=5] - Maximum commit retries for UnknownTransactionCommitResult
   * @param {number} [options.maxTransientRetries=3] - Maximum retries for TransientTransactionError
   * @param {number} [options.retryBackoffMs=100] - Base delay between retries
   * @returns {Promise<any>}
   */
  static async executeInTransaction(
    workFn,
    { maxCommitRetries = 5, maxTransientRetries = 3, retryBackoffMs = 100 } = {}
  ) {
    if (mongoose.connection.readyState !== 1 || typeof mongoose.startSession !== 'function') {
      const err = new Error(
        'Transaction-capable MongoDB deployment is required: MongoDB connection is disconnected or session support is unavailable. Financial operations fail closed to protect accounting integrity.'
      );
      err.statusCode = 503;
      err.code = 'TRANSACTION_SUPPORT_UNAVAILABLE';
      throw err;
    }

    let session = null;
    try {
      session = await mongoose.startSession();
    } catch (sessionErr) {
      const err = new Error(
        `Transaction-capable MongoDB deployment is required: failed to start session (${sessionErr.message}). Financial mutations fail closed.`
      );
      err.statusCode = 503;
      err.code = 'TRANSACTION_SUPPORT_UNAVAILABLE';
      throw err;
    }

    const isTransientError = (err) => {
      if (!err) return false;
      if (typeof err.hasErrorLabel === 'function' && err.hasErrorLabel('TransientTransactionError')) {
        return true;
      }
      if (Array.isArray(err.errorLabels) && err.errorLabels.includes('TransientTransactionError')) {
        return true;
      }
      if (err.code === 112 || err.codeName === 'WriteConflict') {
        return true;
      }
      return false;
    };

    const isUnknownCommitResult = (err) => {
      if (!err) return false;
      if (typeof err.hasErrorLabel === 'function' && err.hasErrorLabel('UnknownTransactionCommitResult')) {
        return true;
      }
      if (Array.isArray(err.errorLabels) && err.errorLabels.includes('UnknownTransactionCommitResult')) {
        return true;
      }
      return false;
    };

    try {
      for (let transientAttempt = 1; transientAttempt <= maxTransientRetries; transientAttempt++) {
        try {
          session.startTransaction();
        } catch (txStartErr) {
          const err = new Error(
            `Transaction-capable MongoDB deployment is required: deployment topology does not support multi-document transactions (${txStartErr.message}). Multi-document transactions require a replica set or MongoDB Atlas cluster. Financial mutations fail closed.`
          );
          err.statusCode = 503;
          err.code = 'TRANSACTION_SUPPORT_UNAVAILABLE';
          throw err;
        }

        let result;
        try {
          result = await workFn(session);
        } catch (opErr) {
          try {
            await session.abortTransaction();
          } catch (abortErr) {
            console.error('Failed to abort transaction after operation error:', abortErr);
          }

          if (isTransientError(opErr) && transientAttempt < maxTransientRetries) {
            console.warn(
              `[SettlementService] TransientTransactionError during operation (attempt ${transientAttempt}/${maxTransientRetries}): ${opErr.message}. Retrying transaction...`
            );
            await new Promise((res) => setTimeout(res, retryBackoffMs * Math.pow(2, transientAttempt - 1)));
            continue;
          }
          throw opErr;
        }

        // Commit transaction with driver-compliant retry loop for UnknownTransactionCommitResult
        let commitAttempt = 0;
        let commitSucceeded = false;
        while (!commitSucceeded) {
          try {
            await session.commitTransaction();
            commitSucceeded = true;
          } catch (commitErr) {
            commitAttempt++;

            // Handle UnknownTransactionCommitResult
            if (isUnknownCommitResult(commitErr)) {
              if (commitAttempt < maxCommitRetries) {
                console.warn(
                  `[SettlementService] commitTransaction returned UnknownTransactionCommitResult (attempt ${commitAttempt}/${maxCommitRetries}): ${commitErr.message}. Retrying commit...`
                );
                await new Promise((res) => setTimeout(res, retryBackoffMs * commitAttempt));
                continue;
              }
              // Exhausted commit retries for UnknownTransactionCommitResult:
              // Do NOT call abortTransaction, because the commit might have succeeded on the server.
              const uncertainErr = new Error(
                `Transaction commit outcome is uncertain after ${commitAttempt} commit attempts: ${commitErr.message}. The transaction may have committed on the database.`
              );
              uncertainErr.statusCode = 500;
              uncertainErr.code = 'TRANSACTION_COMMIT_UNCERTAIN';
              uncertainErr.isUncertain = true;
              uncertainErr.originalError = commitErr;
              throw uncertainErr;
            }

            // Handle TransientTransactionError on commit (e.g. transient network failure or write conflict on commit)
            if (isTransientError(commitErr) && transientAttempt < maxTransientRetries) {
              console.warn(
                `[SettlementService] TransientTransactionError on commit (attempt ${transientAttempt}/${maxTransientRetries}): ${commitErr.message}. Retrying entire transaction...`
              );
              await new Promise((res) => setTimeout(res, retryBackoffMs * Math.pow(2, transientAttempt - 1)));
              break; // breaks out of commit loop to retry outer transient loop
            }

            // Non-retryable commit error: abort and throw
            try {
              await session.abortTransaction();
            } catch {}
            throw commitErr;
          }
        }

        if (commitSucceeded) {
          return result;
        }
      }
    } finally {
      try {
        await session.endSession();
      } catch (endErr) {
        console.error('Failed to end session:', endErr);
      }
    }
  }

  /**
   * 1b. Get or Initialize Weekly Settlement Configuration
   */
  static async getSettlementConfig() {
    let config = await MinuteManSettlementConfig.findOne({ configKey: 'DEFAULT_SETTLEMENT_CONFIG' });
    if (!config) {
      config = await MinuteManSettlementConfig.create({
        configKey: 'DEFAULT_SETTLEMENT_CONFIG',
        enabled: true,
        periodType: 'WEEKLY',
        timezone: 'Asia/Kolkata',
        periodStartDay: 1, // Monday
        periodStartTime: '00:00:00',
        periodEndDay: 0, // Sunday
        periodEndTime: '23:59:59',
        settlementGenerationEnabled: true,
        autoApproval: false,
        minimumSettlementPaise: 0,
      });
    }
    return config;
  }

  /**
   * 2. Update Weekly Settlement Configuration
   * Master Admin only.
   */
  static async updateSettlementConfig({ updates, adminUserId, reason = '' }) {
    if (!adminUserId) {
      const err = new Error('Unauthorized: Master Admin authorization required to update settlement config');
      err.statusCode = 403;
      throw err;
    }

    const config = await this.getSettlementConfig();

    const allowed = [
      'enabled',
      'timezone',
      'periodStartDay',
      'periodStartTime',
      'periodEndDay',
      'periodEndTime',
      'settlementGenerationEnabled',
      'minimumSettlementPaise',
    ];

    const scheduleKeys = [
      'periodStartDay',
      'periodStartTime',
      'periodEndDay',
      'periodEndTime',
      'timezone',
      'periodType',
    ];
    let scheduleChanged = false;
    for (const key of scheduleKeys) {
      if (updates[key] !== undefined && updates[key] !== config[key]) {
        scheduleChanged = true;
      }
    }

    const changes = {};
    for (const key of allowed) {
      if (updates[key] !== undefined) {
        changes[key] = { from: config[key], to: updates[key] };
        config[key] = updates[key];
      }
    }

    if (scheduleChanged) {
      // Modifying schedule boundaries invalidates previous confirmation
      config.isConfirmed = false;
      config.confirmedAt = null;
      config.confirmedBy = null;
    }

    config.updatedBy = adminUserId;
    if (!config.auditHistory) config.auditHistory = [];
    config.auditHistory.push({
      changedAt: new Date(),
      changedBy: adminUserId,
      changes,
      reason: String(reason).trim() || 'Weekly settlement configuration updated',
    });

    await config.save();

    return {
      success: true,
      config,
      message: 'Weekly settlement configuration updated successfully',
    };
  }

  /**
   * 2b. Confirm Weekly Settlement Configuration
   * Master Admin explicitly confirms weekly schedule boundaries before generation is allowed.
   */
  static async confirmSettlementConfig({ adminUserId, notes = '' }) {
    if (!adminUserId) {
      const err = new Error('Unauthorized: Master Admin authorization required to confirm settlement config');
      err.statusCode = 403;
      throw err;
    }

    const config = await this.getSettlementConfig();
    config.isConfirmed = true;
    config.confirmedAt = new Date();
    config.confirmedBy = adminUserId;
    config.confirmationNotes = String(notes || '').trim();

    if (!config.auditHistory) config.auditHistory = [];
    config.auditHistory.push({
      changedAt: new Date(),
      changedBy: adminUserId,
      changes: { isConfirmed: { from: false, to: true } },
      reason: notes ? `Settlement configuration confirmed: ${notes}` : 'Weekly settlement configuration explicitly confirmed by Master Admin',
    });

    await config.save();
    return {
      success: true,
      config,
      message: 'Weekly settlement configuration confirmed successfully by Master Admin',
    };
  }

  /**
   * 3. Generate Settlement Batches for a Weekly Period
   * Evaluates eligible earnings, builds immutable snapshots, and atomically allocates earnings.
   *
   * @param {Object} options
   * @param {Date|string} [options.periodStart]
   * @param {Date|string} [options.periodEnd]
   * @param {string|ObjectId} [options.partnerId] - Optional: generate for a specific partner
   * @param {string|ObjectId} options.adminUserId
   * @param {string} [options.initialStatus='PENDING_REVIEW']
   * @returns {Promise<Object>} Generation summary and list of created batches
   */
  static async generateSettlementBatches({
    periodStart = null,
    periodEnd = null,
    partnerId = null,
    adminUserId,
    initialStatus = 'PENDING_REVIEW',
  }) {
    if (!adminUserId) {
      const err = new Error('Unauthorized: Master Admin authorization required to generate settlement batches');
      err.statusCode = 403;
      throw err;
    }

    const config = await this.getSettlementConfig();
    if (!config.enabled || !config.settlementGenerationEnabled) {
      const err = new Error('Settlement batch generation is currently disabled in system configuration');
      err.statusCode = 400;
      throw err;
    }
    if (!config.isConfirmed) {
      const err = new Error('Weekly settlement schedule has not been explicitly confirmed by Master Admin. Please confirm the settlement configuration before generating batches.');
      err.statusCode = 400;
      throw err;
    }

    // Determine period boundaries
    let pStart, pEnd, pIdent;
    if (periodStart && periodEnd) {
      SettlementPeriodHelper.validatePeriodBoundaries(periodStart, periodEnd);
      pStart = new Date(periodStart);
      pEnd = new Date(periodEnd);
      pIdent = `${pStart.toISOString().slice(0, 10)}_to_${pEnd.toISOString().slice(0, 10)}`;
    } else {
      const window = SettlementPeriodHelper.getWeeklyPeriodWindow({ config });
      pStart = window.periodStart;
      pEnd = window.periodEnd;
      pIdent = window.periodIdentifier;
    }

    // Identify target partners
    let partners = [];
    if (partnerId) {
      const p = await MinuteManPartner.findById(partnerId);
      if (!p) {
        const err = new Error('Specified delivery partner not found');
        err.statusCode = 404;
        throw err;
      }
      partners = [p];
    } else {
      // All verified partners
      partners = await MinuteManPartner.find({
        verificationStatus: { $in: ['APPROVED', 'SUSPENDED'] },
      });
    }

    const createdBatches = [];
    const skippedPartners = [];

    for (const partner of partners) {
      // 1. Duplicate batch guard: Check if an active/paid batch already exists for this partner & period
      const existingBatch = await MinuteManSettlementBatch.findOne({
        partnerId: partner._id,
        periodStart: pStart,
        periodEnd: pEnd,
        batchStatus: { $nin: ['CANCELLED', 'REJECTED'] },
      });

      if (existingBatch) {
        if (partnerId) {
          // Explicit single-partner request: return descriptive error
          const err = new Error(
            `A settlement batch (${existingBatch.batchId}) already exists for this partner in period ${pIdent} (status: ${existingBatch.batchStatus})`
          );
          err.statusCode = 409;
          throw err;
        }
        skippedPartners.push({
          partnerId: partner._id,
          reason: `Batch already exists (${existingBatch.batchId})`,
        });
        continue;
      }

      // 2. Query eligible, unallocated earnings strictly within the period
      const eligibleEarnings = await MinuteManEarning.find({
        partnerId: partner._id,
        earningStatus: 'ELIGIBLE',
        settlementBatchId: null,
        eligibleAt: { $gte: pStart, $lte: pEnd },
      }).sort({ eligibleAt: 1 });

      if (!eligibleEarnings || eligibleEarnings.length === 0) {
        skippedPartners.push({
          partnerId: partner._id,
          reason: 'No eligible unallocated earnings found within period',
        });
        continue;
      }

      // 3. Financial calculations in integer paise
      const totalEligibleEarningsPaise = eligibleEarnings.reduce((sum, e) => {
        return sum + (Number(e.amountPaise || e.amount) || 0);
      }, 0);

      const netPayablePaise = totalEligibleEarningsPaise; // 0 adjustments at creation

      // 4. Generate unique human-readable batchId
      const dateStr = pStart.toISOString().slice(0, 10).replace(/-/g, '');
      const randSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
      const batchId = `MM-SETTLE-${dateStr}-${randSuffix}`;

      // 5. Build immutable earning snapshots
      const earningIds = eligibleEarnings.map((e) => e._id);
      const earningSnapshots = eligibleEarnings.map((e) => ({
        earningId: e._id,
        orderId: e.orderId,
        amountPaise: Number(e.amountPaise || e.amount),
        deliveredAt: e.eligibleAt,
      }));

      // 6. Create settlement batch document and allocate earnings inside a MongoDB session transaction
      const batch = await this.executeInTransaction(async (session) => {
        const sessionOpt = { session };
        const batchDocData = {
          batchId,
          partnerId: partner._id,
          periodStart: pStart,
          periodEnd: pEnd,
          periodIdentifier: pIdent,
          currency: 'INR',
          totalEligibleEarningsPaise,
          adjustmentsPaise: 0,
          netPayablePaise,
          earningCount: eligibleEarnings.length,
          earningIds,
          earningSnapshots,
          batchStatus: initialStatus,
          generatedAt: new Date(),
          generatedBy: adminUserId,
          auditHistory: [{
            action: 'BATCH_GENERATED',
            previousStatus: '',
            newStatus: initialStatus,
            timestamp: new Date(),
            actorId: adminUserId,
            actorRole: 'ADMIN',
            reason: `Generated weekly settlement batch for period ${pIdent}. ${eligibleEarnings.length} eligible deliveries totaling ₹${(netPayablePaise / 100).toFixed(2)}.`,
          }],
        };

        const res = await MinuteManSettlementBatch.create([batchDocData], sessionOpt);
        const createdBatch = Array.isArray(res) ? res[0] : res;

        // 7. Atomic Concurrency Allocation inside the same session:
        const allocationResult = await MinuteManEarning.updateMany(
          {
            _id: { $in: earningIds },
            earningStatus: 'ELIGIBLE',
            settlementBatchId: null,
          },
          {
            $set: {
              earningStatus: 'ALLOCATED',
              settlementBatchId: createdBatch._id,
            },
          },
          sessionOpt
        );

        // Verify that all targeted earnings were successfully locked
        if (allocationResult.modifiedCount !== earningIds.length) {
          const conflictErr = new Error(
            `Concurrent allocation conflict: expected to lock ${earningIds.length} earnings, but locked ${allocationResult.modifiedCount}. Transaction aborted safely.`
          );
          conflictErr.statusCode = 409;
          throw conflictErr;
        }

        return createdBatch;
      });

      createdBatches.push(batch);

      // Emit real-time notification to partner strictly AFTER successful database commit
      try {
        socketService.sendToPartner(partner._id, 'settlement:generated', {
          batchId: batch.batchId,
          periodIdentifier: pIdent,
          netPayablePaise: batch.netPayablePaise,
          earningCount: batch.earningCount,
          status: batch.batchStatus,
        });
      } catch (notifyErr) {
        console.error('Socket notification error after batch generation commit:', notifyErr);
      }
    }

    return {
      success: true,
      period: { periodStart: pStart, periodEnd: pEnd, periodIdentifier: pIdent },
      batchesCreatedCount: createdBatches.length,
      batches: createdBatches,
      skippedCount: skippedPartners.length,
      skippedDetails: skippedPartners,
      message: `Successfully generated ${createdBatches.length} settlement batch(es) for period ${pIdent}`,
    };
  }

  /**
   * 4. Submit Batch for Review (DRAFT -> PENDING_REVIEW)
   */
  static async submitForReview({ batchId, adminUserId, notes = '' }) {
    const batch = await this._findBatch(batchId);
    SettlementStateMachine.assertValidTransition(batch.batchStatus, 'PENDING_REVIEW');

    const prev = batch.batchStatus;
    batch.batchStatus = 'PENDING_REVIEW';
    batch.reviewedAt = new Date();
    batch.reviewedBy = adminUserId;
    if (notes) batch.adminNotes = notes;

    batch.auditHistory.push({
      action: 'SUBMITTED_FOR_REVIEW',
      previousStatus: prev,
      newStatus: 'PENDING_REVIEW',
      timestamp: new Date(),
      actorId: adminUserId,
      actorRole: 'ADMIN',
      reason: notes || 'Batch submitted for Master Admin review',
    });

    await batch.save();
    return { success: true, batch, message: 'Batch submitted for review' };
  }

  /**
   * 5. Master Admin Approves Settlement Batch (PENDING_REVIEW -> APPROVED)
   */
  static async approveBatch({ batchId, adminUserId, notes = '' }) {
    if (!adminUserId) {
      const err = new Error('Unauthorized: Master Admin authorization required to approve settlement batch');
      err.statusCode = 403;
      throw err;
    }

    const batch = await this._findBatch(batchId);
    SettlementStateMachine.assertValidTransition(batch.batchStatus, 'APPROVED');

    const prev = batch.batchStatus;
    batch.batchStatus = 'APPROVED';
    batch.approvedAt = new Date();
    batch.approvedBy = adminUserId;
    if (notes) batch.adminNotes = notes;

    batch.auditHistory.push({
      action: 'BATCH_APPROVED',
      previousStatus: prev,
      newStatus: 'APPROVED',
      timestamp: new Date(),
      actorId: adminUserId,
      actorRole: 'ADMIN',
      reason: notes || 'Master Admin approved settlement batch for manual payout disbursement',
    });

    await batch.save();

    socketService.sendToPartner(batch.partnerId, 'settlement:approved', {
      batchId: batch.batchId,
      netPayablePaise: batch.netPayablePaise,
      status: 'APPROVED',
    });

    return {
      success: true,
      batch,
      message: `Settlement batch ${batch.batchId} approved successfully for ₹${(batch.netPayablePaise / 100).toFixed(2)}`,
    };
  }

  /**
   * 6. Master Admin Rejects Settlement Batch (PENDING_REVIEW -> REJECTED)
   * Safely releases allocated earnings back to ELIGIBLE.
   */
  static async rejectBatch({ batchId, adminUserId, reason }) {
    if (!adminUserId) {
      const err = new Error('Unauthorized: Master Admin authorization required to reject settlement batch');
      err.statusCode = 403;
      throw err;
    }
    if (!reason || !String(reason).trim()) {
      const err = new Error('A mandatory reason is required to reject a settlement batch');
      err.statusCode = 400;
      throw err;
    }

    const batch = await this._findBatch(batchId);
    SettlementStateMachine.assertValidTransition(batch.batchStatus, 'REJECTED');

    const prev = batch.batchStatus;
    batch.batchStatus = 'REJECTED';
    batch.rejectedAt = new Date();
    batch.rejectedBy = adminUserId;
    batch.rejectionReason = String(reason).trim();

    batch.auditHistory.push({
      action: 'BATCH_REJECTED',
      previousStatus: prev,
      newStatus: 'REJECTED',
      timestamp: new Date(),
      actorId: adminUserId,
      actorRole: 'ADMIN',
      reason: String(reason).trim(),
    });

    // Release allocated earnings back to ELIGIBLE pool
    await MinuteManEarning.updateMany(
      { settlementBatchId: batch._id, earningStatus: 'ALLOCATED' },
      { $set: { earningStatus: 'ELIGIBLE', settlementBatchId: null } }
    );

    await batch.save();

    socketService.sendToPartner(batch.partnerId, 'settlement:rejected', {
      batchId: batch.batchId,
      status: 'REJECTED',
      reason: batch.rejectionReason,
    });

    return {
      success: true,
      batch,
      message: `Settlement batch ${batch.batchId} rejected. Allocated earnings released back to eligible pool.`,
    };
  }

  /**
   * 7. Cancel Settlement Batch (DRAFT / PENDING_REVIEW / APPROVED -> CANCELLED)
   */
  static async cancelBatch({ batchId, adminUserId, reason = '' }) {
    if (!adminUserId) {
      const err = new Error('Unauthorized: Master Admin authorization required to cancel settlement batch');
      err.statusCode = 403;
      throw err;
    }

    const batch = await this._findBatch(batchId);
    if (batch.batchStatus === 'PAID') {
      const err = new Error('Cannot cancel an already paid settlement batch');
      err.statusCode = 400;
      throw err;
    }

    SettlementStateMachine.assertValidTransition(batch.batchStatus, 'CANCELLED');

    const prev = batch.batchStatus;
    batch.batchStatus = 'CANCELLED';
    batch.cancelledAt = new Date();
    batch.cancelledBy = adminUserId;
    batch.cancellationReason = String(reason).trim() || 'Settlement batch cancelled by Master Admin';

    batch.auditHistory.push({
      action: 'BATCH_CANCELLED',
      previousStatus: prev,
      newStatus: 'CANCELLED',
      timestamp: new Date(),
      actorId: adminUserId,
      actorRole: 'ADMIN',
      reason: batch.cancellationReason,
    });

    // Release allocated earnings
    await MinuteManEarning.updateMany(
      { settlementBatchId: batch._id, earningStatus: 'ALLOCATED' },
      { $set: { earningStatus: 'ELIGIBLE', settlementBatchId: null } }
    );

    await batch.save();

    return {
      success: true,
      batch,
      message: `Settlement batch ${batch.batchId} cancelled. Earnings released.`,
    };
  }

  /**
   * 8. Master Admin Records Manual Payout (APPROVED -> PAID)
   * Manual accounting workflow! Strictly NO automatic transfers, NO live money transfer APIs.
   *
   * @param {Object} options
   * @param {string} options.batchId
   * @param {string|ObjectId} options.adminUserId
   * @param {string} options.payoutMethod - BANK_TRANSFER, UPI_MANUAL, CASH_MANUAL, OTHER_MANUAL
   * @param {string} options.payoutReference - External transaction reference or cash receipt ID
   * @param {number} [options.amountPaise] - Must match batch.netPayablePaise exactly
   * @param {string} [options.adminNotes]
   * @returns {Promise<Object>} Settled batch and result
   */
  static async recordManualPayout({
    batchId,
    adminUserId,
    payoutMethod,
    payoutReference,
    amountPaise = null,
    adminNotes = '',
  }) {
    if (!adminUserId) {
      const err = new Error('Unauthorized: Master Admin authorization required to record payout');
      err.statusCode = 403;
      throw err;
    }

    // Validate payoutMethod upfront
    const validMethods = ['BANK_TRANSFER', 'UPI_MANUAL', 'CASH_MANUAL', 'OTHER_MANUAL'];
    if (!payoutMethod || !validMethods.includes(payoutMethod)) {
      const err = new Error(
        `Invalid payout method '${payoutMethod}'. Supported: ${validMethods.join(', ')}`
      );
      err.statusCode = 400;
      throw err;
    }

    // Validate payoutReference upfront
    const ref = String(payoutReference || '').trim();
    if (!ref) {
      const err = new Error(
        'A valid external transaction reference or cash voucher reference is required to record payout'
      );
      err.statusCode = 400;
      throw err;
    }

    // Validate amount format if supplied
    if (amountPaise !== null && amountPaise !== undefined) {
      if (typeof amountPaise !== 'number' || !Number.isInteger(amountPaise) || amountPaise < 0) {
        const err = new Error('Payout amount must be a positive integer in paise');
        err.statusCode = 400;
        throw err;
      }
    }

    const batch = await this._findBatch(batchId);

    // Idempotency: Strict identity check on already-paid batches
    if (batch.batchStatus === 'PAID') {
      // 1. Payout reference identity check
      if (batch.payoutReference !== ref) {
        const err = new Error(
          `Payout reference mismatch: batch ${batch.batchId} was already paid with reference '${batch.payoutReference}', received '${ref}'`
        );
        err.statusCode = 409;
        err.code = 'PAYOUT_REFERENCE_MISMATCH';
        throw err;
      }

      // 2. Payout method identity check
      if (batch.payoutMethod !== payoutMethod) {
        const err = new Error(
          `Payout method mismatch: batch ${batch.batchId} was already paid with method '${batch.payoutMethod}', received '${payoutMethod}'`
        );
        err.statusCode = 409;
        err.code = 'PAYOUT_METHOD_MISMATCH';
        throw err;
      }

      // 3. Payout amount identity check (if supplied)
      if (amountPaise !== null && amountPaise !== undefined && Number(amountPaise) !== batch.netPayablePaise) {
        const err = new Error(
          `Payout amount mismatch: batch ${batch.batchId} was paid for ₹${(batch.netPayablePaise / 100).toFixed(2)}, received ₹${(Number(amountPaise) / 100).toFixed(2)}`
        );
        err.statusCode = 409;
        err.code = 'PAYOUT_AMOUNT_MISMATCH';
        throw err;
      }

      return {
        success: true,
        isIdempotentReplay: true,
        batch,
        message: 'Settlement batch was already marked as PAID (idempotent replay)',
      };
    }

    // Must be in APPROVED status
    if (batch.batchStatus !== 'APPROVED') {
      const err = new Error(
        `Cannot record payout for batch in '${batch.batchStatus}' status. Batch must be APPROVED first.`
      );
      err.statusCode = 400;
      throw err;
    }

    // Validate amount if supplied
    if (amountPaise !== null && amountPaise !== undefined) {
      if (Number(amountPaise) !== batch.netPayablePaise) {
        const err = new Error(
          `Payout amount (₹${(amountPaise / 100).toFixed(2)}) does not match approved net payable amount (₹${(batch.netPayablePaise / 100).toFixed(2)})`
        );
        err.statusCode = 400;
        throw err;
      }
    }

    // Atomic conditional update and multi-document payout recording inside MongoDB session transaction
    const result = await this.executeInTransaction(async (session) => {
      const sessionOpt = { session };

      // 1. Conditionally transition batch from APPROVED to PAID (guards against racing calls)
      let updatedBatch = null;
      if (typeof MinuteManSettlementBatch.findOneAndUpdate === 'function') {
        updatedBatch = await MinuteManSettlementBatch.findOneAndUpdate(
          { _id: batch._id, batchStatus: 'APPROVED' },
          {
            $set: {
              batchStatus: 'PAID',
              paidAt: new Date(),
              paidBy: adminUserId,
              payoutMethod,
              payoutReference: ref,
              adminNotes: adminNotes || batch.adminNotes,
            },
            $push: {
              auditHistory: {
                action: 'PAYOUT_RECORDED',
                previousStatus: 'APPROVED',
                newStatus: 'PAID',
                timestamp: new Date(),
                actorId: adminUserId,
                actorRole: 'ADMIN',
                reason: `Manual payout of ₹${(batch.netPayablePaise / 100).toFixed(2)} recorded via ${payoutMethod} (Ref: ${ref})`,
                reference: ref,
              },
            },
          },
          { new: true, ...sessionOpt }
        );
      } else {
        const prev = batch.batchStatus;
        batch.batchStatus = 'PAID';
        batch.paidAt = new Date();
        batch.paidBy = adminUserId;
        batch.payoutMethod = payoutMethod;
        batch.payoutReference = ref;
        if (adminNotes) batch.adminNotes = adminNotes;

        batch.auditHistory.push({
          action: 'PAYOUT_RECORDED',
          previousStatus: prev,
          newStatus: 'PAID',
          timestamp: new Date(),
          actorId: adminUserId,
          actorRole: 'ADMIN',
          reason: `Manual payout of ₹${(batch.netPayablePaise / 100).toFixed(2)} recorded via ${payoutMethod} (Ref: ${ref})`,
          reference: ref,
        });

        await batch.save(sessionOpt);
        updatedBatch = batch;
      }

      if (!updatedBatch) {
        // Re-fetch current state to verify if another thread committed payout concurrently
        const current = await this._findBatch(batchId);
        if (current && current.batchStatus === 'PAID') {
          // Perform identical strict idempotency validation inside transaction race resolution
          if (current.payoutReference !== ref) {
            const err = new Error(
              `Payout reference mismatch: batch ${current.batchId} was already paid with reference '${current.payoutReference}', received '${ref}'`
            );
            err.statusCode = 409;
            err.code = 'PAYOUT_REFERENCE_MISMATCH';
            throw err;
          }
          if (current.payoutMethod !== payoutMethod) {
            const err = new Error(
              `Payout method mismatch: batch ${current.batchId} was already paid with method '${current.payoutMethod}', received '${payoutMethod}'`
            );
            err.statusCode = 409;
            err.code = 'PAYOUT_METHOD_MISMATCH';
            throw err;
          }
          if (amountPaise !== null && amountPaise !== undefined && Number(amountPaise) !== current.netPayablePaise) {
            const err = new Error(
              `Payout amount mismatch: batch ${current.batchId} was paid for ₹${(current.netPayablePaise / 100).toFixed(2)}, received ₹${(Number(amountPaise) / 100).toFixed(2)}`
            );
            err.statusCode = 409;
            err.code = 'PAYOUT_AMOUNT_MISMATCH';
            throw err;
          }

          return {
            isIdempotentReplay: true,
            batch: current,
          };
        }
        const err = new Error(
          `Failed to transition settlement batch: current status is '${current ? current.batchStatus : 'NOT_FOUND'}', expected 'APPROVED'`
        );
        err.statusCode = 409;
        throw err;
      }

      // 2. Transition all associated earnings from ALLOCATED to SETTLED inside the same session
      await MinuteManEarning.updateMany(
        { settlementBatchId: updatedBatch._id },
        {
          $set: {
            earningStatus: 'SETTLED',
            payoutStatus: 'PAID',
            settledAt: new Date(),
            payoutReference: ref,
          },
        },
        sessionOpt
      );

      // 3. Increment partner paid earnings stats inside the same session
      await MinuteManPartner.findByIdAndUpdate(
        updatedBatch.partnerId,
        {
          $inc: { paidEarnings: updatedBatch.netPayablePaise },
        },
        sessionOpt
      );

      return {
        isIdempotentReplay: false,
        batch: updatedBatch,
      };
    });

    if (result.isIdempotentReplay) {
      return {
        success: true,
        isIdempotentReplay: true,
        batch: result.batch,
        message: 'Settlement batch was already marked as PAID (idempotent replay)',
      };
    }

    // 4. Socket notification strictly AFTER database commit:
    try {
      socketService.sendToPartner(result.batch.partnerId, 'settlement:paid', {
        batchId: result.batch.batchId,
        netPayablePaise: result.batch.netPayablePaise,
        payoutMethod,
        payoutReference: ref,
        paidAt: result.batch.paidAt,
        status: 'PAID',
      });
    } catch (notifyErr) {
      console.error('Socket notification error after payout commit (payout remained committed):', notifyErr);
    }

    return {
      success: true,
      batch: result.batch,
      message: `Manual payout of ₹${(result.batch.netPayablePaise / 100).toFixed(2)} successfully recorded for batch ${result.batch.batchId}`,
    };
  }

  /**
   * 9. Get Settlement Batches (Paginated & Filterable)
   */
  static async getSettlementBatches({
    partnerId = null,
    status = null,
    page = 1,
    limit = 20,
    startDate = null,
    endDate = null,
  }) {
    const filter = {};
    if (partnerId) filter.partnerId = partnerId;
    if (status) filter.batchStatus = status;
    if (startDate || endDate) {
      filter.periodStart = {};
      if (startDate) filter.periodStart.$gte = new Date(startDate);
      if (endDate) filter.periodStart.$lte = new Date(endDate);
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [batches, total] = await Promise.all([
      MinuteManSettlementBatch.find(filter)
        .populate('partnerId', 'fullName studentId phone hostelId primaryBlockId deliveryPayoutPaise')
        .sort({ periodStart: -1, createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limitNum),
      MinuteManSettlementBatch.countDocuments(filter),
    ]);

    return {
      batches,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    };
  }

  /**
   * 10. Get Settlement Batch by ID with Authorization and Privacy Protection
   */
  static async getSettlementBatchById({ batchId, partnerId = null, isAdmin = false }) {
    const batch = await this._findBatch(batchId);

    // Partner ownership check
    if (!isAdmin && partnerId) {
      if (batch.partnerId.toString() !== partnerId.toString()) {
        const err = new Error('Unauthorized: You cannot access settlement records belonging to another partner');
        err.statusCode = 403;
        throw err;
      }
    }

    const populated = await MinuteManSettlementBatch.findById(batch._id)
      .populate('partnerId', 'fullName studentId phone hostelId primaryBlockId')
      .populate({
        path: 'earningIds',
        populate: {
          path: 'orderId',
          select: 'orderNumber orderStatus total createdAt deliveredAt', // Student sensitive fields stripped!
        },
      });

    return populated;
  }

  /**
   * Helper: Resolve batch by batchId or ObjectId
   */
  static async _findBatch(idOrBatchId) {
    let batch = null;
    if (mongoose.Types.ObjectId.isValid(idOrBatchId)) {
      batch = await MinuteManSettlementBatch.findById(idOrBatchId);
    }
    if (!batch && typeof idOrBatchId === 'string') {
      batch = await MinuteManSettlementBatch.findOne({ batchId: idOrBatchId });
    }
    if (!batch) {
      const err = new Error('Settlement batch not found');
      err.statusCode = 404;
      throw err;
    }
    return batch;
  }
}

module.exports = SettlementService;
