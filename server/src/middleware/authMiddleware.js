const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');

const VALID_ROLES = [
  'STUDENT',
  'TEACHER',
  'VISITOR',
  'VENDOR',
  'DELIVERY_PARTNER',
  'ADMIN',
  'MASTER_ADMIN',
];

const protect = async (req, res, next) => {
  if (!req.headers.authorization || !req.headers.authorization.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }

  const token = req.headers.authorization.split(' ')[1];
  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Not authorized, token expired' });
    }
    return res.status(401).json({ message: 'Not authorized, token failed' });
  }

  if (!decoded || !decoded.id || !mongoose.Types.ObjectId.isValid(decoded.id)) {
    return res.status(401).json({ message: 'Not authorized, invalid token subject' });
  }

  // Fail closed when DB is unavailable: never fabricate synthetic user identities
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: 'Authentication service unavailable' });
  }

  let user;
  try {
    user = await User.findById(decoded.id).select('-password');
  } catch (dbErr) {
    return res.status(503).json({ message: 'Authentication service unavailable' });
  }

  if (!user) {
    return res.status(401).json({ message: 'Not authorized, user no longer exists' });
  }

  if (user.isActive === false) {
    return res.status(403).json({ message: 'Account is deactivated' });
  }

  if (!VALID_ROLES.includes(user.role)) {
    return res.status(403).json({ message: 'Not authorized, invalid user role' });
  }

  // Invalidate old sessions when password changes or tokenVersion is rotated
  if ((decoded.tokenVersion || 0) !== (user.tokenVersion || 0)) {
    return res.status(401).json({ message: 'Session expired. Please sign in again.' });
  }

  req.user = user;
  return next();
};

const authorizeRoles = (...allowedRoles) => {
  const normalized = allowedRoles.flat();
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authorized, no user context' });
    }
    if (!normalized.includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized for this resource' });
    }
    return next();
  };
};

const authorizeVendor = (req, res, next) => {
  if (req.user && ['VENDOR', 'ADMIN', 'MASTER_ADMIN'].includes(req.user.role)) {
    return next();
  }
  return res.status(403).json({ message: 'Not authorized as a vendor' });
};

const authorizeAdmin = (req, res, next) => {
  if (req.user && ['ADMIN', 'MASTER_ADMIN'].includes(req.user.role)) {
    return next();
  }
  return res.status(403).json({ message: 'Not authorized as an admin' });
};

const authorizeMasterAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'MASTER_ADMIN') {
    return next();
  }
  return res.status(403).json({ message: 'Not authorized as Master Admin. Financial operations restricted.' });
};

/**
 * Authorize Delivery Partner endpoints:
 * - Restricts access strictly to DELIVERY_PARTNER or campus member roles linked to a persisted MinuteManPartner record.
 * - Explicitly blocks VENDOR, ADMIN, and MASTER_ADMIN from impersonating partners.
 * - Verifies approval/suspension/active state unless allowUnapproved is specified for read-only history/ledger access.
 */
const authorizePartner = ({ allowUnapproved = false } = {}) => async (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authorized, no user context' });
  }

  if (!['DELIVERY_PARTNER', 'STUDENT', 'TEACHER', 'VISITOR'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Not authorized for delivery partner operations' });
  }

  try {
    const MinuteManPartner = require('../models/minuteman/MinuteManPartner');
    const partner = await MinuteManPartner.findOne({ userId: req.user._id });
    if (!partner) {
      return res.status(404).json({ message: 'Delivery partner profile not found' });
    }

    if (!allowUnapproved) {
      const isApproved =
        partner.verificationStatus === 'APPROVED' &&
        partner.applicationStatus === 'APPROVED' &&
        !partner.isSuspended &&
        partner.isActive !== false;

      if (!isApproved) {
        return res.status(403).json({
          message: 'Delivery partner account is not approved or is currently suspended/inactive',
        });
      }
    }

    req.partner = partner;
    return next();
  } catch (error) {
    return res.status(503).json({ message: 'Failed to verify delivery partner authorization' });
  }
};

module.exports = {
  protect,
  authorizeRoles,
  authorizeVendor,
  authorizeAdmin,
  authorizeMasterAdmin,
  authorizePartner,
  VALID_ROLES,
};
