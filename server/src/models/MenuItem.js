const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  description: {
    type: String,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  category: {
    type: String,
    default: 'Uncategorized',
  },
  image: {
    type: String,
  },
  isAvailable: {
    type: Boolean,
    default: true,
  },
  seedKey: {
    type: String,
    trim: true,
    set: (val) => {
      if (typeof val !== 'string') return undefined;
      const trimmed = val.trim();
      return trimmed.length > 0 ? trimmed : undefined;
    },
  },
  isSeedManaged: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

// Partial unique index: enforces uniqueness per shop ONLY when seedKey is a non-empty string,
// allowing legacy/vendor-created items without seedKey (or seedKey: null) to coexist safely.
menuItemSchema.index(
  { shopId: 1, seedKey: 1 },
  {
    unique: true,
    partialFilterExpression: { seedKey: { $type: 'string' } },
  }
);

const MenuItem = mongoose.model('MenuItem', menuItemSchema);
module.exports = MenuItem;
