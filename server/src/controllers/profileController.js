const mongoose = require('mongoose');
const User = require('../models/User');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../../../public/uploads/profiles');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const ALLOWED_EXTENSIONS = new Set(['.jpeg', '.jpg', '.png', '.webp', '.gif']);

// Multer config for profile image upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    // Derive safe extension from validated MIME type map; never trust raw client filename
    const safeExt = MIME_TO_EXT[(file.mimetype || '').toLowerCase()] || '.jpg';
    const userIdPart = req.user?._id ? String(req.user._id).replace(/[^a-zA-Z0-9]/g, '') : 'anon';
    cb(null, `profile-${userIdPart}-${uniqueSuffix}${safeExt}`);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mimetype = (file.mimetype || '').toLowerCase();
  const validExt = ALLOWED_EXTENSIONS.has(ext);
  const validMime = Object.prototype.hasOwnProperty.call(MIME_TO_EXT, mimetype);

  if (validExt && validMime) {
    return cb(null, true);
  }
  const err = new Error('Only image files (jpeg, jpg, png, webp, gif) are allowed!');
  err.statusCode = 400;
  return cb(err);
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter,
});

// @desc    Get user profile
// @route   GET /api/profile
// @access  Private
const getProfile = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Profile service unavailable' });
    }
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.json(user);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load profile' });
  }
};

// @desc    Update user profile
// @route   PUT /api/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Profile service unavailable' });
    }
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (req.body.name) user.name = String(req.body.name).trim();
    if (req.body.age !== undefined && req.body.age !== '') user.age = Number(req.body.age);
    if (req.body.gender) user.gender = req.body.gender;
    if (req.body.registrationNumber !== undefined) {
      user.registrationNumber = String(req.body.registrationNumber).trim().toUpperCase();
    }
    if (req.body.college) user.college = String(req.body.college).trim();
    if (req.body.department !== undefined) user.department = String(req.body.department).trim();

    if (req.body.password) {
      user.password = req.body.password;
      user.tokenVersion = (user.tokenVersion || 0) + 1;
    }

    const updatedUser = await user.save();
    const userObj = updatedUser.toObject();
    delete userObj.password;

    return res.json(userObj);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update profile' });
  }
};

// @desc    Update user preferences
// @route   PUT /api/profile/preferences
// @access  Private
const updatePreferences = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Profile service unavailable' });
    }
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (req.body.department !== undefined) user.department = req.body.department;
    if (req.body.favoriteFoods !== undefined) user.favoriteFoods = req.body.favoriteFoods;
    if (req.body.favoriteFoodOutlets !== undefined) user.favoriteFoodOutlets = req.body.favoriteFoodOutlets;

    const updatedUser = await user.save();
    const userObj = updatedUser.toObject();
    delete userObj.password;

    return res.json(userObj);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update preferences' });
  }
};

// @desc    Upload profile image
// @route   POST /api/profile/image
// @access  Private
const uploadProfileImage = async (req, res) => {
  try {
    const uploadedFile =
      req.file ||
      req.files?.image?.[0] ||
      req.files?.profileImage?.[0];

    if (!uploadedFile) {
      return res.status(400).json({ message: 'Please upload a valid image file (jpeg, jpg, png, webp, gif)' });
    }

    if (mongoose.connection.readyState !== 1) {
      if (uploadedFile.path && fs.existsSync(uploadedFile.path)) {
        fs.unlinkSync(uploadedFile.path);
      }
      return res.status(503).json({ message: 'Profile service unavailable' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      if (uploadedFile.path && fs.existsSync(uploadedFile.path)) {
        fs.unlinkSync(uploadedFile.path);
      }
      return res.status(404).json({ message: 'User not found' });
    }

    const imageUrl = `/uploads/profiles/${path.basename(uploadedFile.filename)}`;

    if (user.profileImage) {
      const oldFilename = path.basename(user.profileImage);
      const oldPath = path.join(uploadDir, oldFilename);
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }

    user.profileImage = imageUrl;
    const updatedUser = await user.save();
    const userObj = updatedUser.toObject();
    delete userObj.password;

    return res.json({ message: 'Profile image updated', imageUrl, user: userObj });
  } catch (error) {
    return res.status(500).json({ message: 'Profile image upload failed' });
  }
};

// @desc    Delete profile image
// @route   DELETE /api/profile/image
// @access  Private
const deleteProfileImage = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Profile service unavailable' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.profileImage) {
      const oldFilename = path.basename(user.profileImage);
      const oldPath = path.join(uploadDir, oldFilename);
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
      user.profileImage = null;
      const updatedUser = await user.save();
      const userObj = updatedUser.toObject();
      delete userObj.password;
      return res.json({ message: 'Profile image removed', user: userObj });
    }

    return res.json({ message: 'No profile image to remove' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to remove profile image' });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  updatePreferences,
  uploadProfileImage,
  deleteProfileImage,
  upload,
  ALLOWED_EXTENSIONS,
  MIME_TO_EXT,
};
