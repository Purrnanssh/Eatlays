const mongoose = require('mongoose');

const minuteManPaymentSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManOrder',
      required: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Payment amount must be an integer in paise',
      },
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
    },
    paymentMode: {
      type: String,
      enum: ['PREPAID', 'PAY_AFTER_DELIVERY'],
      required: true,
    },
    status: {
      type: String,
      enum: [
        'INITIATED',
        'PENDING',
        'AUTHORIZED',
        'CAPTURED',
        'PAID',
        'FAILED',
        'CANCELLED',
        'EXPIRED',
        'PARTIALLY_REFUNDED',
        'REFUNDED',
        'VERIFIED', // Retained for backward-compatibility
      ],
      default: 'INITIATED',
      index: true,
    },
    gatewayProvider: {
      type: String,
      enum: ['RAZORPAY', 'MOCK', 'SIMULATED_STUDENT_GATEWAY', 'NONE'],
      default: 'MOCK',
    },
    gatewayOrderId: {
      type: String,
      sparse: true,
      trim: true,
      index: true,
    },
    gatewayPaymentId: {
      type: String,
      sparse: true,
      trim: true,
      index: true,
    },
    gatewaySignature: {
      type: String,
      default: '',
    },
    gatewayReference: {
      type: String,
      default: '',
    },
    signatureVerified: {
      type: Boolean,
      default: false,
    },
    amountRefundedPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'amountRefundedPaise must be an integer in paise',
      },
    },
    amountRefundReservedPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'amountRefundReservedPaise must be an integer in paise',
      },
    },
    failureCode: {
      type: String,
      default: '',
    },
    failureReason: {
      type: String,
      default: '',
    },
    // Pay-after-delivery collection fields
    collectionMethod: {
      type: String,
      enum: ['CASH', 'UPI_DIRECT', 'OTHER', 'NONE'],
      default: 'NONE',
    },
    collectionStatus: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'DISPUTED', 'NONE'],
      default: 'NONE',
    },
    collectedByPartnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManPartner',
      default: null,
    },
    collectionConfirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    collectionConfirmedAt: {
      type: Date,
    },
    collectionNotes: {
      type: String,
      default: '',
    },
    // Reconciliation fields
    reconciliationStatus: {
      type: String,
      enum: ['MATCHED', 'PENDING', 'MISMATCH', 'REQUIRES_REVIEW', 'RESOLVED'],
      default: 'PENDING',
      index: true,
    },
    reconciliationNotes: {
      type: String,
      default: '',
    },
    reconciledAt: {
      type: Date,
    },
    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
    },
    verifiedAt: {
      type: Date,
    },
    paidAt: {
      type: Date,
    },
    webhookPayload: {
      type: Object,
    },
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

// Rupee display virtuals
minuteManPaymentSchema.virtual('amountRupees').get(function () {
  return typeof this.amount === 'number' ? (this.amount / 100).toFixed(2) : '0.00';
});

minuteManPaymentSchema.virtual('amountFormatted').get(function () {
  return typeof this.amount === 'number' ? `₹${(this.amount / 100).toFixed(2)}` : '₹0.00';
});

minuteManPaymentSchema.virtual('amountRefundedRupees').get(function () {
  return typeof this.amountRefundedPaise === 'number' ? (this.amountRefundedPaise / 100).toFixed(2) : '0.00';
});

minuteManPaymentSchema.virtual('remainingRefundablePaise').get(function () {
  const amt = typeof this.amount === 'number' ? this.amount : 0;
  const ref = typeof this.amountRefundedPaise === 'number' ? this.amountRefundedPaise : 0;
  const res = typeof this.amountRefundReservedPaise === 'number' ? this.amountRefundReservedPaise : 0;
  return Math.max(0, amt - (ref + res));
});

minuteManPaymentSchema.virtual('remainingRefundableRupees').get(function () {
  const rem = typeof this.remainingRefundablePaise === 'number' ? this.remainingRefundablePaise : 0;
  return (rem / 100).toFixed(2);
});

minuteManPaymentSchema.index({ studentId: 1, status: 1 });
minuteManPaymentSchema.index({ orderId: 1, status: 1 });

module.exports = mongoose.model('MinuteManPayment', minuteManPaymentSchema);
