const express = require('express');
const router = express.Router();
const reconciliationController = require('../../controllers/minuteman/reconciliationController');
const { protect, authorizeAdmin, authorizeMasterAdmin } = require('../../middleware/authMiddleware');

// All reconciliation endpoints are strictly restricted to Master Admin
router.post('/admin/reconciliation/run', protect, authorizeMasterAdmin, reconciliationController.runReconciliation);
router.post('/admin/reconciliation/collections', protect, authorizeMasterAdmin, reconciliationController.runCollectionsReconciliation);
router.get('/admin/reconciliation', protect, authorizeMasterAdmin, reconciliationController.getReconciliationRecords);
router.get('/admin/reconciliation/summary', protect, authorizeMasterAdmin, reconciliationController.getReconciliationSummary);
router.get('/admin/reconciliation/:id', protect, authorizeMasterAdmin, reconciliationController.getReconciliationById);
router.post('/admin/reconciliation/:id/resolve', protect, authorizeMasterAdmin, reconciliationController.resolveDiscrepancy);

module.exports = router;
