const mongoose = require('mongoose');

const minuteManInventorySchema = new mongoose.Schema({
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
  currentStock: {
    type: Number,
    required: [true, 'Current stock is required'],
    default: 0,
    min: [0, 'Current stock cannot be negative'],
  },
  reservedStock: {
    type: Number,
    required: [true, 'Reserved stock is required'],
    default: 0,
    min: [0, 'Reserved stock cannot be negative'],
    validate: {
      validator: function (val) {
        // Reserved stock cannot exceed current stock
        return val <= (this.currentStock !== undefined ? this.currentStock : Infinity);
      },
      message: 'Reserved stock ({VALUE}) cannot exceed current stock',
    },
  },
  lowStockThreshold: {
    type: Number,
    default: 5,
    min: [0, 'Low-stock threshold cannot be negative'],
  },
  stockStatus: {
    type: String,
    enum: ['IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK'],
    default: 'OUT_OF_STOCK',
    get: function (storedVal) {
      if (this.currentStock !== undefined && this.reservedStock !== undefined) {
        const available = Math.max(0, (this.currentStock || 0) - (this.reservedStock || 0));
        const threshold = this.lowStockThreshold !== undefined ? this.lowStockThreshold : 5;
        if (available <= 0) return 'OUT_OF_STOCK';
        if (available <= threshold) return 'LOW_STOCK';
        return 'IN_STOCK';
      }
      return storedVal || 'OUT_OF_STOCK';
    },
  },
  lastRestockedAt: {
    type: Date,
  },
  lastAuditedAt: {
    type: Date,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true, getters: true },
  toObject: { virtuals: true, getters: true },
});

// Static helper to compute stock status from numbers
minuteManInventorySchema.statics.computeStockStatus = function (currentStock, reservedStock, lowStockThreshold = 5) {
  const available = Math.max(0, (currentStock || 0) - (reservedStock || 0));
  const threshold = lowStockThreshold !== undefined ? lowStockThreshold : 5;
  if (available <= 0) return 'OUT_OF_STOCK';
  if (available <= threshold) return 'LOW_STOCK';
  return 'IN_STOCK';
};

// Fundamental Available Stock Calculation: Available Stock = Current Stock - Reserved Stock
minuteManInventorySchema.virtual('availableStock').get(function () {
  return Math.max(0, (this.currentStock || 0) - (this.reservedStock || 0));
});

// Pre-save hook to calculate and persist stockStatus
minuteManInventorySchema.pre('save', function () {
  const available = Math.max(0, (this.currentStock || 0) - (this.reservedStock || 0));
  const threshold = this.lowStockThreshold !== undefined ? this.lowStockThreshold : 5;

  if (available <= 0) {
    this.stockStatus = 'OUT_OF_STOCK';
  } else if (available <= threshold) {
    this.stockStatus = 'LOW_STOCK';
  } else {
    this.stockStatus = 'IN_STOCK';
  }
});

// CRITICAL: Unique constraint is on locationId + productId, allowing one product in multiple locations
minuteManInventorySchema.index({ locationId: 1, productId: 1 }, { unique: true });
minuteManInventorySchema.index({ productId: 1 });
minuteManInventorySchema.index({ locationId: 1, stockStatus: 1 });

module.exports = mongoose.model('MinuteManInventory', minuteManInventorySchema);
