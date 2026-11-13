const express = require('express');
const router = express.Router();
const { 
  recordConsent,
  getPrivacyPreferences,
  updateMarketingPreferences,
  getConsentHistory,
  exportUserData,
  submitPrivacyRequest,
} = require('../controllers/privacyController');
const { protect } = require('../middleware/authMiddleware');

// All privacy routes require authentication
router.route('/consent')
  .post(protect, recordConsent);

router.route('/preferences')
  .get(protect, getPrivacyPreferences)
  .put(protect, updateMarketingPreferences);

router.route('/history')
  .get(protect, getConsentHistory);

router.route('/export')
  .get(protect, exportUserData);

router.route('/request')
  .post(protect, submitPrivacyRequest);

module.exports = router;

