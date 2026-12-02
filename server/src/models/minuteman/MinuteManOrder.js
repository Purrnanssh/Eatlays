const mongoose = require('mongoose');

const minuteManOrderItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManProduct',
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'Item price must be an integer in paise',
    },
  },
  subtotal: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'Item subtotal must be an integer in paise',
    },
  },
  brand: {
    type: String,
    default: '',
  },
  packageSize: {
    type: String,
    default: '',
  },
  unit: {
    type: String,
    default: 'pack',
  },
  image: {
    type: String,
    default: '',
  },
});

const minuteManOrderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  hostelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManHostel',
    required: true,
  },
  blockId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManBlock',
    required: true,
  },
  roomNumber: {
    type: String,
    required: true,
    trim: true,
  },
  deliveryContact: {
    type: String,
    default: '',
  },
  inventoryLocationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManLocation',
    required: true,
  },
  items: [minuteManOrderItemSchema],
  subtotal: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'subtotal must be an integer in paise',
    },
  },
  deliveryFee: {
    type: Number,
    default: 1000, // 1000 paise = ₹10.00
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'deliveryFee must be an integer in paise',
    },
  },
  total: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'total must be an integer in paise',
    },
  },
  reservationExpiresAt: {
    type: Date,
    default: null,
    index: true,
  },
  reservationStatus: {
    type: String,
    enum: ['ACTIVE', 'FULFILLED', 'CANCELLED', 'EXPIRED'],
    default: 'ACTIVE',
    index: true,
  },
  paymentMode: {
    type: String,
    enum: ['PREPAID', 'PAY_AFTER_DELIVERY'],
    required: true,
  },
  paymentStatus: {
    type: String,
    enum: ['PENDING', 'PAID', 'FAILED', 'OVERDUE', 'PARTIALLY_REFUNDED', 'REFUNDED'],
    default: 'PENDING',
  },
  orderStatus: {
    type: String,
    enum: [
      'PLACED',
      'ASSIGNMENT_PENDING',
      'PARTNER_ASSIGNED',
      'ACCEPTED',
      'PREPARING',
      'PACKING',
      'READY',
      'READY_FOR_PICKUP',
      'PICKED_UP',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'COMPLETED',
      'CANCELLED',
      'REJECTED',
      'DELIVERY_FAILED',
      'PAYMENT_FAILED',
    ],
    default: 'PLACED',
  },
  idempotencyKey: {
    type: String,
    sparse: true,
    trim: true,
  },
  statusHistory: [{
    status: {
      type: String,
      required: true,
    },
    previousStatus: {
      type: String,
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
    },
    reason: {
      type: String,
      default: '',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
    },
  }],
  assignedPartnerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManPartner',
    default: null,
  },
  deliveryOtp: {
    type: String,
    required: true,
  },
  otpVerifiedAt: {
    type: Date,
  },
  cancellationReason: {
    type: String,
    default: '',
  },
  paidAt: {
    type: Date,
  },
  deliveredAt: {
    type: Date,
  },
  completedAt: {
    type: Date,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Monetary display virtuals (convert paise to rupees for frontend display)
minuteManOrderSchema.virtual('totalRupees').get(function () {
  return typeof this.total === 'number' ? (this.total / 100).toFixed(2) : '0.00';
});

minuteManOrderSchema.virtual('subtotalRupees').get(function () {
  return typeof this.subtotal === 'number' ? (this.subtotal / 100).toFixed(2) : '0.00';
});

minuteManOrderSchema.virtual('deliveryFeeRupees').get(function () {
  return typeof this.deliveryFee === 'number' ? (this.deliveryFee / 100).toFixed(2) : '0.00';
});

minuteManOrderSchema.virtual('totalFormatted').get(function () {
  return typeof this.total === 'number' ? `₹${(this.total / 100).toFixed(2)}` : '₹0.00';
});

// minuteManOrderSchema.index({ orderNumber: 1 }, { unique: true }); // Already indexed via path unique: true
minuteManOrderSchema.index({ studentId: 1, createdAt: -1 });
minuteManOrderSchema.index({ studentId: 1, idempotencyKey: 1 }, { unique: true, sparse: true });
minuteManOrderSchema.index({ assignedPartnerId: 1, orderStatus: 1 });
minuteManOrderSchema.index({ hostelId: 1, blockId: 1, orderStatus: 1 });
minuteManOrderSchema.index({ paymentMode: 1, paymentStatus: 1 });

module.exports = mongoose.model('MinuteManOrder', minuteManOrderSchema);
