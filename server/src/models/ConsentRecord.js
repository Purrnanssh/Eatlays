const mongoose = require('mongoose');

const consentRecordSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  consentType: {
    type: String,
    enum: ['TERMS_AND_CONDITIONS', 'PRIVACY_NOTICE_ACKNOWLEDGEMENT', 'MARKETING_COMMUNICATIONS'],
    required: true,
  },
  status: {
    type: String,
    enum: ['GRANTED', 'DECLINED', 'WITHDRAWN'],
    required: true,
  },
  policyVersion: {
    type: String,
    required: true,
    default: 'v1.0-draft',
  },
  source: {
    type: String,
    enum: ['REGISTRATION_FORM', 'PROFILE_SETTINGS', 'CHECKOUT_PROMPT', 'ADMIN_ACTION'],
    default: 'REGISTRATION_FORM',
  },
  ipAddress: {
    type: String,
    default: null,
  },
  userAgent: {
    type: String,
    default: null,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
}, {
  timestamps: true,
});

// Composite index for fast user consent audit lookups
consentRecordSchema.index({ userId: 1, consentType: 1, timestamp: -1 });

const ConsentRecord = mongoose.model('ConsentRecord', consentRecordSchema);
module.exports = ConsentRecord;

