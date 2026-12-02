const mongoose = require('mongoose');

const minuteManReconciliationSchema = new mongoose.Schema(
  {
    reconciliationId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    reconciliationType: {
      type: String,
      enum: ['GATEWAY_BATCH', 'PAYMENT_AUDIT', 'COLLECTION_AUDIT', 'REFUND_AUDIT'],
      default: 'GATEWAY_BATCH',
      index: true,
    },
    gatewayProvider: {
      type: String,
      enum: ['RAZORPAY', 'MOCK', 'OFFLINE_COLLECTION', 'NONE'],
      default: 'RAZORPAY',
    },
    periodStart: {
      type: Date,
      required: true,
    },
    periodEnd: {
      type: Date,
      required: true,
    },
    internalPaymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManPayment',
      default: null,
      index: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManOrder',
      default: null,
      index: true,
    },
    collectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManCollection',
      default: null,
      index: true,
    },
    gatewayPaymentId: {
      type: String,
      default: null,
      index: true,
    },
    gatewayOrderId: {
      type: String,
      default: null,
    },
    internalRefundId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManRefund',
      default: null,
    },
    gatewayRefundId: {
      type: String,
      default: null,
    },
    internalAmountPaise: {
      type: Number,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'internalAmountPaise must be an integer in paise',
      },
    },
    gatewayAmountPaise: {
      type: Number,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'gatewayAmountPaise must be an integer in paise',
      },
    },
    differencePaise: {
      type: Number,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'differencePaise must be an integer in paise',
      },
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    reconciliationStatus: {
      type: String,
      enum: [
        'MATCHED',
        'MISMATCH',
        'MISSING_INTERNAL_RECORD',
        'MISSING_GATEWAY_RECORD',
        'DUPLICATE_GATEWAY_TRANSACTION',
        'POST_CANCELLATION_CAPTURE',
        'REFUND_MISMATCH',
        'REQUIRES_REVIEW',
        'RESOLVED',
      ],
      default: 'MATCHED',
      index: true,
    },
    discrepancyType: {
      type: String,
      enum: [
        'NONE',
        'AMOUNT_MISMATCH',
        'CURRENCY_MISMATCH',
        'MISSING_INTERNAL_RECORD',
        'MISSING_GATEWAY_RECORD',
        'DUPLICATE_TRANSACTION',
        'POST_CANCELLATION_CAPTURE',
        'REFUND_MISMATCH',
        'COLLECTION_MISMATCH',
        'DISPUTED_COLLECTION',
        'UNVERIFIED_CAPTURE',
      ],
      default: 'NONE',
      index: true,
    },
    discrepancyDetails: {
      type: String,
      default: '',
    },
    resolutionNotes: {
      type: String,
      default: '',
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    statusHistory: [
      {
        status: String,
        previousStatus: String,
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        notes: String,
      },
    ],
    metadata: {
      type: mongoose.Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Display Virtuals
minuteManReconciliationSchema.virtual('internalAmountRupees').get(function () {
  return typeof this.internalAmountPaise === 'number' ? (this.internalAmountPaise / 100).toFixed(2) : '0.00';
});

minuteManReconciliationSchema.virtual('gatewayAmountRupees').get(function () {
  return typeof this.gatewayAmountPaise === 'number' ? (this.gatewayAmountPaise / 100).toFixed(2) : '0.00';
});

minuteManReconciliationSchema.virtual('differenceRupees').get(function () {
  return typeof this.differencePaise === 'number' ? (this.differencePaise / 100).toFixed(2) : '0.00';
});

// Indexes
minuteManReconciliationSchema.index(
  { gatewayProvider: 1, gatewayPaymentId: 1, periodStart: 1, periodEnd: 1 },
  { sparse: true }
);
minuteManReconciliationSchema.index({ reconciliationStatus: 1, discrepancyType: 1 });
minuteManReconciliationSchema.index({ periodStart: 1, periodEnd: 1 });

module.exports = mongoose.model('MinuteManReconciliation', minuteManReconciliationSchema);
