const express = require('express');
const router = express.Router();
const refundController = require('../../controllers/minuteman/refundController');
const { protect, authorizeAdmin, authorizeMasterAdmin } = require('../../middleware/authMiddleware');

// Student endpoints
router.post('/refunds/request', protect, refundController.requestRefund);
router.get('/refunds/order/:orderId', protect, refundController.getOrderRefunds);

// Master Admin endpoints
router.get('/admin/refunds', protect, authorizeMasterAdmin, refundController.getAdminRefunds);
router.post('/admin/refunds/request', protect, authorizeMasterAdmin, refundController.requestRefund);
router.get('/admin/refunds/:id', protect, authorizeMasterAdmin, refundController.getRefundById);
router.post('/admin/refunds/:id/approve', protect, authorizeMasterAdmin, refundController.approveRefund);
router.post('/admin/refunds/:id/reject', protect, authorizeMasterAdmin, refundController.rejectRefund);
router.post('/admin/refunds/:id/process', protect, authorizeMasterAdmin, refundController.processRefund);

module.exports = router;
