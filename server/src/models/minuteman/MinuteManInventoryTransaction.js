const mongoose = require('mongoose');

const minuteManInventoryTransactionSchema = new mongoose.Schema({
  locationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManLocation',
    required: [true, 'Fulfilment location reference is required'],
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManProduct',
    required: [true, 'Product reference is required'],
  },
  type: {
    type: String,
    enum: {
      values: [
        'PURCHASE',               // Stock received from vendor / stock-in
        'ADJUSTMENT',             // Manual stock count correction
        'RESERVATION',            // Stock placed on hold during order placement
        'RESERVATION_RELEASE',    // Stock released upon order cancellation/timeout
        'RESERVATION_EXPIRY',     // Server-automated release upon payment/checkout timeout
        'RESERVATION_ROLLBACK',   // Atomic rollback of partially completed multi-item reservation
        'FULFILLMENT_DEDUCTION',  // Final deduction on delivery
        'RETURN',                 // Returned unopened item
      ],
      message: '{VALUE} is not a valid inventory transaction type',
    },
    required: [true, 'Transaction type is required'],
  },
  quantity: {
    type: Number,
    required: [true, 'Transaction quantity is required'],
  },
  balanceBefore: {
    type: Number,
    required: [true, 'Stock balance before transaction is required'],
    default: 0,
  },
  balanceAfter: {
    type: Number,
    required: [true, 'Stock balance after transaction is required'],
  },
  reason: {
    type: String,
    required: [true, 'Mandatory reason for stock transaction is required'],
    trim: true,
  },
  referenceOrderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManOrder',
  },
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  idempotencyKey: {
    type: String,
    trim: true,
  },
  referenceId: {
    type: String,
    trim: true,
  },
  unitCostPaise: {
    type: Number,
    min: 0,
    validate: {
      validator: (v) => v === undefined || v === null || Number.isInteger(v),
      message: 'unitCostPaise must be an integer in paise',
    },
  },
  metadata: {
    type: Object,
    default: {},
  },
}, {
  timestamps: true,
});

minuteManInventoryTransactionSchema.index({ locationId: 1, productId: 1, createdAt: -1 });
minuteManInventoryTransactionSchema.index({ referenceOrderId: 1, type: 1 });
minuteManInventoryTransactionSchema.index({ referenceOrderId: 1, productId: 1, type: 1 });
minuteManInventoryTransactionSchema.index({ performedBy: 1, createdAt: -1 });
minuteManInventoryTransactionSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
minuteManInventoryTransactionSchema.index({ referenceId: 1, type: 1 });

module.exports = mongoose.model('MinuteManInventoryTransaction', minuteManInventoryTransactionSchema);
