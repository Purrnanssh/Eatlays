const crypto = require('crypto');
const Razorpay = require('razorpay');
const BaseGateway = require('./baseGateway');

/**
 * Official Razorpay Payment Gateway Adapter
 */
class RazorpayGateway extends BaseGateway {
  constructor(config = {}) {
    super('RAZORPAY');

    this.keyId = config.keyId || process.env.RAZORPAY_KEY_ID || '';
    this.keySecret = config.keySecret || process.env.RAZORPAY_KEY_SECRET || '';
    this.webhookSecret = config.webhookSecret || process.env.RAZORPAY_WEBHOOK_SECRET || '';
    this.mode = config.mode || process.env.RAZORPAY_MODE || 'test';

    // Lazy initialization of Razorpay instance if credentials exist
    if (this.keyId && this.keySecret) {
      this.client = new Razorpay({
        key_id: this.keyId,
        key_secret: this.keySecret,
      });
    } else {
      this.client = null;
    }
  }

  _ensureClient() {
    if (!this.client) {
      if (!this.keyId || !this.keySecret) {
        throw new Error('Razorpay credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are not configured');
      }
      this.client = new Razorpay({
        key_id: this.keyId,
        key_secret: this.keySecret,
      });
    }
    return this.client;
  }

  getPublicKey() {
    return this.keyId;
  }

  /**
   * Create Gateway Order
   * @param {Object} params
   * @param {number} params.amountPaise - Amount strictly in integer paise
   * @param {string} params.currency - Currency code (default 'INR')
   * @param {string} params.receipt - Internal orderNumber reference
   * @param {Object} params.notes - Safe metadata
   */
  async createOrder({ amountPaise, currency = 'INR', receipt, notes = {} }) {
    const client = this._ensureClient();

    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      throw new Error(`Invalid order amount: ${amountPaise}. Amount must be a positive integer in paise.`);
    }

    try {
      const options = {
        amount: amountPaise,
        currency: currency.toUpperCase(),
        receipt: receipt ? receipt.toString().slice(0, 40) : undefined,
        notes: {
          platform: 'EatLays_MinuteMan',
          ...notes,
        },
      };

      const razorpayOrder = await client.orders.create(options);

      return {
        success: true,
        gatewayOrderId: razorpayOrder.id,
        amount: razorpayOrder.amount, // in paise
        currency: razorpayOrder.currency,
        status: razorpayOrder.status,
        receipt: razorpayOrder.receipt,
        raw: razorpayOrder,
      };
    } catch (err) {
      const errMsg = err?.error?.description || err.message || 'Razorpay order creation failed';
      throw new Error(`Razorpay createOrder error: ${errMsg}`);
    }
  }

  /**
   * Verify Payment Signature (HMAC SHA-256)
   */
  async verifyPaymentSignature({ orderId, paymentId, signature }) {
    if (!orderId || !paymentId || !signature) {
      return { verified: false, reason: 'Missing orderId, paymentId, or signature' };
    }

    if (!this.keySecret) {
      throw new Error('Cannot verify signature: RAZORPAY_KEY_SECRET is not configured');
    }

    try {
      const body = `${orderId}|${paymentId}`;
      const expectedSignature = crypto
        .createHmac('sha256', this.keySecret)
        .update(body)
        .digest('hex');

      const expectedBuf = Buffer.from(expectedSignature, 'utf8');
      const actualBuf = Buffer.from(signature, 'utf8');

      if (expectedBuf.length !== actualBuf.length) {
        return { verified: false, reason: 'Signature length mismatch' };
      }

      const isValid = crypto.timingSafeEqual(expectedBuf, actualBuf);
      return {
        verified: isValid,
        reason: isValid ? 'Valid cryptographic signature' : 'Invalid cryptographic signature',
      };
    } catch (err) {
      return { verified: false, reason: `Verification exception: ${err.message}` };
    }
  }

  /**
   * Fetch Payment by Gateway ID
   */
  async fetchPayment(paymentId) {
    const client = this._ensureClient();
    try {
      const payment = await client.payments.fetch(paymentId);
      return {
        id: payment.id,
        orderId: payment.order_id,
        amount: payment.amount, // paise
        currency: payment.currency,
        status: payment.status, // 'authorized' | 'captured' | 'failed' | 'refunded'
        method: payment.method,
        captured: Boolean(payment.captured),
        raw: payment,
      };
    } catch (err) {
      const errMsg = err?.error?.description || err.message;
      throw new Error(`Razorpay fetchPayment error: ${errMsg}`);
    }
  }

  /**
   * Fetch Order by Gateway ID
   */
  async fetchOrder(orderId) {
    const client = this._ensureClient();
    try {
      const order = await client.orders.fetch(orderId);
      return {
        id: order.id,
        amount: order.amount,
        amountPaid: order.amount_paid,
        currency: order.currency,
        status: order.status,
        receipt: order.receipt,
        raw: order,
      };
    } catch (err) {
      const errMsg = err?.error?.description || err.message;
      throw new Error(`Razorpay fetchOrder error: ${errMsg}`);
    }
  }

  /**
   * Create Refund
   */
  async createRefund({ paymentId, amountPaise, reason = '', notes = {} }) {
    const client = this._ensureClient();

    if (!paymentId) throw new Error('paymentId is required for refund');
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      throw new Error('Refund amount must be a positive integer in paise');
    }

    try {
      const refundOptions = {
        amount: amountPaise,
        notes: {
          reason: reason || 'Customer refund',
          ...notes,
        },
      };

      const refund = await client.payments.refund(paymentId, refundOptions);
      return {
        success: true,
        refundId: refund.id,
        paymentId: refund.payment_id,
        amount: refund.amount,
        currency: refund.currency,
        status: refund.status,
        raw: refund,
      };
    } catch (err) {
      const errMsg = err?.error?.description || err.message;
      throw new Error(`Razorpay createRefund error: ${errMsg}`);
    }
  }

  /**
   * Verify Webhook Signature
   */
  verifyWebhookSignature({ rawBody, signature, secret }) {
    const webhookSecret = secret || this.webhookSecret;
    if (!webhookSecret) {
      throw new Error('Webhook secret is not configured for signature verification');
    }

    if (!rawBody || !signature) {
      return false;
    }

    try {
      const body = typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8');
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(body)
        .digest('hex');

      const expectedBuf = Buffer.from(expectedSignature, 'utf8');
      const actualBuf = Buffer.from(signature, 'utf8');

      if (expectedBuf.length !== actualBuf.length) {
        return false;
      }

      return crypto.timingSafeEqual(expectedBuf, actualBuf);
    } catch (err) {
      return false;
    }
  }
}

module.exports = RazorpayGateway;
