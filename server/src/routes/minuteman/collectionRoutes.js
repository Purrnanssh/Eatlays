const express = require('express');
const router = express.Router();
const {
  getCollectionAmount,
  submitPartnerCollection,
  confirmStudentCollection,
  disputeStudentCollection,
  getCollectionByOrder,
  adminGetCollections,
  adminGetCollectionById,
  adminConfirmCollection,
  adminDisputeCollection,
  adminResolveCollection,
} = require('../../controllers/minuteman/collectionController');
const { protect, authorizeAdmin, authorizeMasterAdmin, authorizePartner } = require('../../middleware/authMiddleware');

// General / Authenticated collection routes
router.get('/collections/amount/:orderId', protect, getCollectionAmount);
router.get('/collections/order/:orderId', protect, getCollectionByOrder);

// Partner collection routes
router.post('/collections/partner/submit', protect, authorizePartner(), submitPartnerCollection);

// Student collection confirmation / dispute routes
router.post('/collections/student/confirm', protect, confirmStudentCollection);
router.post('/collections/student/dispute', protect, disputeStudentCollection);

// Master Admin collection management routes
router.get('/admin/collections', protect, authorizeMasterAdmin, adminGetCollections);
router.get('/admin/collections/:id', protect, authorizeMasterAdmin, adminGetCollectionById);
router.post('/admin/collections/:id/confirm', protect, authorizeMasterAdmin, adminConfirmCollection);
router.post('/admin/collections/:id/dispute', protect, authorizeMasterAdmin, adminDisputeCollection);
router.post('/admin/collections/:id/resolve', protect, authorizeMasterAdmin, adminResolveCollection);

module.exports = router;
