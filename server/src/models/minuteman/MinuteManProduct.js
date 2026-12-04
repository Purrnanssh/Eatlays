const mongoose = require('mongoose');

const minuteManProductSchema = new mongoose.Schema({
  productId: {
    type: String,
    required: [true, 'Product SKU / Unique ID (productId) is required'],
    unique: true,
    trim: true,
    uppercase: true,
  },
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
  },
  description: {
    type: String,
    default: '',
    trim: true,
  },
  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManCategory',
    required: [true, 'Product category reference is required'],
  },
  brand: {
    type: String,
    default: '',
    trim: true,
  },
  subcategory: {
    type: String,
    default: '',
    trim: true,
  },
  image: {
    type: String,
    default: '',
  },
  images: [{
    type: String,
  }],
  sellingPrice: {
    type: Number,
    required: [true, 'Selling price (in paise) is required'],
    min: [1, 'Selling price must be at least 1 paisa (> 0)'],
    validate: {
      validator: Number.isInteger,
      message: 'sellingPrice must be an integer (in paise, e.g. ₹20.00 = 2000 paise)',
    },
  },
  mrp: {
    type: Number,
    default: 0,
    min: [0, 'MRP (in paise) must be non-negative'],
    validate: {
      validator: Number.isInteger,
      message: 'mrp must be an integer (in paise, e.g. ₹25.00 = 2500 paise)',
    },
  },
  purchaseCost: {
    type: Number,
    required: [true, 'Purchase cost (in paise) is required'],
    min: [0, 'Purchase cost price must be non-negative'],
    default: 0,
    validate: {
      validator: Number.isInteger,
      message: 'purchaseCost must be an integer (in paise, e.g. ₹15.50 = 1550 paise)',
    },
  },
  unit: {
    type: String,
    default: 'pack', // 'pack', 'bottle', 'piece', 'box', 'can'
    trim: true,
  },
  packageSize: {
    type: String,
    default: '', // e.g. '50g', '500ml', 'Combo'
    trim: true,
  },
  deliveryEta: {
    type: String,
    default: '10 mins',
    trim: true,
  },
  isVeg: {
    type: Boolean,
    default: null,
  },
  tags: [{
    type: String,
    trim: true,
  }],
  barcode: {
    type: String,
    default: '',
    trim: true,
  },
  lowStockThreshold: {
    type: Number,
    default: 5,
    min: 0,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  isFeatured: {
    type: Boolean,
    default: false,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Monetary display virtuals (convert integer paise to Rupees)
minuteManProductSchema.virtual('sellingPriceRupees').get(function () {
  return typeof this.sellingPrice === 'number' ? (this.sellingPrice / 100).toFixed(2) : '0.00';
});

minuteManProductSchema.virtual('purchaseCostRupees').get(function () {
  return typeof this.purchaseCost === 'number' ? (this.purchaseCost / 100).toFixed(2) : '0.00';
});

minuteManProductSchema.virtual('sellingPriceFormatted').get(function () {
  return typeof this.sellingPrice === 'number' ? `₹${(this.sellingPrice / 100).toFixed(2)}` : '₹0.00';
});

minuteManProductSchema.virtual('purchaseCostFormatted').get(function () {
  return typeof this.purchaseCost === 'number' ? `₹${(this.purchaseCost / 100).toFixed(2)}` : '₹0.00';
});

minuteManProductSchema.virtual('mrpRupees').get(function () {
  return typeof this.mrp === 'number' && this.mrp > 0 ? (this.mrp / 100).toFixed(2) : null;
});

minuteManProductSchema.virtual('discountPercent').get(function () {
  if (typeof this.mrp === 'number' && typeof this.sellingPrice === 'number' && this.mrp > this.sellingPrice) {
    return Math.round(((this.mrp - this.sellingPrice) / this.mrp) * 100);
  }
  return 0;
});

minuteManProductSchema.index({ categoryId: 1, isActive: 1 });
minuteManProductSchema.index({ categoryId: 1, subcategory: 1, isActive: 1 });
minuteManProductSchema.index({ name: 'text', description: 'text', brand: 'text', subcategory: 'text' });
minuteManProductSchema.index({ isFeatured: 1, isActive: 1 });

module.exports = mongoose.model('MinuteManProduct', minuteManProductSchema);
