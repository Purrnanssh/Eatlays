const express = require('express');
const router = express.Router();
const {
  getAllHostels,
  getHostelById,
  createHostel,
  updateHostel,
  deleteHostel,
  getBlocksByHostel,
  getBlockById,
  createBlock,
  updateBlock,
  deleteBlock,
  getAllLocations,
  getLocationById,
  createLocation,
  updateLocation,
  deleteLocation,
} = require('../../controllers/minuteman/hostelController');
const {
  getMyDestination,
  updateMyDestination,
} = require('../../controllers/minuteman/destinationController');
const { protect, authorizeAdmin } = require('../../middleware/authMiddleware');

// Destination resolution & assignment
router.get('/my-destination', protect, getMyDestination);
router.put('/my-destination', protect, updateMyDestination);

// Public/Student routes
router.get('/hostels', getAllHostels);
router.get('/hostels/:id', getHostelById);
router.get('/hostels/:hostelId/blocks', getBlocksByHostel);
router.get('/blocks/:id', getBlockById);
router.get('/locations', getAllLocations);
router.get('/locations/:id', getLocationById);

// Admin routes (Protected, Admin only)
router.post('/admin/hostels', protect, authorizeAdmin, createHostel);
router.put('/admin/hostels/:id', protect, authorizeAdmin, updateHostel);
router.delete('/admin/hostels/:id', protect, authorizeAdmin, deleteHostel);

router.post('/admin/blocks', protect, authorizeAdmin, createBlock);
router.put('/admin/blocks/:id', protect, authorizeAdmin, updateBlock);
router.delete('/admin/blocks/:id', protect, authorizeAdmin, deleteBlock);

router.post('/admin/locations', protect, authorizeAdmin, createLocation);
router.put('/admin/locations/:id', protect, authorizeAdmin, updateLocation);
router.delete('/admin/locations/:id', protect, authorizeAdmin, deleteLocation);

module.exports = router;
