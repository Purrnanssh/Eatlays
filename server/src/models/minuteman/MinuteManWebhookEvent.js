const mongoose = require('mongoose');

const minuteManWebhookEventSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      enum: ['RAZORPAY', 'MOCK'],
      default: 'RAZORPAY',
      required: true,
      index: true,
    },
    eventId: {
      type: String,
      required: [true, 'Gateway event ID is required for deduplication'],
      trim: true,
    },
    eventType: {
      type: String,
      required: [true, 'Event type is required'],
      trim: true,
      index: true,
    },
    gatewayPaymentId: {
      type: String,
      default: null,
      trim: true,
    },
    gatewayOrderId: {
      type: String,
      default: null,
      trim: true,
    },
    rawPayload: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    signatureVerified: {
      type: Boolean,
      default: false,
    },
    processingStatus: {
      type: String,
      enum: ['RECEIVED', 'PROCESSING', 'PROCESSED', 'FAILED', 'REQUIRES_REVIEW'],
      default: 'RECEIVED',
      index: true,
    },
    processingAttempts: {
      type: Number,
      default: 0,
    },
    receivedAt: {
      type: Date,
      default: Date.now,
    },
    processedAt: {
      type: Date,
      default: null,
    },
    lastError: {
      type: String,
      default: null,
    },
    relatedPaymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManPayment',
      default: null,
    },
    relatedOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MinuteManOrder',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index prevents duplicate webhook event insertion & replay attacks
minuteManWebhookEventSchema.index({ provider: 1, eventId: 1 }, { unique: true });
minuteManWebhookEventSchema.index({ processingStatus: 1, createdAt: 1 });

module.exports = mongoose.model('MinuteManWebhookEvent', minuteManWebhookEventSchema);
