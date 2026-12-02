const mongoose = require('mongoose');

const minuteManRefundSchema = new mongoose.Schema(
  {
    refundId: {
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
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManPayment',
      required: true,
      index: true,
    },
    collectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManCollection',
      default: null,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Refund amount must be a positive integer in paise',
      },
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
    },
    refundMethod: {
      type: String,
      enum: ['RAZORPAY', 'CASH', 'UPI_DIRECT', 'MANUAL'],
      required: true,
    },
    refundReason: {
      type: String,
      default: 'Customer requested refund',
      trim: true,
    },
    refundStatus: {
      type: String,
      enum: [
        'REQUESTED',
        'PENDING_APPROVAL',
        'APPROVED',
        'PROCESSING',
        'PROCESSED',
        'FAILED',
        'REJECTED',
        'CANCELLED',
      ],
      default: 'REQUESTED',
      index: true,
    },
    gatewayProvider: {
      type: String,
      enum: ['RAZORPAY', 'MOCK', 'NONE', 'MANUAL'],
      default: 'NONE',
    },
    gatewayRefundId: {
      type: String,
      sparse: true,
      trim: true,
    },
    gatewayPaymentId: {
      type: String,
      sparse: true,
      trim: true,
    },
    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    initiatedByRole: {
      type: String,
      enum: ['STUDENT', 'ADMIN', 'SYSTEM'],
      default: 'STUDENT',
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvalNotes: {
      type: String,
      default: '',
      trim: true,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    rejectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    rejectionReason: {
      type: String,
      default: '',
      trim: true,
    },
    failureReason: {
      type: String,
      default: '',
    },
    failureCode: {
      type: String,
      default: '',
    },
    manualRecipientConfirmation: {
      confirmed: { type: Boolean, default: false },
      reference: { type: String, default: '' },
      confirmedAt: { type: Date, default: null },
      notes: { type: String, default: '' },
    },
    processedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    statusHistory: [
      {
        status: {
          type: String,
          required: true,
        },
        previousStatus: {
          type: String,
          default: null,
        },
        changedAt: {
          type: Date,
          default: Date.now,
        },
        changedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        role: {
          type: String,
          default: 'SYSTEM',
        },
        reason: {
          type: String,
          default: '',
        },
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
minuteManRefundSchema.virtual('amountRupees').get(function () {
  return typeof this.amountPaise === 'number' ? (this.amountPaise / 100).toFixed(2) : '0.00';
});

minuteManRefundSchema.virtual('amountFormatted').get(function () {
  return typeof this.amountPaise === 'number' ? `₹${(this.amountPaise / 100).toFixed(2)}` : '₹0.00';
});

// Indexes
minuteManRefundSchema.index({ orderId: 1, refundStatus: 1 });
minuteManRefundSchema.index({ paymentId: 1, refundStatus: 1 });
minuteManRefundSchema.index({ studentId: 1, refundStatus: 1 });
minuteManRefundSchema.index({ gatewayRefundId: 1 }, { unique: true, sparse: true });
minuteManRefundSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('MinuteManRefund', minuteManRefundSchema);
