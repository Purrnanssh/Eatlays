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

const DB_UNAVAILABLE_ERROR_NAMES = new Set([
  'MongoNetworkError',
  'MongoNetworkTimeoutError',
  'MongoServerSelectionError',
  'MongooseServerSelectionError',
  'MongoWaitQueueTimeoutError',
  'MongoWriteConcernError',
]);

const DB_UNAVAILABLE_ERROR_CODES = new Set([13, 50, 91, 189, 8000, 10107, 13435, 13436]);

const isDatabaseConnectivityOrWriteError = (error) => {
  if (mongoose.connection.readyState !== 1) return true;
  if (!error) return false;
  if (DB_UNAVAILABLE_ERROR_NAMES.has(error.name)) return true;
  if (typeof error.code === 'number' && DB_UNAVAILABLE_ERROR_CODES.has(error.code)) return true;
  return false;
};

const extractMongooseFieldErrors = (error) => {
  const details = [];
  let primaryField = null;

  for (const [field, errDetail] of Object.entries(error?.errors || {})) {
    if (!primaryField) primaryField = field;
    if (field === 'gender') {
      details.push(`Gender must be one of: ${ALLOWED_GENDERS.join(', ')}`);
    } else if (field === 'email') {
      details.push('Please provide a valid email address');
    } else if (field === 'name') {
      details.push('Full name is required');
    } else if (field === 'age') {
      details.push('Please enter a valid age between 13 and 120');
    } else if (field === 'role') {
      details.push('Selected account role is invalid');
    } else if (errDetail?.message) {
      details.push(String(errDetail.message));
    } else {
      details.push(`Invalid value for ${field}`);
    }
  }

  return { details, primaryField };
};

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
      const missingField = !trimmedName ? 'name' : !normalizedEmail ? 'email' : 'password';
      return res.status(400).json({ message: 'Name, email, and password are required', field: missingField });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address', field: 'email' });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long', field: 'password' });
    }

    const termsOk = termsAccepted === true || termsAccepted === 'true';
    const privacyOk = privacyPolicyAcknowledged === true || privacyPolicyAcknowledged === 'true';
    if (!termsOk || !privacyOk) {
      return res.status(400).json({ 
        message: 'You must acknowledge the Privacy Notice and accept the Terms & Conditions to register',
        field: !termsOk ? 'termsAccepted' : 'privacyPolicyAcknowledged',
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
        errorCode: 'DB_UNAVAILABLE',
      });
    }

    const assignedRole = normalizedRequestedRole;

    let validatedAge = undefined;
    if (age !== undefined && age !== null && String(age).trim() !== '') {
      const numericAge = Number(age);
      if (!Number.isInteger(numericAge) || numericAge < 13 || numericAge > 120) {
        return res.status(400).json({
          message: 'Please enter a valid age between 13 and 120',
          field: 'age',
        });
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
        field: 'gender',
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
      return res.status(409).json({
        message: 'An account already exists with this email',
        field: 'email',
      });
    }

    if (cleanRegNo) {
      const existingStudent = await User.findOne({ registrationNumber: cleanRegNo });
      if (existingStudent) {
        return res.status(409).json({
          message: 'Registration number is already in use',
          field: 'registrationNumber',
        });
      }
    }

    if (cleanTeacherUid) {
      const existingTeacher = await User.findOne({ teacherUID: cleanTeacherUid });
      if (existingTeacher) {
        return res.status(409).json({
          message: 'Teacher UID is already in use',
          field: 'teacherUID',
        });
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
    console.error('[Auth] registerUser error:', {
      name: error?.name || 'Error',
      code: error?.code ?? null,
      readyState: mongoose.connection.readyState,
      isConsentPersistenceError: Boolean(error?.isConsentPersistenceError),
      message: error?.message ? String(error.message).slice(0, 200) : 'Unknown error',
    });

    if (error?.code === 11000) {
      const dupField = Object.keys(error?.keyPattern || error?.keyValue || {})[0] || 'email';
      const msg =
        dupField === 'registrationNumber'
          ? 'Registration number is already in use'
          : dupField === 'teacherUID'
            ? 'Teacher UID is already in use'
            : 'An account already exists with this email';
      return res.status(409).json({ message: msg, field: dupField });
    }
    if (error?.name === 'ValidationError') {
      const { details, primaryField } = extractMongooseFieldErrors(error);
      return res.status(400).json({
        message: details[0] || 'Submitted registration fields failed validation.',
        errors: details,
        ...(primaryField ? { field: primaryField } : {}),
      });
    }
    if (error?.name === 'CastError') {
      return res.status(400).json({
        message: `Invalid value format for ${error.path || 'submitted field'}.`,
        ...(error.path ? { field: error.path } : {}),
      });
    }
    if (error?.code === 121) {
      return res.status(400).json({
        message: 'Submitted registration data violated database validation rules.',
      });
    }
    if (isDatabaseConnectivityOrWriteError(error)) {
      const errorCode =
        error?.code === 13
          ? 'DB_WRITE_DENIED'
          : error?.code === 8000
            ? 'DB_CLUSTER_UNAVAILABLE'
            : 'DB_UNAVAILABLE';
      const message =
        error?.code === 13
          ? 'Registration database write access is not permitted on the server (503). Please contact an administrator.'
          : error?.code === 8000
            ? 'Registration database storage quota or cluster tier is currently unavailable (503). Please contact an administrator.'
            : 'Registration service temporarily unavailable due to database connectivity. Please try again shortly.';
      return res.status(503).json({
        message,
        errorCode,
      });
    }
    if (error?.isConsentPersistenceError) {
      return res.status(500).json({
        message: 'Registration could not be completed while saving consent records. Please try again.',
        errorCode: 'CONSENT_PERSISTENCE_FAILED',
      });
    }
    const errTag = `${error?.name || 'InternalError'}${error?.code !== undefined ? `:${error.code}` : ''}`;
    return res.status(500).json({
      message: `Unexpected server error during registration (${errTag}). Please try again shortly.`,
      errorCode: 'REGISTRATION_INTERNAL_ERROR',
    });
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
