const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['STUDENT', 'TEACHER', 'VISITOR', 'VENDOR', 'DELIVERY_PARTNER', 'ADMIN', 'MASTER_ADMIN'],
    default: 'STUDENT',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  tokenVersion: {
    type: Number,
    default: 0,
  },
  collegeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'College',
  },
  outletId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
  },
  college: {
    type: String,
    default: 'Lovely Professional University',
  },
  age: {
    type: Number,
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Non-binary', 'Prefer not to say'],
  },
  registrationNumber: {
    type: String,
    sparse: true,
    unique: true,
  },
  teacherUID: {
    type: String,
    sparse: true,
    unique: true,
  },
  department: {
    type: String,
  },
  favoriteFoods: [{
    type: String,
  }],
  favoriteFoodOutlets: [{
    type: String,
  }],
  profileImage: {
    type: String,
  },
  // Minute Man Residential Assignment
  residentialHostelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManHostel',
  },
  residentialBlockId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MinuteManBlock',
  },
  residentialRoomNumber: {
    type: String,
    trim: true,
  },
  privacyPreferences: {
    marketingConsent: {
      type: Boolean,
      default: false,
    },
    marketingConsentUpdatedAt: {
      type: Date,
      default: Date.now,
    },
    termsAcceptedAt: {
      type: Date,
      default: null,
    },
    privacyPolicyAcknowledgedAt: {
      type: Date,
      default: null,
    },
    policyVersion: {
      type: String,
      default: 'v1.0-draft',
    },
  },
}, {
  timestamps: true,
});

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Encrypt password using bcrypt
userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

const User = mongoose.model('User', userSchema);
module.exports = User;
