const express = require('express');
const router = express.Router();
const { 
  getProfile, 
  updateProfile, 
  updatePreferences, 
  uploadProfileImage, 
  deleteProfileImage,
  upload
} = require('../controllers/profileController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, getProfile)
  .put(protect, updateProfile);

router.route('/preferences')
  .put(protect, updatePreferences);

router.route('/image')
  .post(protect, upload.single('image'), uploadProfileImage)
  .delete(protect, deleteProfileImage);

module.exports = router;
