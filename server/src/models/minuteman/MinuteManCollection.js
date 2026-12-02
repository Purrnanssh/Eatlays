const mongoose = require('mongoose');

const minuteManCollectionSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManOrder',
      required: [true, 'Order reference is required'],
      index: true,
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManPayment',
      default: null,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student reference is required'],
      index: true,
    },
    partnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManPartner',
      required: [true, 'Partner reference is required'],
      index: true,
    },
    amountPaise: {
      type: Number,
      required: [true, 'Collection amount in paise is required'],
      min: [1, 'Collection amount must be positive'],
      validate: {
        validator: Number.isInteger,
        message: 'Collection amount must be an integer in paise',
      },
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
    },
    collectionMethod: {
      type: String,
      enum: ['CASH', 'UPI_DIRECT'],
      required: [true, 'Collection method (CASH or UPI_DIRECT) is required'],
    },
    collectionStatus: {
      type: String,
      enum: [
        'PENDING',
        'SUBMITTED',
        'AWAITING_STUDENT_CONFIRMATION',
        'CONFIRMED',
        'DISPUTED',
        'REQUIRES_ADMIN_REVIEW',
        'REVERSED',
      ],
      default: 'PENDING',
      index: true,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    confirmedAt: {
      type: Date,
      default: null,
    },
    confirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    studentConfirmationStatus: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'DISPUTED', 'NONE'],
      default: 'PENDING',
    },
    studentConfirmationAt: {
      type: Date,
      default: null,
    },
    adminReviewStatus: {
      type: String,
      enum: ['NONE', 'PENDING', 'APPROVED', 'REJECTED'],
      default: 'NONE',
    },
    disputeReason: {
      type: String,
      default: '',
      trim: true,
    },
    disputeNotes: {
      type: String,
      default: '',
      trim: true,
    },
    evidenceReference: {
      type: String,
      default: '',
      trim: true,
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
    idempotencyKey: {
      type: String,
      sparse: true,
      trim: true,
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

// Display virtuals
minuteManCollectionSchema.virtual('amountRupees').get(function () {
  return typeof this.amountPaise === 'number' ? (this.amountPaise / 100).toFixed(2) : '0.00';
});

minuteManCollectionSchema.virtual('amountFormatted').get(function () {
  return typeof this.amountPaise === 'number' ? `₹${(this.amountPaise / 100).toFixed(2)}` : '₹0.00';
});

minuteManCollectionSchema.virtual('remainingRefundablePaise').get(function () {
  const amt = typeof this.amountPaise === 'number' ? this.amountPaise : 0;
  const ref = typeof this.amountRefundedPaise === 'number' ? this.amountRefundedPaise : 0;
  const res = typeof this.amountRefundReservedPaise === 'number' ? this.amountRefundReservedPaise : 0;
  return Math.max(0, amt - (ref + res));
});

// Partial unique index: Guarantees that at most ONE confirmed collection can exist per order
minuteManCollectionSchema.index(
  { orderId: 1 },
  {
    unique: true,
    partialFilterExpression: { collectionStatus: 'CONFIRMED' },
  }
);

minuteManCollectionSchema.index({ partnerId: 1, collectionStatus: 1 });
minuteManCollectionSchema.index({ studentId: 1, collectionStatus: 1 });
minuteManCollectionSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('MinuteManCollection', minuteManCollectionSchema);
