const express = require('express');
const router = express.Router();
const {
  createOrder,
  getOrderById,
  getStudentOrders,
  cancelOrder,
  verifyDeliveryOtp,
  updatePartnerOrderStatus,
} = require('../../controllers/minuteman/orderController');
const { protect, authorizePartner } = require('../../middleware/authMiddleware');

// Student order endpoints
router.post('/orders', protect, createOrder);
router.get('/orders/my-orders', protect, getStudentOrders);
router.get('/orders/:id', protect, getOrderById);
router.post('/orders/:id/cancel', protect, cancelOrder);

// Partner progression and OTP verification endpoints
router.post('/partner/orders/:id/verify-otp', protect, authorizePartner(), verifyDeliveryOtp);
router.put('/partner/orders/:id/status', protect, authorizePartner(), updatePartnerOrderStatus);

module.exports = router;
