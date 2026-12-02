const express = require('express');
const router = express.Router();
const {
  applyForPartner,
  getApplicationStatus,
  getPartnerProfile,
  updatePartnerProfile,
  toggleAvailability,
  requestDeactivation,
  checkOwnEligibility,
  getAssignedOrders,
  getDeliveryHistory,
  getAvailableOrders,
  acceptAssignment,
  rejectAssignment,
  getPartnerNotifications,
  adminGetAllPartners,
  adminGetPartnerDetails,
  adminApprovePartner,
  adminRejectPartner,
  adminSuspendPartner,
  adminReactivatePartner,
  adminChangeAssignment,
  adminConfigurePartner,
  adminReviewPartner,
  adminGetEarnings,
  adminProcessPayout,
} = require('../../controllers/minuteman/partnerController');
const {
  protect,
  authorizeRoles,
  authorizeAdmin,
  authorizeMasterAdmin,
  authorizePartner,
} = require('../../middleware/authMiddleware');

// -------------------------------------------------------------
// Partner-facing routes (Authenticated student / resident / delivery partner)
// -------------------------------------------------------------
const CAMPUS_PARTNER_APPLICANT_ROLES = ['STUDENT', 'TEACHER', 'VISITOR', 'DELIVERY_PARTNER'];

router.post('/partner/apply', protect, authorizeRoles(CAMPUS_PARTNER_APPLICANT_ROLES), applyForPartner);
router.get('/partner/application-status', protect, authorizeRoles(CAMPUS_PARTNER_APPLICANT_ROLES), getApplicationStatus);
router.get('/partner/profile', protect, authorizeRoles(CAMPUS_PARTNER_APPLICANT_ROLES), getPartnerProfile);
router.put('/partner/profile', protect, authorizePartner({ allowUnapproved: true }), updatePartnerProfile);
router.post('/partner/toggle-status', protect, authorizePartner(), toggleAvailability);
router.post('/partner/availability', protect, authorizePartner(), toggleAvailability);
router.post('/partner/deactivate', protect, authorizePartner({ allowUnapproved: true }), requestDeactivation);
router.get('/partner/eligibility', protect, authorizePartner({ allowUnapproved: true }), checkOwnEligibility);

// Order & history endpoints (verified persisted MinuteManPartner + ownership in controllers)
router.get('/partner/orders/available', protect, authorizePartner(), getAvailableOrders);
router.get('/partner/orders/active', protect, authorizePartner(), getAssignedOrders);
router.get('/partner/orders/history', protect, authorizePartner({ allowUnapproved: true }), getDeliveryHistory);
router.post('/partner/orders/:id/accept', protect, authorizePartner(), acceptAssignment);
router.post('/partner/orders/:id/reject', protect, authorizePartner(), rejectAssignment);
router.get('/partner/notifications', protect, authorizePartner({ allowUnapproved: true }), getPartnerNotifications);

// -------------------------------------------------------------
// Admin partner management routes (/api/minuteman/admin/partners)
// -------------------------------------------------------------
router.get('/admin/partners', protect, authorizeAdmin, adminGetAllPartners);
router.get('/admin/partners/:id', protect, authorizeAdmin, adminGetPartnerDetails);
router.post('/admin/partners/:id/approve', protect, authorizeAdmin, adminApprovePartner);
router.post('/admin/partners/:id/reject', protect, authorizeAdmin, adminRejectPartner);
router.post('/admin/partners/:id/suspend', protect, authorizeAdmin, adminSuspendPartner);
router.post('/admin/partners/:id/reactivate', protect, authorizeAdmin, adminReactivatePartner);
router.put('/admin/partners/:id/assignment', protect, authorizeAdmin, adminChangeAssignment);
router.put('/admin/partners/:id/config', protect, authorizeAdmin, adminConfigurePartner);
router.put('/admin/partners/:id/review', protect, authorizeAdmin, adminReviewPartner);

// Admin earnings & payouts
router.get('/admin/earnings', protect, authorizeMasterAdmin, adminGetEarnings);
router.post('/admin/earnings/:id/payout', protect, authorizeMasterAdmin, adminProcessPayout);

module.exports = router;
