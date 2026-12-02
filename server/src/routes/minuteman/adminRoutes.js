const express = require('express');
const router = express.Router();
const {
  getAdminOverview,
  adminGetOrders,
  adminGetOrderDetails,
  adminAssignOrder,
  adminCancelOrder,
  adminGetAssignments,
  adminGetSettings,
  adminUpdateSettings,
} = require('../../controllers/minuteman/adminController');
const { getFinancialOverview } = require('../../controllers/minuteman/financialOverviewController');
const { protect, authorizeAdmin, authorizeMasterAdmin } = require('../../middleware/authMiddleware');

// Admin overview & operational controls
router.get('/admin/overview', protect, authorizeAdmin, getAdminOverview);
router.get('/admin/financial/overview', protect, authorizeMasterAdmin, getFinancialOverview);
router.get('/admin/orders', protect, authorizeAdmin, adminGetOrders);
router.get('/admin/orders/:id', protect, authorizeAdmin, adminGetOrderDetails);
router.post('/admin/orders/:id/assign', protect, authorizeAdmin, adminAssignOrder);
router.post('/admin/orders/:id/reassign', protect, authorizeAdmin, adminAssignOrder);
router.post('/admin/orders/:id/cancel', protect, authorizeAdmin, adminCancelOrder);
router.get('/admin/assignments', protect, authorizeAdmin, adminGetAssignments);
router.get('/admin/settings', protect, authorizeAdmin, adminGetSettings);
router.put('/admin/settings', protect, authorizeAdmin, adminUpdateSettings);

module.exports = router;
