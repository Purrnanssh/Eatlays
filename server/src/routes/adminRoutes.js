const express = require('express');
const router = express.Router();
const { getAdminDashboard } = require('../controllers/adminController');
const { protect, authorizeAdmin } = require('../middleware/authMiddleware');

router.route('/dashboard').get(protect, authorizeAdmin, getAdminDashboard);

module.exports = router;
