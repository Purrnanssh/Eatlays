const mongoose = require('mongoose');

const settlementAuditSchema = new mongoose.Schema({
  action: {
    type: String,
    required: true,
  },
  previousStatus: {
    type: String,
    default: '',
  },
  newStatus: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  actorRole: {
    type: String,
    default: 'SYSTEM',
  },
  reason: {
    type: String,
    default: '',
  },
  reference: {
    type: String,
    default: '',
  },
}, { _id: false });

const earningSnapshotSchema = new mongoose.Schema({
  earningId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManEarning',
    required: true,
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManOrder',
    required: true,
  },
  orderNumber: {
    type: String,
    default: '',
  },
  amountPaise: {
    type: Number,
    required: true,
    min: 0,
  },
  deliveredAt: {
    type: Date,
  },
}, { _id: false });

const minuteManSettlementBatchSchema = new mongoose.Schema({
  batchId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true,
  },
  partnerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManPartner',
    required: true,
    index: true,
  },
  periodStart: {
    type: Date,
    required: true,
    index: true,
  },
  periodEnd: {
    type: Date,
    required: true,
    index: true,
  },
  periodIdentifier: {
    type: String,
    trim: true,
    index: true,
  },
  currency: {
    type: String,
    default: 'INR',
    uppercase: true,
  },
  totalEligibleEarningsPaise: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'totalEligibleEarningsPaise must be an integer in paise',
    },
  },
  adjustmentsPaise: {
    type: Number,
    default: 0,
    validate: {
      validator: Number.isInteger,
      message: 'adjustmentsPaise must be an integer in paise',
    },
  },
  netPayablePaise: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'netPayablePaise must be an integer in paise',
    },
  },
  earningCount: {
    type: Number,
    required: true,
    min: 1,
    validate: {
      validator: Number.isInteger,
      message: 'earningCount must be an integer',
    },
  },
  earningIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManEarning',
  }],
  earningSnapshots: [earningSnapshotSchema],
  batchStatus: {
    type: String,
    enum: [
      'DRAFT',
      'PENDING_REVIEW',
      'APPROVED',
      'PAID',
      'REJECTED',
      'CANCELLED',
      'REQUIRES_REVIEW',
    ],
    default: 'PENDING_REVIEW',
    index: true,
  },
  generatedAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  generatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  reviewedAt: {
    type: Date,
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  approvedAt: {
    type: Date,
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  paidAt: {
    type: Date,
  },
  paidBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  rejectedAt: {
    type: Date,
  },
  rejectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  rejectionReason: {
    type: String,
    default: '',
  },
  cancelledAt: {
    type: Date,
  },
  cancelledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  cancellationReason: {
    type: String,
    default: '',
  },
  payoutMethod: {
    type: String,
    enum: ['', 'BANK_TRANSFER', 'UPI_MANUAL', 'CASH_MANUAL', 'OTHER_MANUAL'],
    default: '',
  },
  payoutReference: {
    type: String,
    default: '',
  },
  adminNotes: {
    type: String,
    default: '',
  },
  auditHistory: [settlementAuditSchema],
}, {
  timestamps: true,
});

minuteManSettlementBatchSchema.post('init', function () {
  this._originalStatus = this.batchStatus;
  this._originalNetPayable = this.netPayablePaise;
  this._originalEarningsCount = this.earningCount;
});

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

// 1. Document-level pre('save') immutability guard
minuteManSettlementBatchSchema.pre('save', function (next) {
  if (!this.isNew) {
    const isPaid = this._originalStatus === 'PAID' || (this.batchStatus === 'PAID' && typeof this.isModified === 'function' && !this.isModified('batchStatus'));
    // If batch was already PAID, strictly forbid modifying anything
    if (isPaid) {
      const err = new Error('Settlement batch is PAID and strictly immutable. Paid batches cannot be edited or reopened.');
      err.statusCode = 400;
      return next(err);
    }

    // If batch was already APPROVED or PAID, forbid modifying financial snapshots or net payable amount
    if (['APPROVED', 'PAID'].includes(this._originalStatus || this.batchStatus)) {
      const hasSnapshotsModified = typeof this.isModified === 'function' && (
        this.isModified('totalEligibleEarningsPaise') ||
        this.isModified('netPayablePaise') ||
        this.isModified('adjustmentsPaise') ||
        this.isModified('earningSnapshots') ||
        this.isModified('earningIds') ||
        this.isModified('earningCount') ||
        this.isModified('periodStart') ||
        this.isModified('periodEnd') ||
        this.isModified('periodIdentifier')
      );
      if (hasSnapshotsModified) {
        const err = new Error('Financial snapshots and payable amounts of an APPROVED settlement batch cannot be modified.');
        err.statusCode = 400;
        return next(err);
      }
    }
  }
  next();
});

