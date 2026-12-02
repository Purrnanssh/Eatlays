const mongoose = require('mongoose');

const minuteManBlockSchema = new mongoose.Schema({
  blockId: {
    type: String,
    required: [true, 'Block unique code (blockId) is required'],
    unique: true,
    trim: true,
    uppercase: true,
  },
  hostelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManHostel',
    required: [true, 'Parent hostel reference is required'],
  },
  name: {
    type: String,
    required: [true, 'Block name is required'],
    trim: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  isDeliveryEligible: {
    type: Boolean,
    default: true,
  },
  inventoryLocationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManLocation',
    description: 'Assigned fulfilment hub (one hub can serve multiple blocks)',
  },
  roomRange: {
    type: String,
    default: '',
    trim: true,
  },
  floorCount: {
    type: Number,
    min: 1,
    default: 4,
  },
}, {
  timestamps: true,
});

minuteManBlockSchema.index({ hostelId: 1, blockId: 1 });
minuteManBlockSchema.index({ hostelId: 1, isActive: 1, isDeliveryEligible: 1 });
minuteManBlockSchema.index({ inventoryLocationId: 1 });

module.exports = mongoose.model('MinuteManBlock', minuteManBlockSchema);
