const express = require('express');
const router = express.Router();
const {
  getSettlementConfig,
  updateSettlementConfig,
  confirmSettlementConfig,
  generateSettlementBatches,
  getSettlementBatches,
  getSettlementBatchById,
  submitBatchForReview,
  approveSettlementBatch,
  rejectSettlementBatch,
  cancelSettlementBatch,
  recordManualPayout,
  getBatchAudit,
  getSettlementHealth,
  holdEarning,
  releaseEarningHold,
  reconcilePartnerCounters,
  getPartnerEarnings,
  getPartnerSettlements,
  getPartnerSettlementDetail,
} = require('../../controllers/minuteman/settlementController');
const {
  protect,
  authorizeAdmin,
  authorizeMasterAdmin,
  authorizePartner,
} = require('../../middleware/authMiddleware');

// ---------------------------------------------------------------------
// 1. Master Admin Settlement Management Routes (/api/minuteman/admin/settlements)
// ---------------------------------------------------------------------
router.get('/admin/settlements/health', protect, authorizeMasterAdmin, getSettlementHealth);
router.get('/admin/settlements/config', protect, authorizeMasterAdmin, getSettlementConfig);
router.put('/admin/settlements/config', protect, authorizeMasterAdmin, updateSettlementConfig);
router.post('/admin/settlements/config/confirm', protect, authorizeMasterAdmin, confirmSettlementConfig);
router.post('/admin/settlements/generate', protect, authorizeMasterAdmin, generateSettlementBatches);
router.get('/admin/settlements', protect, authorizeMasterAdmin, getSettlementBatches);
router.get('/admin/settlements/:id', protect, authorizeMasterAdmin, getSettlementBatchById);
router.post('/admin/settlements/:id/submit-review', protect, authorizeMasterAdmin, submitBatchForReview);
router.post('/admin/settlements/:id/approve', protect, authorizeMasterAdmin, approveSettlementBatch);
router.post('/admin/settlements/:id/reject', protect, authorizeMasterAdmin, rejectSettlementBatch);
router.post('/admin/settlements/:id/cancel', protect, authorizeMasterAdmin, cancelSettlementBatch);
router.post('/admin/settlements/:id/record-payout', protect, authorizeMasterAdmin, recordManualPayout);
router.get('/admin/settlements/:id/audit', protect, authorizeMasterAdmin, getBatchAudit);

// Earning hold controls & partner counter reconciliation
router.post('/admin/earnings/:id/hold', protect, authorizeMasterAdmin, holdEarning);
router.post('/admin/earnings/:id/release-hold', protect, authorizeMasterAdmin, releaseEarningHold);
router.post('/admin/partners/:id/reconcile-counters', protect, authorizeMasterAdmin, reconcilePartnerCounters);

// ---------------------------------------------------------------------
// 2. Delivery Partner Earnings & Settlements Routes (/api/minuteman/partner)
// ---------------------------------------------------------------------
router.get('/partner/earnings', protect, authorizePartner({ allowUnapproved: true }), getPartnerEarnings);
router.get('/partner/settlements', protect, authorizePartner({ allowUnapproved: true }), getPartnerSettlements);
router.get('/partner/settlements/:id', protect, authorizePartner({ allowUnapproved: true }), getPartnerSettlementDetail);

module.exports = router;
