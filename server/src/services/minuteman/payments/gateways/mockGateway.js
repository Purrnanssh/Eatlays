const BaseGateway = require('./baseGateway');

/**
 * Mock Gateway Adapter for Development & Testing
 * Strictly blocked in production environments.
 */
class MockGateway extends BaseGateway {
  constructor(config = {}) {
    super('MOCK');

    if (process.env.NODE_ENV === 'production') {
      throw new Error('FATAL SECURITY VIOLATION: MockGateway is strictly forbidden in production mode.');
    }

    this.publicKey = config.publicKey || 'rzp_test_mock_public_key';
    this.secret = config.secret || 'mock_secret_key_12345';
    this.orders = new Map();
    this.payments = new Map();
    this.refunds = new Map();
  }

  getPublicKey() {
    return this.publicKey;
  }

  async createOrder({ amountPaise, currency = 'INR', receipt, notes = {} }) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('FATAL SECURITY VIOLATION: MockGateway cannot create orders in production.');
    }

    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      throw new Error(`Invalid order amount: ${amountPaise}. Amount must be a positive integer in paise.`);
    }

    const gatewayOrderId = `mock_order_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    const mockOrder = {
      id: gatewayOrderId,
      amount: amountPaise,
      currency: currency.toUpperCase(),
      receipt,
      status: 'created',
      notes,
      createdAt: new Date(),
    };

    this.orders.set(gatewayOrderId, mockOrder);

    return {
      success: true,
      gatewayOrderId,
      amount: amountPaise,
      currency: currency.toUpperCase(),
      status: 'created',
      receipt,
      raw: mockOrder,
    };
  }

  async verifyPaymentSignature({ orderId, paymentId, signature }) {
    if (!orderId || !paymentId || !signature) {
      return { verified: false, reason: 'Missing orderId, paymentId, or signature' };
    }

    // In mock mode, signature must match the expected mock format
    const expected = `mock_sig_${orderId}_${paymentId}`;
    const isValid = signature === expected;

    return {
      verified: isValid,
      reason: isValid ? 'Valid mock signature' : 'Invalid mock signature mismatch',
    };
  }

  setMockPayment(paymentId, data = {}) {
    const payment = {
      id: paymentId,
      orderId: data.orderId || 'mock_order_1',
      amount: data.amount !== undefined ? data.amount : 3500,
      currency: data.currency || 'INR',
      status: data.status || 'captured',
      method: data.method || 'upi',
      captured: data.captured !== undefined ? data.captured : (data.status === 'captured'),
      ...data,
    };
    this.payments.set(paymentId, payment);
    return payment;
  }

  async fetchPayment(paymentId) {
    const p = this.payments.get(paymentId);
    if (!p) {
      return {
        id: paymentId,
        orderId: 'mock_order_unknown',
        amount: 3500,
        currency: 'INR',
        status: 'captured',
        method: 'upi',
        captured: true,
      };
    }
    return p;
  }

  async fetchOrder(orderId) {
    const o = this.orders.get(orderId);
    if (!o) {
      throw new Error(`Mock order ${orderId} not found`);
    }
    return o;
  }

  async createRefund({ paymentId, amountPaise, reason = '', notes = {} }) {
    const refundId = `mock_rfnd_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    const record = {
      id: refundId,
      paymentId,
      amount: amountPaise,
      currency: 'INR',
      status: 'processed',
      reason,
      notes,
    };
    this.refunds.set(refundId, record);
    return {
      success: true,
      refundId,
      paymentId,
      amount: amountPaise,
      currency: 'INR',
      status: 'processed',
      raw: record,
    };
  }

  verifyWebhookSignature({ rawBody, signature, secret }) {
    if (!rawBody || !signature) return false;
    return signature === `mock_webhook_sig_${secret || this.secret}`;
  }
}

module.exports = MockGateway;
