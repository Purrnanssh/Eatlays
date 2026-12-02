const express = require('express');
const router = express.Router();
const {
  initiatePayment,
  verifyPayment,
  handleRazorpayWebhook,
  getPaymentStatus,
  processOnlinePayment,
  checkStudentPaymentEligibility,
  adminGetPayments,
} = require('../../controllers/minuteman/paymentController');
const { protect, authorizeAdmin, authorizeMasterAdmin } = require('../../middleware/authMiddleware');

// Student payment routes
router.post('/payments/initiate', protect, initiatePayment);
router.post('/payments/verify', protect, verifyPayment);
router.get('/payments/:id/status', protect, getPaymentStatus);
router.post('/payments/process', protect, processOnlinePayment);
router.get('/payments/eligibility', protect, checkStudentPaymentEligibility);

// Webhook route (cryptographically verified, no user auth token)
router.post('/payments/webhook/razorpay', handleRazorpayWebhook);

// Admin payment routes
router.get('/admin/payments', protect, authorizeMasterAdmin, adminGetPayments);

module.exports = router;
