const { validateCart } = require('../../services/minuteman/cartValidationService');

// @desc    Validate cart items against live inventory and prices (No reservations created)
// @route   POST /api/minuteman/cart/validate
// @access  Public / Authenticated
const validateCartController = async (req, res) => {
  try {
    const { items, destinationHostelId, destinationBlockId } = req.body;

    if (!items || !Array.isArray(items)) {
      return res.status(400).json({
        success: false,
        message: 'items array is required in request body',
      });
    }

    const result = await validateCart({
      user: req.user,
      items,
      destinationHostelId,
      destinationBlockId,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  validateCartController,
};
