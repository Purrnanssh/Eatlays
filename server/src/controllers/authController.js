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

const ALLOWED_GENDERS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];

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

    const assignedRole = normalizedRequestedRole;

    let validatedAge = undefined;
    if (age !== undefined && age !== null && String(age).trim() !== '') {
      const numericAge = Number(age);
      if (!Number.isInteger(numericAge) || numericAge < 13 || numericAge > 120) {
        return res.status(400).json({ message: 'Please enter a valid age between 13 and 120' });
      }
      validatedAge = numericAge;
    }

    const normalizedGender =
      gender !== undefined && gender !== null && String(gender).trim() !== ''
        ? String(gender).trim()
        : undefined;
    if (normalizedGender !== undefined && !ALLOWED_GENDERS.includes(normalizedGender)) {
      return res.status(400).json({
        message: `Invalid gender value. Allowed: ${ALLOWED_GENDERS.join(', ')}`,
      });
    }

    const cleanRegNo =
      registrationNumber !== undefined && registrationNumber !== null
        ? String(registrationNumber).trim().toUpperCase()
        : '';
    const cleanTeacherUid =
      teacherUID !== undefined && teacherUID !== null
        ? String(teacherUID).trim().toUpperCase()
        : '';

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(409).json({ message: 'An account already exists with this email' });
    }

    if (cleanRegNo) {
      const existingStudent = await User.findOne({ registrationNumber: cleanRegNo });
      if (existingStudent) {
        return res.status(409).json({ message: 'Registration number is already in use' });
      }
    }

    if (cleanTeacherUid) {
      const existingTeacher = await User.findOne({ teacherUID: cleanTeacherUid });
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
      college: (college && String(college).trim()) || 'Lovely Professional University',
      ...(validatedAge !== undefined ? { age: validatedAge } : {}),
      ...(normalizedGender !== undefined ? { gender: normalizedGender } : {}),
      privacyPreferences: {
        marketingConsent: hasMarketingConsent,
        marketingConsentUpdatedAt: new Date(),
        termsAcceptedAt: new Date(),
        privacyPolicyAcknowledgedAt: new Date(),
        policyVersion: currentVersion,
      },
    };

    if (cleanRegNo) {
      userData.registrationNumber = cleanRegNo;
    }
    if (cleanTeacherUid) {
      userData.teacherUID = cleanTeacherUid;
    }

    const user = await User.create(userData);

    if (user) {
      const clientIp = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.ip || req.socket?.remoteAddress || null;
      const clientUserAgent = req.headers['user-agent'] || null;

      // Persist mandatory initial consent audit records; roll back user if consent persistence fails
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
        if (typeof User.deleteOne === 'function') {
          await User.deleteOne({ _id: user._id }).catch(() => {});
        }
        consentErr.isConsentPersistenceError = true;
        throw consentErr;
      }

      const newUser = user.toObject();
      delete newUser.password;

      return res.status(201).json({
        ...newUser,
        token: generateToken(user._id, user.tokenVersion || 0),
      });
    } else {
      return res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    if (error?.code === 11000) {
      const dupField = Object.keys(error?.keyPattern || error?.keyValue || {})[0];
      const msg =
        dupField === 'registrationNumber'
          ? 'Registration number is already in use'
          : dupField === 'teacherUID'
            ? 'Teacher UID is already in use'
            : 'An account already exists with this email';
      return res.status(409).json({ message: msg });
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
    if (error?.isConsentPersistenceError) {
      return res.status(500).json({
        message: 'Registration could not be completed while saving consent records. Please try again.',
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
