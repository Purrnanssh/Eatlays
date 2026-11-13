const User = require('../models/User');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../../../public/uploads/profiles');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer config for profile image upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'profile-' + req.user._id + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedFileTypes = /jpeg|jpg|png|webp|gif/;
  const extname = allowedFileTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedFileTypes.test(file.mimetype);

  if (extname || mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files (jpeg, jpg, png, webp, gif) are allowed!'));
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter
});

// @desc    Get user profile
// @route   GET /api/profile
// @access  Private
const getProfile = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState === 1) {
      try {
        const user = await User.findById(req.user._id).select('-password');
        if (user) return res.json(user);
      } catch (e) {
        console.warn('DB lookup failed in getProfile, using session user');
      }
    }
    if (req.user) {
      return res.json(req.user);
    }
    res.status(404).json({ message: 'User not found' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState === 1) {
      try {
        const user = await User.findById(req.user._id);
        if (user) {
          if (req.body.name) user.name = req.body.name.trim();
          if (req.body.age !== undefined && req.body.age !== '') user.age = Number(req.body.age);
          if (req.body.gender) user.gender = req.body.gender;
          if (req.body.registrationNumber !== undefined) user.registrationNumber = req.body.registrationNumber.trim().toUpperCase();
          if (req.body.college) user.college = req.body.college.trim();
          if (req.body.department !== undefined) user.department = req.body.department.trim();

          if (req.body.password) {
            user.password = req.body.password;
          }

          const updatedUser = await user.save();
          const userObj = updatedUser.toObject();
          delete userObj.password;

          return res.json(userObj);
        }
      } catch (e) {
        console.warn('DB save failed in updateProfile, returning merged session');
      }
    }

    // Fallback response with updated fields
    const updated = {
      ...req.user,
      name: req.body.name ? req.body.name.trim() : req.user.name,
      age: req.body.age ? Number(req.body.age) : req.user.age,
      gender: req.body.gender || req.user.gender,
      registrationNumber: req.body.registrationNumber ? req.body.registrationNumber.trim().toUpperCase() : req.user.registrationNumber,
      college: req.body.college ? req.body.college.trim() : req.user.college,
      department: req.body.department !== undefined ? req.body.department.trim() : req.user.department
    };
    return res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user preferences
// @route   PUT /api/profile/preferences
// @access  Private
const updatePreferences = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState === 1) {
      try {
        const user = await User.findById(req.user._id);
        if (user) {
          if (req.body.department !== undefined) user.department = req.body.department;
          if (req.body.favoriteFoods !== undefined) user.favoriteFoods = req.body.favoriteFoods;
          if (req.body.favoriteFoodOutlets !== undefined) user.favoriteFoodOutlets = req.body.favoriteFoodOutlets;

          const updatedUser = await user.save();
          const userObj = updatedUser.toObject();
          delete userObj.password;

          return res.json(userObj);
        }
      } catch (e) {
        console.warn('DB save failed in updatePreferences');
      }
    }

    const updated = {
      ...req.user,
      department: req.body.department !== undefined ? req.body.department : req.user.department,
      favoriteFoods: req.body.favoriteFoods !== undefined ? req.body.favoriteFoods : req.user.favoriteFoods,
    };
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Upload profile image
// @route   POST /api/profile/image
// @access  Private
const uploadProfileImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a file' });
    }

    const imageUrl = `/uploads/profiles/${req.file.filename}`;

    const mongoose = require('mongoose');
    if (mongoose.connection.readyState === 1) {
      try {
        const user = await User.findById(req.user._id);
        if (user) {
          if (user.profileImage) {
            const oldPath = path.join(__dirname, '../../../public', user.profileImage);
            if (fs.existsSync(oldPath)) {
              fs.unlinkSync(oldPath);
            }
          }
          user.profileImage = imageUrl;
          const updatedUser = await user.save();
          const userObj = updatedUser.toObject();
          delete userObj.password;

          return res.json({ message: 'Profile image updated', imageUrl, user: userObj });
        }
      } catch (e) {
        console.warn('DB image save failed, image saved to disk');
      }
    }

    const userObj = { ...req.user, profileImage: imageUrl };
    res.json({ message: 'Profile image updated', imageUrl, user: userObj });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete profile image
// @route   DELETE /api/profile/image
// @access  Private
const deleteProfileImage = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.profileImage) {
      const oldPath = path.join(__dirname, '../../../public', user.profileImage);
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
      user.profileImage = null;
      const updatedUser = await user.save();
      const userObj = updatedUser.toObject();
      delete userObj.password;
      return res.json({ message: 'Profile image removed', user: userObj });
    }

    res.json({ message: 'No profile image to remove' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  updatePreferences,
  uploadProfileImage,
  deleteProfileImage,
  upload
};
