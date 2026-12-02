const express = require('express');
const router = express.Router();
const { validateCartController } = require('../../controllers/minuteman/cartController');
const { protect } = require('../../middleware/authMiddleware');

// Optional authentication middleware:
// If Bearer token is provided, verify it and attach req.user.
// If no token is provided, proceed without error (for guest browsing / explicit destinations).
const optionalProtect = (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    return protect(req, res, next);
  }
  next();
};

// @route   POST /api/minuteman/cart/validate
router.post('/validate', optionalProtect, validateCartController);
router.post('/cart/validate', optionalProtect, validateCartController);

module.exports = router;
