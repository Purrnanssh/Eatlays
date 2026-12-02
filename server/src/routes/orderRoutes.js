const express = require('express');
const router = express.Router();
const {
  getOrderConfig,
  createOrder,
  confirmDemoPayment,
  getOrderById,
  getMyOrders,
  getVendorOrders,
  updateOrderStatus,
} = require('../controllers/orderController');
const { protect, authorizeVendor } = require('../middleware/authMiddleware');

router.route('/config')
  .get(getOrderConfig);

router.route('/')
  .post(protect, createOrder);

router.route('/:id/demo-payment')
  .post(protect, confirmDemoPayment);

router.route('/my-orders')
  .get(protect, getMyOrders);

router.route('/vendor')
  .get(protect, authorizeVendor, getVendorOrders);

router.route('/:id')
  .get(protect, getOrderById);

router.route('/:id/status')
  .put(protect, authorizeVendor, updateOrderStatus);

module.exports = router;
