const mongoose = require('mongoose');

const minuteManNotificationSchema = new mongoose.Schema({
  recipientUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  recipientPartnerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManPartner',
  },
  type: {
    type: String,
    enum: [
      'NEW_ORDER_ASSIGNMENT',
      'FALLBACK_ASSIGNMENT',
      'ORDER_STATUS_UPDATE',
      'PAYMENT_REMINDER',
      'ADMIN_ALERT',
    ],
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  message: {
    type: String,
    required: true,
  },
  referenceOrderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManOrder',
  },
  metadata: {
    type: Object,
    default: {},
  },
  isRead: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

minuteManNotificationSchema.index({ recipientUserId: 1, isRead: 1, createdAt: -1 });
minuteManNotificationSchema.index({ recipientPartnerId: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('MinuteManNotification', minuteManNotificationSchema);
