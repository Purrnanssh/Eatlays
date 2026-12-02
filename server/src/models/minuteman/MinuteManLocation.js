const mongoose = require('mongoose');

const minuteManLocationSchema = new mongoose.Schema({
  locationId: {
    type: String,
    required: [true, 'Fulfilment location unique code (locationId) is required'],
    unique: true,
    trim: true,
    uppercase: true,
  },
  name: {
    type: String,
    required: [true, 'Fulfilment location name is required'],
    trim: true,
  },
  description: {
    type: String,
    default: '',
    trim: true,
  },
  address: {
    type: String,
    required: [true, 'Physical location / address description is required'],
    trim: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  isInventoryReady: {
    type: Boolean,
    default: true,
  },
  servingHostelIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManHostel',
  }],
  servingBlockIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManBlock',
  }],
}, {
  timestamps: true,
});

minuteManLocationSchema.index({ isActive: 1, isInventoryReady: 1 });

module.exports = mongoose.model('MinuteManLocation', minuteManLocationSchema);
