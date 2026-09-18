const mongoose = require('mongoose');

const shopSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  description: {
    type: String,
  },
  image: {
    type: String,
    default: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=400',
  },
  collegeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'College',
    required: true,
  },
  foodCourtId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FoodCourt',
    required: true,
  },
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  isOpen: {
    type: Boolean,
    default: true,
  },
  estimatedPreparationTime: {
    type: Number,
    default: 15,
  },
}, {
  timestamps: true,
});

const Shop = mongoose.model('Shop', shopSchema);
module.exports = Shop;
