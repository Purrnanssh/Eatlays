const RazorpayGateway = require('./razorpayGateway');
const MockGateway = require('./mockGateway');
const { getPaymentConfig } = require('../../../../config/paymentConfig');

/**
 * Gateway Factory
 * Instantiates the appropriate payment gateway adapter based on environment configuration.
 */
class GatewayFactory {
  /**
   * Get configured gateway instance
   * @param {Object} overrideConfig - Optional config overrides (e.g. for testing)
   */
  static getGateway(overrideConfig = null) {
    const config = overrideConfig || getPaymentConfig();
    const mode = (config.paymentMode || 'mock').toLowerCase();

    if (config.nodeEnv === 'production' && mode === 'mock') {
      throw new Error('FATAL SECURITY VIOLATION: Mock gateway cannot be used in production.');
    }

    switch (mode) {
      case 'razorpay':
        return new RazorpayGateway(config.razorpay);

      case 'mock':
        return new MockGateway();

      default:
        throw new Error(`Unsupported payment gateway mode: "${mode}". Valid options are 'razorpay' or 'mock'.`);
    }
  }

  /**
   * Helper to check if live payments are currently active
   */
  static isLiveActive() {
    const config = getPaymentConfig();
    return Boolean(config.livePaymentsEnabled && config.razorpay?.mode === 'live');
  }
}

module.exports = GatewayFactory;
