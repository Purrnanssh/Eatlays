const express = require('express');
const router = express.Router();
const { getDemoPaymentConfig, processDemoPayment } = require('../controllers/demoPaymentController');
const { protect } = require('../middleware/authMiddleware');

router.get('/config', getDemoPaymentConfig);
router.post('/process', protect, processDemoPayment);

module.exports = router;
