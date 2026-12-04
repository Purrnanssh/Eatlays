const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const ConsentRecord = require('../models/ConsentRecord');

const ALLOWED_ROLES = [
  'STUDENT',
  'TEACHER',
  'VISITOR',
  'VENDOR',
  'DELIVERY_PARTNER',
  'ADMIN',
  'MASTER_ADMIN',
];

const PUBLIC_SELF_REGISTRATION_ROLES = ['STUDENT', 'TEACHER', 'VISITOR'];

const generateToken = (id, tokenVersion = 0) => {
  return jwt.sign({ id: id.toString(), tokenVersion }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const { 
      name, email, password, collegeId, role,
      age, gender, college, registrationNumber, teacherUID,
      termsAccepted, privacyPolicyAcknowledged, marketingConsent, policyVersion
    } = req.body;

    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.toLowerCase().trim() : '';

    if (!trimmedName || !normalizedEmail || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    const termsOk = termsAccepted === true || termsAccepted === 'true';
    const privacyOk = privacyPolicyAcknowledged === true || privacyPolicyAcknowledged === 'true';
    if (!termsOk || !privacyOk) {
      return res.status(400).json({ 
        message: 'You must acknowledge the Privacy Notice and accept the Terms & Conditions to register' 
      });
    }

    // Security check: reject attempts to self-assign privileged or operational roles via public signup
    const normalizedRequestedRole = role ? String(role).trim().toUpperCase() : 'STUDENT';
    if (!PUBLIC_SELF_REGISTRATION_ROLES.includes(normalizedRequestedRole)) {
      return res.status(403).json({
        message:
          'Public registration cannot assign privileged or operational roles. Please register as a campus member and use authorized onboarding.',
      });
    }

    // Fail closed when database is unavailable
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: 'Registration service temporarily unavailable. Database connection required.',
      });
    }

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(409).json({ message: 'An account already exists with this email' });
    }

    const assignedRole = normalizedRequestedRole;

    if (registrationNumber) {
      const existingStudent = await User.findOne({ registrationNumber: String(registrationNumber).trim() });
      if (existingStudent) {
        return res.status(409).json({ message: 'Registration number is already in use' });
      }
    }

    if (teacherUID) {
      const existingTeacher = await User.findOne({ teacherUID: String(teacherUID).trim() });
      if (existingTeacher) {
        return res.status(409).json({ message: 'Teacher UID is already in use' });
      }
    }

    const currentVersion = policyVersion || 'v1.0-draft';
    const hasMarketingConsent = marketingConsent === true || marketingConsent === 'true';

    const userData = {
      name: trimmedName,
      email: normalizedEmail,
      password,
      role: assignedRole,
      isActive: true,
      tokenVersion: 0,
      collegeId: collegeId || null,
      college: college || 'Lovely Professional University',
      age: age ? Number(age) : undefined,
      gender,
      privacyPreferences: {
        marketingConsent: hasMarketingConsent,
        marketingConsentUpdatedAt: new Date(),
        termsAcceptedAt: new Date(),
        privacyPolicyAcknowledgedAt: new Date(),
        policyVersion: currentVersion,
      },
    };

    if (registrationNumber) {
      userData.registrationNumber = String(registrationNumber).trim();
    }
    if (teacherUID) {
      userData.teacherUID = String(teacherUID).trim();
    }

    const user = await User.create(userData);

    if (user) {
      const clientIp = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.ip || req.socket?.remoteAddress || null;
      const clientUserAgent = req.headers['user-agent'] || null;

      // Create consent audit records
      try {
        await ConsentRecord.create([
          {
            userId: user._id,
            consentType: 'TERMS_AND_CONDITIONS',
            status: 'GRANTED',
            policyVersion: currentVersion,
            source: 'REGISTRATION_FORM',
            ipAddress: clientIp,
            userAgent: clientUserAgent,
            timestamp: new Date(),
          },
          {
            userId: user._id,
            consentType: 'PRIVACY_NOTICE_ACKNOWLEDGEMENT',
            status: 'GRANTED',
            policyVersion: currentVersion,
            source: 'REGISTRATION_FORM',
            ipAddress: clientIp,
            userAgent: clientUserAgent,
            timestamp: new Date(),
          },
          {
            userId: user._id,
            consentType: 'MARKETING_COMMUNICATIONS',
            status: hasMarketingConsent ? 'GRANTED' : 'DECLINED',
            policyVersion: currentVersion,
            source: 'REGISTRATION_FORM',
            ipAddress: clientIp,
            userAgent: clientUserAgent,
            timestamp: new Date(),
          },
        ]);
      } catch (consentErr) {
        console.warn('Failed to record initial consent audit records:', consentErr.message);
      }

      const newUser = user.toObject();
      delete newUser.password;
      
      res.status(201).json({
        ...newUser,
        token: generateToken(user._id, user.tokenVersion || 0),
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        message: 'An account already exists with this email or campus identifier.',
      });
    }
    if (error?.name === 'ValidationError') {
      return res.status(400).json({
        message: 'Invalid registration data. Please verify all submitted fields.',
      });
    }
    if (
      mongoose.connection.readyState !== 1 ||
      error?.name === 'MongoNetworkError' ||
      error?.name === 'MongoServerSelectionError'
    ) {
      return res.status(503).json({
        message: 'Registration service temporarily unavailable. Database connection required.',
      });
    }
    return res.status(500).json({ message: 'Registration failed. Please verify submitted fields.' });
  }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Strict fail-closed policy: never allow passwordless or mock fallback login when DB is disconnected
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: 'Authentication service unavailable. Please try again shortly.',
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();

    let user;
    try {
      user = await User.findOne({ email: normalizedEmail });
    } catch (dbErr) {
      return res.status(503).json({
        message: 'Authentication service temporarily unavailable.',
      });
    }

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.isActive === false) {
      return res.status(403).json({ message: 'Account is deactivated. Please contact an administrator.' });
    }

    if (!ALLOWED_ROLES.includes(user.role)) {
      return res.status(403).json({ message: 'Account role is invalid or unauthorized.' });
    }

    const userData = user.toObject();
    delete userData.password;

    return res.json({
      ...userData,
      token: generateToken(user._id, user.tokenVersion || 0),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Authentication error' });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/me
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: 'Authentication service unavailable.' });
    }

    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (user.isActive === false) {
      return res.status(403).json({ message: 'Account is deactivated' });
    }

    return res.json(user);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load profile' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  ALLOWED_ROLES,
  PUBLIC_SELF_REGISTRATION_ROLES,
};
