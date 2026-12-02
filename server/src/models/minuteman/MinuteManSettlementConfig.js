const mongoose = require('mongoose');

const minuteManSettlementConfigSchema = new mongoose.Schema({
  configKey: {
    type: String,
    default: 'DEFAULT_SETTLEMENT_CONFIG',
    unique: true,
    required: true,
  },
  enabled: {
    type: Boolean,
    default: true,
  },
  periodType: {
    type: String,
    enum: ['WEEKLY'],
    default: 'WEEKLY',
  },
  timezone: {
    type: String,
    default: 'Asia/Kolkata',
    required: true,
  },
  // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  periodStartDay: {
    type: Number,
    min: 0,
    max: 6,
    default: 1, // Monday
    required: true,
  },
  periodStartTime: {
    type: String,
    default: '00:00:00',
    required: true,
    match: [/^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/, 'periodStartTime must be in HH:mm:ss format'],
  },
  periodEndDay: {
    type: Number,
    min: 0,
    max: 6,
    default: 0, // Sunday
    required: true,
  },
  periodEndTime: {
    type: String,
    default: '23:59:59',
    required: true,
    match: [/^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/, 'periodEndTime must be in HH:mm:ss format'],
  },
  settlementGenerationEnabled: {
    type: Boolean,
    default: true,
  },
  isConfirmed: {
    type: Boolean,
    default: false, // Must be explicitly confirmed by Master Admin before batch generation
  },
  confirmedAt: {
    type: Date,
  },
  confirmedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  confirmationNotes: {
    type: String,
    default: '',
  },
  autoApproval: {
    type: Boolean,
    default: false, // Master Admin manual approval strictly required
  },
  minimumSettlementPaise: {
    type: Number,
    default: 0,
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'minimumSettlementPaise must be an integer in paise',
    },
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  auditHistory: [{
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changes: { type: mongoose.Schema.Types.Mixed },
    reason: { type: String, default: '' },
  }],
}, {
  timestamps: true,
});

module.exports = mongoose.model('MinuteManSettlementConfig', minuteManSettlementConfigSchema);
