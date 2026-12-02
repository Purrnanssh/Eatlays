const mongoose = require('mongoose');

const minuteManEarningAuditSchema = new mongoose.Schema({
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

const minuteManEarningSchema = new mongoose.Schema({
  partnerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManPartner',
    required: true,
    index: true,
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManOrder',
    required: true,
    unique: true, // Prevents duplicate earning entries for the same order
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'Earning amount must be an integer in paise',
    },
  },
  amountPaise: {
    type: Number,
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'amountPaise must be an integer in paise',
    },
  },
  currency: {
    type: String,
    default: 'INR',
    uppercase: true,
  },
  // Legacy status preserved for backward compatibility
  status: {
    type: String,
    enum: ['ACCRUED', 'APPROVED', 'PAID', 'CANCELLED'],
    default: 'ACCRUED',
  },
  // Canonical Phase 6 earning lifecycle status
  earningStatus: {
    type: String,
    enum: ['PENDING', 'ELIGIBLE', 'ON_HOLD', 'ALLOCATED', 'SETTLED', 'REVERSED'],
    default: 'ELIGIBLE',
    index: true,
  },
  payoutStatus: {
    type: String,
    enum: ['UNPAID', 'PROCESSING', 'PAID'],
    default: 'UNPAID',
    index: true,
  },
  settlementBatchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManSettlementBatch',
    default: null,
    index: true,
  },
  eligibleAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  settledAt: {
    type: Date,
    default: null,
  },
  holdReason: {
    type: String,
    default: '',
  },
  holdAt: {
    type: Date,
  },
  holdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  payoutReference: {
    type: String,
    default: '',
  },
  payoutDate: {
    type: Date,
  },
  adjustmentHistory: [{
    amount: Number,
    reason: String,
    adjustedAt: { type: Date, default: Date.now },
    adjustedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  }],
  auditHistory: [minuteManEarningAuditSchema],
}, {
  timestamps: true,
});

minuteManEarningSchema.pre('validate', function (next) {
  if (this.amountPaise === undefined && this.amount !== undefined) {
    this.amountPaise = this.amount;
  } else if (this.amount === undefined && this.amountPaise !== undefined) {
    this.amount = this.amountPaise;
  }
  next();
});

minuteManEarningSchema.pre('save', function (next) {
  if (this.amountPaise === undefined && this.amount !== undefined) {
    this.amountPaise = this.amount;
  }
  // Sync canonical earningStatus with legacy status
  if (this.earningStatus === 'SETTLED') {
    this.payoutStatus = 'PAID';
    this.status = 'PAID';
  } else if (this.earningStatus === 'ON_HOLD' || this.earningStatus === 'PENDING') {
    this.payoutStatus = 'UNPAID';
  } else if (this.earningStatus === 'ALLOCATED') {
    this.payoutStatus = 'PROCESSING';
  }
  next();
});

minuteManEarningSchema.index({ partnerId: 1, earningStatus: 1 });
minuteManEarningSchema.index({ partnerId: 1, payoutStatus: 1 });
minuteManEarningSchema.index({ eligibleAt: 1, earningStatus: 1 });

module.exports = mongoose.model('MinuteManEarning', minuteManEarningSchema);
