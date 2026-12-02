/**
 * Abstract Base Payment Gateway Interface
 */
class BaseGateway {
  constructor(providerName) {
    this.providerName = providerName;
  }

  getProviderName() {
    return this.providerName;
  }

  getPublicKey() {
    throw new Error('getPublicKey() must be implemented by gateway adapter');
  }

  async createOrder({ amountPaise, currency = 'INR', receipt, notes = {} }) {
    throw new Error('createOrder() must be implemented by gateway adapter');
  }

  async verifyPaymentSignature({ orderId, paymentId, signature }) {
    throw new Error('verifyPaymentSignature() must be implemented by gateway adapter');
  }

  async fetchPayment(paymentId) {
    throw new Error('fetchPayment() must be implemented by gateway adapter');
  }

  async fetchOrder(orderId) {
    throw new Error('fetchOrder() must be implemented by gateway adapter');
  }

  async createRefund({ paymentId, amountPaise, reason = '', notes = {} }) {
    throw new Error('createRefund() must be implemented by gateway adapter');
  }

  verifyWebhookSignature({ rawBody, signature, secret }) {
    throw new Error('verifyWebhookSignature() must be implemented by gateway adapter');
  }
}

module.exports = BaseGateway;
