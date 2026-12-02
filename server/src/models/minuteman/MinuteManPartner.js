const mongoose = require('mongoose');

const minuteManPartnerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
    },
    partnerId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      uppercase: true,
    },
    fullName: {
      type: String,
      trim: true,
    },
    studentId: {
      type: String,
      required: [true, 'Student ID or registration number is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Contact phone number is required'],
      trim: true,
    },
    hostelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManHostel',
      required: [true, 'Residential hostel assignment is required'],
    },
    primaryBlockId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManBlock',
      required: [true, 'Residential block assignment is required'],
    },
    locationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManLocation',
    },
    residentType: {
      type: String,
      enum: ['STUDENT', 'TEACHER', 'STAFF', 'OTHER'],
      default: 'STUDENT',
    },
    applicationStatus: {
      type: String,
      enum: ['NOT_APPLIED', 'PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
    },
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'],
      default: 'PENDING',
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verifiedAt: {
      type: Date,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedAt: {
      type: Date,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    isSuspended: {
      type: Boolean,
      default: false,
    },
    suspensionReason: {
      type: String,
      trim: true,
      default: '',
    },
    suspendedAt: {
      type: Date,
    },
    suspendedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    lastAvailabilityChangeAt: {
      type: Date,
      default: Date.now,
    },
    maxActiveOrders: {
      type: Number,
      default: 2,
      min: [1, 'Max active orders must be at least 1'],
    },
    currentActiveOrders: {
      type: Number,
      default: 0,
      min: [0, 'Active orders cannot be negative'],
    },
    deliveryPayoutPaise: {
      type: Number,
      default: 1500, // 1500 paise = ₹15.00
      min: [0, 'Delivery payout cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'deliveryPayoutPaise must be an integer in paise',
      },
    },
    // Historical stats preserved
    totalDeliveries: {
      type: Number,
      default: 0,
      min: 0,
    },
    rejectedOrdersCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalEarnings: {
      type: Number,
      default: 0,
      min: 0,
    },
    paidEarnings: {
      type: Number,
      default: 0,
      min: 0,
    },
    rating: {
      type: Number,
      default: 5.0,
      min: 1.0,
      max: 5.0,
    },
    deactivationRequested: {
      type: Boolean,
      default: false,
    },
    deactivationReason: {
      type: String,
      trim: true,
      default: '',
    },
    // Audit log for counter reconciliation & drift healing
    reconciliationHistory: [
      {
        reconciledAt: { type: Date, default: Date.now },
        reconciledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        actorRole: { type: String, default: 'ADMIN' },
        previousTotalEarnings: { type: Number },
        newTotalEarnings: { type: Number },
        previousPaidEarnings: { type: Number },
        newPaidEarnings: { type: Number },
        totalDrift: { type: Number },
        paidDrift: { type: Number },
        reason: { type: String, default: '' },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, getters: true },
    toObject: { virtuals: true, getters: true },
  }
);

// Virtual alias: blockId <-> primaryBlockId
minuteManPartnerSchema
  .virtual('blockId')
  .get(function () {
    return this.primaryBlockId;
  })
  .set(function (val) {
    this.primaryBlockId = val;
  });

// Virtual alias: activeOrdersCount <-> currentActiveOrders
minuteManPartnerSchema
  .virtual('activeOrdersCount')
  .get(function () {
    return this.currentActiveOrders !== undefined ? this.currentActiveOrders : 0;
  })
  .set(function (val) {
    this.currentActiveOrders = val;
  });

// Virtual: deliveryPayoutRupees
minuteManPartnerSchema.virtual('deliveryPayoutRupees').get(function () {
  const paise = this.deliveryPayoutPaise !== undefined ? this.deliveryPayoutPaise : 1500;
  return (paise / 100).toFixed(2);
});

// Backward-compatible virtual: earningPerDelivery
minuteManPartnerSchema
  .virtual('earningPerDelivery')
  .get(function () {
    const paise = this.deliveryPayoutPaise !== undefined ? this.deliveryPayoutPaise : 1500;
    return paise / 100;
  })
  .set(function (val) {
    if (val !== undefined && val !== null) {
      this.deliveryPayoutPaise = Math.round(Number(val) * 100);
    }
  });

// Compound & Status Indexes
minuteManPartnerSchema.index({
  hostelId: 1,
  primaryBlockId: 1,
  verificationStatus: 1,
  isOnline: 1,
  isSuspended: 1,
  isActive: 1,
});
minuteManPartnerSchema.index({ applicationStatus: 1 });
minuteManPartnerSchema.index({ verificationStatus: 1 });

module.exports = mongoose.model('MinuteManPartner', minuteManPartnerSchema);
