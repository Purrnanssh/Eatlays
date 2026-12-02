const express = require('express');
const router = express.Router();
const {
  getInventory,
  getInventoryByProduct,
  addStock,
  adjustStock,
  cleanupExpiredReservations,
  getStockTransactions,
  getLowStockAlerts,
  getInventoryOverview,
} = require('../../controllers/minuteman/inventoryController');
const { protect, authorizeAdmin } = require('../../middleware/authMiddleware');

// Admin inventory routes (Protected, Admin only)
router.get('/admin/inventory', protect, authorizeAdmin, getInventory);
router.get('/admin/inventory/overview', protect, authorizeAdmin, getInventoryOverview);
router.get('/admin/inventory/product/:productId', protect, authorizeAdmin, getInventoryByProduct);
router.post('/admin/inventory/add-stock', protect, authorizeAdmin, addStock);
router.post('/admin/inventory/adjust', protect, authorizeAdmin, adjustStock);
router.post('/admin/inventory/cleanup-expired-reservations', protect, authorizeAdmin, cleanupExpiredReservations);
router.get('/admin/inventory/transactions', protect, authorizeAdmin, getStockTransactions);
router.get('/admin/inventory/low-stock', protect, authorizeAdmin, getLowStockAlerts);
router.get('/admin/inventory/low-stock-alerts', protect, authorizeAdmin, getLowStockAlerts); // Alias

module.exports = router;
