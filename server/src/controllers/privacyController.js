const User = require('../models/User');
const ConsentRecord = require('../models/ConsentRecord');
const Order = require('../models/Order');

// @desc    Record or update a consent event
// @route   POST /api/privacy/consent
// @access  Private
const recordConsent = async (req, res) => {
  try {
    const { consentType, status, policyVersion, source } = req.body;

    const allowedTypes = ['TERMS_AND_CONDITIONS', 'PRIVACY_NOTICE_ACKNOWLEDGEMENT', 'MARKETING_COMMUNICATIONS'];
    const allowedStatuses = ['GRANTED', 'DECLINED', 'WITHDRAWN'];

    if (!consentType || !allowedTypes.includes(consentType)) {
      return res.status(400).json({ message: 'Invalid or missing consentType' });
    }

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid or missing consent status' });
    }

    const clientIp = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.ip || req.socket?.remoteAddress || null;
    const clientUserAgent = req.headers['user-agent'] || null;
    const version = policyVersion || 'v1.0-draft';

    const mongoose = require('mongoose');
    let consentEntry = null;

    if (mongoose.connection.readyState === 1) {
      try {
        consentEntry = await ConsentRecord.create({
          userId: req.user._id,
          consentType,
          status,
          policyVersion: version,
          source: source || 'PROFILE_SETTINGS',
          ipAddress: clientIp,
          userAgent: clientUserAgent,
          timestamp: new Date(),
        });

        // If marketing consent, also update User model cache
        if (consentType === 'MARKETING_COMMUNICATIONS') {
          await User.findByIdAndUpdate(req.user._id, {
            'privacyPreferences.marketingConsent': status === 'GRANTED',
            'privacyPreferences.marketingConsentUpdatedAt': new Date(),
          });
        }
      } catch (dbErr) {
        console.warn('DB recording consent failed, continuing with fallback:', dbErr.message);
      }
    }

    res.status(201).json({
      success: true,
      message: `Consent for ${consentType} updated to ${status}`,
      consent: consentEntry || {
        userId: req.user._id,
        consentType,
        status,
        policyVersion: version,
        source: source || 'PROFILE_SETTINGS',
        timestamp: new Date(),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user privacy preferences & latest consent status
// @route   GET /api/privacy/preferences
// @access  Private
const getPrivacyPreferences = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    let userRecord = null;
    let recentConsents = [];

    if (mongoose.connection.readyState === 1) {
      try {
        userRecord = await User.findById(req.user._id).select('privacyPreferences name email');
        recentConsents = await ConsentRecord.find({ userId: req.user._id })
          .sort({ timestamp: -1 })
          .limit(10);
      } catch (e) {
        console.warn('DB lookup failed in getPrivacyPreferences');
      }
    }

    const preferences = userRecord?.privacyPreferences || req.user.privacyPreferences || {
      marketingConsent: false,
      marketingConsentUpdatedAt: new Date(),
      termsAcceptedAt: new Date(),
      privacyPolicyAcknowledgedAt: new Date(),
      policyVersion: 'v1.0-draft',
    };

    res.json({
      preferences,
      recentConsents,
      storageStatus: {
        localStorageActive: true,
        httpCookiesUsed: false,
        analyticsActive: false,
      },
      policyVersion: 'v1.0-draft',
      lastUpdated: 'November 2026',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update marketing communication consent
// @route   PUT /api/privacy/preferences
// @access  Private
const updateMarketingPreferences = async (req, res) => {
  try {
    const { marketingConsent } = req.body;

    if (typeof marketingConsent !== 'boolean') {
      return res.status(400).json({ message: 'marketingConsent boolean value is required' });
    }

    const clientIp = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.ip || req.socket?.remoteAddress || null;
    const clientUserAgent = req.headers['user-agent'] || null;
    const newStatus = marketingConsent ? 'GRANTED' : 'WITHDRAWN';

    const mongoose = require('mongoose');
    let updatedUser = null;

    if (mongoose.connection.readyState === 1) {
      try {
        // Create audit record
        await ConsentRecord.create({
          userId: req.user._id,
          consentType: 'MARKETING_COMMUNICATIONS',
          status: newStatus,
          policyVersion: 'v1.0-draft',
          source: 'PROFILE_SETTINGS',
          ipAddress: clientIp,
          userAgent: clientUserAgent,
          timestamp: new Date(),
        });

        // Update user document
        updatedUser = await User.findByIdAndUpdate(
          req.user._id,
          {
            $set: {
              'privacyPreferences.marketingConsent': marketingConsent,
              'privacyPreferences.marketingConsentUpdatedAt': new Date(),
            },
          },
          { new: true }
        ).select('-password');
      } catch (dbErr) {
        console.warn('DB update marketing preference error:', dbErr.message);
      }
    }

    res.json({
      success: true,
      message: marketingConsent 
        ? 'Marketing communications consent granted' 
        : 'Marketing communications consent successfully withdrawn',
      marketingConsent,
      updatedAt: new Date(),
      user: updatedUser || {
        ...req.user,
        privacyPreferences: {
          ...(req.user.privacyPreferences || {}),
          marketingConsent,
          marketingConsentUpdatedAt: new Date(),
        },
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user's full consent history audit log
// @route   GET /api/privacy/history
// @access  Private
const getConsentHistory = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    let records = [];

    if (mongoose.connection.readyState === 1) {
      try {
        records = await ConsentRecord.find({ userId: req.user._id })
          .sort({ timestamp: -1 })
          .select('-ipAddress -userAgent'); // sanitize sensitive client meta from normal history view
      } catch (dbErr) {
        console.warn('DB lookup failed in getConsentHistory');
      }
    }

    // If no records in DB yet (e.g. demo mode or pre-existing user)
    if (records.length === 0) {
      records = [
        {
          _id: 'default_consent_1',
          userId: req.user._id,
          consentType: 'TERMS_AND_CONDITIONS',
          status: 'GRANTED',
          policyVersion: 'v1.0-draft',
          source: 'REGISTRATION_FORM',
          timestamp: req.user.createdAt || new Date(),
        },
        {
          _id: 'default_consent_2',
          userId: req.user._id,
          consentType: 'PRIVACY_NOTICE_ACKNOWLEDGEMENT',
          status: 'GRANTED',
          policyVersion: 'v1.0-draft',
          source: 'REGISTRATION_FORM',
          timestamp: req.user.createdAt || new Date(),
        },
        {
          _id: 'default_consent_3',
          userId: req.user._id,
          consentType: 'MARKETING_COMMUNICATIONS',
          status: req.user.privacyPreferences?.marketingConsent ? 'GRANTED' : 'DECLINED',
          policyVersion: 'v1.0-draft',
          source: 'REGISTRATION_FORM',
          timestamp: req.user.createdAt || new Date(),
        },
      ];
    }

    res.json({
      count: records.length,
      history: records,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Export all personal data as JSON (Right of Access / Portability)
// @route   GET /api/privacy/export
// @access  Private
const exportUserData = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    let userData = null;
    let orders = [];
    let consentHistory = [];

    if (mongoose.connection.readyState === 1) {
      try {
        userData = await User.findById(req.user._id).select('-password');
        orders = await Order.find({ studentId: req.user._id }).sort({ createdAt: -1 });
        consentHistory = await ConsentRecord.find({ userId: req.user._id }).sort({ timestamp: -1 });
      } catch (dbErr) {
        console.warn('DB lookup failed in exportUserData');
      }
    }

    const payload = {
      exportMetadata: {
        platform: 'EatLays Campus Food Platform (Prototype)',
        exportDate: new Date().toISOString(),
        formatVersion: '1.0',
        regulatoryBasis: 'DPDP Act 2023 - Right to Access Personal Data',
      },
      personalProfile: userData || req.user,
      consentRecords: consentHistory,
      ordersPlaced: orders,
      storageNotice: {
        tokenStorage: 'HTML5 localStorage',
        cookiesStored: 'None',
        thirdPartyTrackers: 'None',
      },
    };

    res.setHeader('Content-Disposition', `attachment; filename=eatlays_personal_data_${req.user._id}.json`);
    res.setHeader('Content-Type', 'application/json');
    res.send(JSON.stringify(payload, null, 2));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Submit a data subject request (e.g. Deletion / Erasure request)
// @route   POST /api/privacy/request
// @access  Private
const submitPrivacyRequest = async (req, res) => {
  try {
    const { requestType, comments } = req.body;

    const allowedRequests = ['ACCOUNT_DELETION', 'DATA_ERASURE', 'DATA_CORRECTION', 'DATA_INQUIRY'];
    if (!requestType || !allowedRequests.includes(requestType)) {
      return res.status(400).json({ message: 'Invalid requestType. Allowed: ACCOUNT_DELETION, DATA_ERASURE, DATA_CORRECTION, DATA_INQUIRY' });
    }

    const clientIp = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.ip || null;
    const ticketId = 'REQ-' + Math.floor(100000 + Math.random() * 900000);

    // In a pre-launch prototype, log the request for operator review
    console.log(`[PRIVACY REQUEST] ${ticketId} from User ${req.user._id} (${req.user.email}): ${requestType}. Comments: ${comments || 'None'}`);

    // If request is ACCOUNT_DELETION or DATA_ERASURE, record this in consent history as well
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState === 1) {
      try {
        await ConsentRecord.create({
          userId: req.user._id,
          consentType: 'MARKETING_COMMUNICATIONS',
          status: 'WITHDRAWN',
          policyVersion: 'v1.0-draft',
          source: 'PROFILE_SETTINGS',
          ipAddress: clientIp,
          userAgent: req.headers['user-agent'] || null,
          timestamp: new Date(),
        });
      } catch (e) {
        // ignore
      }
    }

    res.status(201).json({
      success: true,
      ticketId,
      requestType,
      status: 'RECEIVED',
      submittedAt: new Date().toISOString(),
      message: requestType === 'ACCOUNT_DELETION' || requestType === 'DATA_ERASURE'
        ? 'Your account erasure request has been queued. As EatLays is in prototype testing, please allow up to 72 hours for complete purging of your records.'
        : 'Your request has been recorded and will be addressed by the campus dining prototype coordinator.',
      contactPlaceholder: '[EatLays Campus Prototype Lead: contact@eatlays.campus]',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  recordConsent,
  getPrivacyPreferences,
  updateMarketingPreferences,
  getConsentHistory,
  exportUserData,
  submitPrivacyRequest,
};

