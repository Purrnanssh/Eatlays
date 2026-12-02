const mongoose = require('mongoose');

const minuteManFailedCompensationSchema = new mongoose.Schema({
  operationType: {
    type: String,
    required: true,
    enum: ['RESERVATION_ROLLBACK', 'RESERVATION_RELEASE', 'RESTORE_STOCK'],
  },
  locationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManLocation',
    required: true,
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManProduct',
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  referenceOrderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManOrder',
  },
  idempotencyKey: {
    type: String,
  },
  errorMessage: {
    type: String,
    required: true,
  },
  errorStack: {
    type: String,
  },
  status: {
    type: String,
    enum: ['PENDING_RETRY', 'RESOLVED', 'MANUAL_INTERVENTION_REQUIRED'],
    default: 'PENDING_RETRY',
    index: true,
  },
  retryAttempts: {
    type: Number,
    default: 0,
  },
  lastAttemptAt: {
    type: Date,
    default: Date.now,
  },
  resolvedAt: {
    type: Date,
  },
}, {
  timestamps: true,
});

minuteManFailedCompensationSchema.index({ status: 1, createdAt: 1 });
minuteManFailedCompensationSchema.index({ referenceOrderId: 1, productId: 1 });

module.exports = mongoose.model('MinuteManFailedCompensation', minuteManFailedCompensationSchema);
