const mongoose = require('mongoose');

/**
 * Dedicated canary collection model for transaction capability verification.
 * Used exclusively by SettlementService.verifyTransactionCapability()
 * to verify multi-document transaction start, canary write, and abort behavior.
 * Never stores persistent production records.
 */
const minuteManTxHealthCheckSchema = new mongoose.Schema(
  {
    probeId: {
      type: String,
      required: true,
      index: true,
    },
    probeAt: {
      type: Date,
      default: Date.now,
    },
    purpose: {
      type: String,
      default: 'TRANSACTION_CAPABILITY_VERIFICATION',
    },
  },
  {
    collection: '_minuteman_tx_healthcheck',
    timestamps: false,
  }
);

module.exports =
  mongoose.models.MinuteManTxHealthCheck ||
  mongoose.model('MinuteManTxHealthCheck', minuteManTxHealthCheckSchema);
