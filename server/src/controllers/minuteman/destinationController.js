const { resolveUserDestination, setUserDestination } = require('../../services/minuteman/destinationService');

// @desc    Get authenticated user's resolved delivery destination & hub
// @route   GET /api/minuteman/my-destination
// @access  Private
const getMyDestination = async (req, res) => {
  try {
    const result = await resolveUserDestination(req.user);
    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update / set authenticated user's residential hostel destination
// @route   PUT /api/minuteman/my-destination
// @access  Private
const updateMyDestination = async (req, res) => {
  try {
    const { hostelId, blockId, roomNumber } = req.body;
    const result = await setUserDestination(req.user, { hostelId, blockId, roomNumber });
    res.json({
      success: true,
      message: 'Residential destination successfully updated',
      data: result,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  getMyDestination,
  updateMyDestination,
};