// 2. Query-level immutability guards for findOneAndUpdate, updateOne, updateMany
minuteManSettlementBatchSchema.pre(['findOneAndUpdate', 'updateOne', 'updateMany'], async function (next) {
  try {
    const filter = this.getFilter() || {};
    const update = this.getUpdate() || {};

    // Sanctioned atomic transition: APPROVED -> PAID without modifying financial snapshots
    const isApprovedToPaidTransition =
      (filter.batchStatus === 'APPROVED' || filter.batchStatus?.$in?.includes?.('APPROVED')) &&
      update.$set?.batchStatus === 'PAID' &&
      !checkUpdateForProtectedFields(update);

    if (isApprovedToPaidTransition) {
      return next ? next() : undefined;
    }

    // Query targeted document(s) to verify immutability
    if (this.model && typeof this.model.find === 'function') {
      const docs = await this.model.find(filter).select('batchStatus');
      for (const doc of docs) {
        if (doc.batchStatus === 'PAID') {
          const err = new Error('Settlement batch is PAID and strictly immutable. Paid batches cannot be edited or reopened.');
          err.statusCode = 400;
          if (next) return next(err);
          throw err;
        }
        if (doc.batchStatus === 'APPROVED' && checkUpdateForProtectedFields(update)) {
          const err = new Error('Financial snapshots and payable amounts of an APPROVED settlement batch cannot be modified.');
          err.statusCode = 400;
          if (next) return next(err);
          throw err;
        }
      }
    }
    if (next) next();
  } catch (err) {
    if (next) next(err);
    else throw err;
  }
});

// 3. Query-level immutability guards for replaceOne and findOneAndReplace
minuteManSettlementBatchSchema.pre(['replaceOne', 'findOneAndReplace'], async function (next) {
  try {
    const filter = this.getFilter() || {};
    if (this.model && typeof this.model.find === 'function') {
      const docs = await this.model.find(filter).select('batchStatus');
      for (const doc of docs) {
        if (['APPROVED', 'PAID'].includes(doc.batchStatus)) {
          const err = new Error(`Settlement batch in '${doc.batchStatus}' status cannot be replaced. Approved and paid batches are immutable.`);
          err.statusCode = 400;
          if (next) return next(err);
          throw err;
        }
      }
    }
    if (next) next();
  } catch (err) {
    if (next) next(err);
    else throw err;
  }
});

// 4. Query-level immutability guards for deleteOne, deleteMany, findOneAndDelete
minuteManSettlementBatchSchema.pre(['deleteOne', 'deleteMany', 'findOneAndDelete'], async function (next) {
  try {
    const filter = this.getFilter() || {};
    if (this.model && typeof this.model.find === 'function') {
      const docs = await this.model.find(filter).select('batchStatus');
      for (const doc of docs) {
        if (['APPROVED', 'PAID'].includes(doc.batchStatus)) {
          const err = new Error(`Cannot delete a settlement batch in '${doc.batchStatus}' status. Approved and paid batches are immutable and permanent financial records.`);
          err.statusCode = 400;
          if (next) return next(err);
          throw err;
        }
      }
    }
    if (next) next();
  } catch (err) {
    if (next) next(err);
    else throw err;
  }
});

// 5. Pre-insertMany validation
minuteManSettlementBatchSchema.pre('insertMany', function (next, docs) {
  if (Array.isArray(docs)) {
    for (const doc of docs) {
      if (doc.batchStatus === 'PAID') {
        const err = new Error('Direct insertion of PAID settlement batches is strictly prohibited. Payouts must be recorded through authorized manual payout workflow.');
        err.statusCode = 400;
        return next(err);
      }
    }
  }
  next();
});

// 6. Static bulkWrite immutability guard
minuteManSettlementBatchSchema.statics.bulkWrite = async function (ops, options) {
  for (const op of ops) {
    const updateOp = op.updateOne || op.updateMany;
    const replaceOp = op.replaceOne;
    const deleteOp = op.deleteOne || op.deleteMany;

    if (updateOp) {
      const filter = updateOp.filter || {};
      const update = updateOp.update || {};
      const docs = await this.find(filter).select('batchStatus');
      for (const doc of docs) {
        if (doc.batchStatus === 'PAID') {
          const err = new Error('Settlement batch is PAID and strictly immutable. Paid batches cannot be edited or reopened.');
          err.statusCode = 400;
          throw err;
        }
        if (doc.batchStatus === 'APPROVED' && checkUpdateForProtectedFields(update)) {
          const err = new Error('Financial snapshots and payable amounts of an APPROVED settlement batch cannot be modified.');
          err.statusCode = 400;
          throw err;
        }
      }
    }

    if (replaceOp) {
      const filter = replaceOp.filter || {};
      const docs = await this.find(filter).select('batchStatus');
      for (const doc of docs) {
        if (['APPROVED', 'PAID'].includes(doc.batchStatus)) {
          const err = new Error(`Settlement batch in '${doc.batchStatus}' status cannot be replaced via bulkWrite. Approved and paid batches are immutable.`);
          err.statusCode = 400;
          throw err;
        }
      }
    }

    if (deleteOp) {
      const filter = deleteOp.filter || {};
      const docs = await this.find(filter).select('batchStatus');
      for (const doc of docs) {
        if (['APPROVED', 'PAID'].includes(doc.batchStatus)) {
          const err = new Error(`Cannot delete a settlement batch in '${doc.batchStatus}' status via bulkWrite. Approved and paid batches are immutable.`);
          err.statusCode = 400;
          throw err;
        }
      }
    }
  }
  return mongoose.Model.bulkWrite.call(this, ops, options);
};

// Database-level compound unique index to prevent duplicate batches for the same partner and period window
minuteManSettlementBatchSchema.index(
  { partnerId: 1, periodStart: 1, periodEnd: 1 },
  { unique: true }
);

minuteManSettlementBatchSchema.index({ partnerId: 1, batchStatus: 1 });

module.exports = mongoose.model('MinuteManSettlementBatch', minuteManSettlementBatchSchema);
