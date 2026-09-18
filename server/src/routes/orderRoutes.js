const express = require('express');
const router = express.Router();
const {
  createOrder,
  getOrderById,
  getMyOrders,
  getVendorOrders,
  updateOrderStatus,
} = require('../controllers/orderController');
const { protect, authorizeVendor } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, createOrder);

router.route('/my-orders')
  .get(protect, getMyOrders);

router.route('/vendor')
  .get(protect, authorizeVendor, getVendorOrders);

router.route('/:id')
  .get(protect, getOrderById);

router.route('/:id/status')
  .put(protect, authorizeVendor, updateOrderStatus);

module.exports = router;
