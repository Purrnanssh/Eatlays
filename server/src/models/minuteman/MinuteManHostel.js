const mongoose = require('mongoose');

const minuteManHostelSchema = new mongoose.Schema({
  hostelId: {
    type: String,
    required: [true, 'Hostel unique code (hostelId) is required'],
    unique: true,
    trim: true,
    uppercase: true,
  },
  name: {
    type: String,
    required: [true, 'Hostel name is required'],
    trim: true,
  },
  category: {
    type: String,
    enum: {
      values: ['BOYS', 'GIRLS', 'UNIVERSITY_APARTMENT', 'APARTMENT', 'COED'],
      message: '{VALUE} is not a valid hostel category',
    },
    required: [true, 'Hostel category is required'],
  },
  residentTypes: {
    type: [String],
    enum: ['STUDENT', 'TEACHER', 'STAFF'],
    default: ['STUDENT'],
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  inventoryLocationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManLocation',
  },
  associatedLocationIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManLocation',
  }],
  totalBlocks: {
    type: Number,
    default: 0,
    min: 0,
  },
  description: {
    type: String,
    default: '',
    trim: true,
  },
}, {
  timestamps: true,
});

minuteManHostelSchema.index({ category: 1, isActive: 1 });
minuteManHostelSchema.index({ residentTypes: 1 });

module.exports = mongoose.model('MinuteManHostel', minuteManHostelSchema);
