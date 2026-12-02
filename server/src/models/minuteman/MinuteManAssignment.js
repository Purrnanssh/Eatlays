const mongoose = require('mongoose');

const minuteManAssignmentSchema = new mongoose.Schema({
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManOrder',
    required: true,
  },
  attemptWave: {
    type: String,
    enum: ['PRIMARY_BLOCK', 'HOSTEL_FALLBACK', 'MANUAL_ADMIN'],
    default: 'PRIMARY_BLOCK',
  },
  targetedPartnerIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManPartner',
  }],
  notifiedAt: {
    type: Date,
    default: Date.now,
  },
  waveExpiresAt: {
    type: Date,
    required: true,
  },
  status: {
    type: String,
    enum: ['PENDING', 'ACCEPTED', 'REJECTED_ALL', 'TIMED_OUT', 'MANUALLY_ASSIGNED'],
    default: 'PENDING',
  },
  acceptedByPartnerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManPartner',
  },
  rejectedByPartnerIds: [{
    partnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManPartner',
    },
    rejectedAt: {
      type: Date,
      default: Date.now,
    },
    reason: {
      type: String,
      default: '',
    },
  }],
}, {
  timestamps: true,
});

minuteManAssignmentSchema.index({ orderId: 1, status: 1 });
minuteManAssignmentSchema.index({ waveExpiresAt: 1, status: 1 });

module.exports = mongoose.model('MinuteManAssignment', minuteManAssignmentSchema);
