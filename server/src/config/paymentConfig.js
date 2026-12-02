/**
 * EatLays Minute Man - Payment Environment Configuration & Validation
 * Centralizes payment configuration, credentials, and live/test mode guards.
 */

const getPaymentConfig = () => {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const paymentMode = (process.env.MINUTEMAN_PAYMENT_MODE || 'mock').toLowerCase();
  const paymentEnabled = process.env.MINUTEMAN_PAYMENT_ENABLED === 'true';
  const livePaymentsEnabled = process.env.MINUTEMAN_LIVE_PAYMENTS_ENABLED === 'true';

  const razorpayKeyId = process.env.RAZORPAY_KEY_ID || '';
  const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET || '';
  const razorpayWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  const razorpayMode = (process.env.RAZORPAY_MODE || 'test').toLowerCase();

  const partnerDefaultPayoutPaise = parseInt(process.env.PARTNER_DEFAULT_DELIVERY_PAYOUT_PAISE || '1500', 10);
  const reconciliationInterval = parseInt(process.env.PAYMENT_RECONCILIATION_INTERVAL || '300000', 10);
  const webhookRetryInterval = parseInt(process.env.PAYMENT_WEBHOOK_RETRY_INTERVAL || '60000', 10);

  // Validate configuration rules
  if (nodeEnv === 'production') {
    if (paymentMode === 'mock') {
      throw new Error(
        'FATAL CONFIGURATION ERROR: MINUTEMAN_PAYMENT_MODE cannot be set to "mock" in production environment.'
      );
    }

    if (livePaymentsEnabled) {
      if (!razorpayKeyId || !razorpayKeySecret) {
        throw new Error(
          'FATAL CONFIGURATION ERROR: Live payments are enabled, but RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET is missing.'
        );
      }
      if (razorpayMode !== 'live') {
        throw new Error(
          'FATAL CONFIGURATION ERROR: Live payments are enabled, but RAZORPAY_MODE is not set to "live".'
        );
      }
      if (razorpayKeyId.startsWith('rzp_test_')) {
        throw new Error(
          'FATAL CONFIGURATION ERROR: Test Razorpay credentials detected with live payments enabled.'
        );
      }
    }
  }

  return {
    nodeEnv,
    paymentMode,
    paymentEnabled,
    livePaymentsEnabled,
    razorpay: {
      keyId: razorpayKeyId,
      keySecret: razorpayKeySecret,
      webhookSecret: razorpayWebhookSecret,
      mode: razorpayMode,
    },
    partnerDefaultPayoutPaise: isNaN(partnerDefaultPayoutPaise) ? 1500 : partnerDefaultPayoutPaise,
    reconciliationInterval,
    webhookRetryInterval,
  };
};

/**
 * Skip the Queue Demo Payment Configuration
 * Uses a strict boolean allow-flag (`SKIP_QUEUE_DEMO_PAYMENTS_ENABLED === 'true'`).
 * Production defaults to disabled; missing or invalid values fail closed.
 */
const getSkipQueuePaymentConfig = () => {
  const nodeEnv = (process.env.NODE_ENV || 'development').trim().toLowerCase();
  const rawFlag = process.env.SKIP_QUEUE_DEMO_PAYMENTS_ENABLED;
  const normalizedFlag = typeof rawFlag === 'string' ? rawFlag.trim().toLowerCase() : '';
  const isValidBoolean = normalizedFlag === 'true' || normalizedFlag === 'false';
  const demoPaymentsEnabled = isValidBoolean && normalizedFlag === 'true';

  return {
    nodeEnv,
    demoPaymentsEnabled,
    configurationValid: rawFlag === undefined || isValidBoolean,
    supportedPaymentMethods: demoPaymentsEnabled
      ? ['CASH_ON_PICKUP', 'DEMO_UPI']
      : ['CASH_ON_PICKUP'],
  };
};

module.exports = {
  getPaymentConfig,
  getSkipQueuePaymentConfig,
};
