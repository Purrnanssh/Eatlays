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

const handleProfileUpload = (req, res, next) => {
  const multiFieldUpload = upload.fields([
    { name: 'image', maxCount: 1 },
    { name: 'profileImage', maxCount: 1 },
  ]);

  multiFieldUpload(req, res, (err) => {
    if (err) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Profile image must be under 5MB'
          : err.code === 'LIMIT_UNEXPECTED_FILE'
          ? 'Invalid upload field name. Use "image" (or legacy "profileImage").'
          : err.message || 'Invalid profile image upload';
      return res.status(status).json({ message });
    }

    req.file = req.files?.image?.[0] || req.files?.profileImage?.[0] || null;
    return next();
  });
};

router.route('/')
  .get(protect, getProfile)
  .put(protect, updateProfile);

router.route('/preferences')
  .put(protect, updatePreferences);

router.route('/image')
  .post(protect, handleProfileUpload, uploadProfileImage)
  .delete(protect, deleteProfileImage);

module.exports = router;
