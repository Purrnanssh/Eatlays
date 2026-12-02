const mongoose = require('mongoose');
const {
  getUnifiedDemoPaymentConfig,
  processUnifiedDemoPayment,
} = require('../services/payments/demoPaymentAdapter');

// @desc    Get unified public demo payment capabilities for Skip the Queue & Minute Man
// @route   GET /api/payments/demo/config
// @access  Public
const getDemoPaymentConfig = async (req, res) => {
  return res.json(getUnifiedDemoPaymentConfig());
};

// @desc    Execute simulated demo payment for an authenticated user's persisted order
// @route   POST /api/payments/demo/process
// @access  Private (Order Owner)
const processDemoPayment = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Payment service unavailable. Database connection required.' });
    }

    const { module, orderId, method, simulateOutcome, idempotencyKey } = req.body || {};

    const result = await processUnifiedDemoPayment({
      module,
      orderId,
      method,
      simulateOutcome,
      userId: req.user._id,
      idempotencyKey,
    });

    return res.status(result.statusCode || 200).json(result.payload);
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Demo payment processing failed',
    });
  }
};

module.exports = {
  getDemoPaymentConfig,
  processDemoPayment,
};
