const mongoose = require('mongoose');
const MinuteManPartner = require('../../models/minuteman/MinuteManPartner');
const MinuteManSetting = require('../../models/minuteman/MinuteManSetting');
const MinuteManHostel = require('../../models/minuteman/MinuteManHostel');
const MinuteManBlock = require('../../models/minuteman/MinuteManBlock');
const User = require('../../models/User');
const { validateResidentialAssignment, checkPartnerEligibility } = require('./partnerEligibilityService');

/**
 * Generate a clean, unique Partner ID (e.g., MM-PTR-K7A9X)
 */
const generatePartnerId = () => {
  const randomPart = Math.random().toString(36).substring(2, 7).toUpperCase();
  const timePart = Date.now().toString(36).slice(-4).toUpperCase();
  return `MM-PTR-${timePart}${randomPart}`;
};

/**
 * 1. Submit partner application (Student / Campus resident)
 */
const submitApplication = async (user, applicationData) => {
  if (!user || !user._id) {
    throw new Error('Authentication required to submit partner application');
  }

  const { studentId, hostelId, primaryBlockId, blockId, phone, residentType } = applicationData;
  const targetBlockId = primaryBlockId || blockId;

  if (!studentId || !studentId.trim()) {
    throw new Error('Student ID or registration number is required');
  }
  if (!hostelId) {
    throw new Error('Hostel selection is required');
  }
  if (!targetBlockId) {
    throw new Error('Block selection is required');
  }
  if (!phone || !phone.trim()) {
    throw new Error('Contact phone number is required');
  }

  // 1. Prevent multiple active/pending partner profiles for the same user
  const existingPartner = await MinuteManPartner.findOne({ userId: user._id });
  if (existingPartner) {
    throw new Error(
      `You already have a delivery partner profile (Application Status: ${existingPartner.applicationStatus}, Verification Status: ${existingPartner.verificationStatus})`
    );
  }

  // 2. Validate residential assignment and user compatibility
  const assignmentCheck = await validateResidentialAssignment(hostelId, targetBlockId, user);
  if (!assignmentCheck.valid) {
    throw new Error(assignmentCheck.reason);
  }

  // 3. Derive default delivery payout in paise from settings
  const settings = (await MinuteManSetting.findOne()) || {};
  const defaultPayoutPaise = settings.defaultPartnerPayout !== undefined ? settings.defaultPartnerPayout : 1500;
  const defaultMaxOrders = settings.maxActiveOrdersPerPartner || 2;

  // 4. Derive locationId from block or hostel
  const locationId = assignmentCheck.block.inventoryLocationId || assignmentCheck.hostel.inventoryLocationId || undefined;

  // 5. Create new partner profile
  const partner = await MinuteManPartner.create({
    userId: user._id,
    partnerId: generatePartnerId(),
    fullName: user.name || '',
    studentId: studentId.trim(),
    phone: phone.trim(),
    hostelId,
    primaryBlockId: targetBlockId,
    locationId,
    residentType: residentType || (user.role === 'TEACHER' ? 'TEACHER' : 'STUDENT'),
    applicationStatus: 'PENDING',
    verificationStatus: 'PENDING',
    isActive: true,
    isOnline: false,
    isSuspended: false,
    deliveryPayoutPaise: defaultPayoutPaise,
    maxActiveOrders: defaultMaxOrders,
    currentActiveOrders: 0,
    lastAvailabilityChangeAt: new Date(),
  });

  return partner;
};

/**
 * 2. Get partner profile for current user
 */
const getPartnerProfile = async (userId) => {
  const partner = await MinuteManPartner.findOne({ userId })
    .populate('hostelId', 'name hostelId category residentTypes isActive')
    .populate('primaryBlockId', 'name blockId isActive isDeliveryEligible')
    .populate('locationId', 'name locationId address isActive')
    .populate('userId', 'name email role registrationNumber gender college');

  return partner;
};

/**
 * 3. Get concise application status for current user
 */
const getApplicationStatus = async (userId) => {
  const partner = await MinuteManPartner.findOne({ userId })
    .populate('hostelId', 'name hostelId')
    .populate('primaryBlockId', 'name blockId');

  if (!partner) {
    return {
      hasApplied: false,
      applicationStatus: 'NOT_APPLIED',
      verificationStatus: 'NOT_APPLIED',
      isApproved: false,
    };
  }

  return {
    hasApplied: true,
    partnerId: partner.partnerId,
    applicationStatus: partner.applicationStatus,
    verificationStatus: partner.verificationStatus,
    isApproved: partner.verificationStatus === 'APPROVED',
    isSuspended: partner.isSuspended,
    suspensionReason: partner.suspensionReason || null,
    rejectionReason: partner.rejectionReason || null,
    hostelName: partner.hostelId?.name,
    blockName: partner.primaryBlockId?.name,
    createdAt: partner.createdAt,
    partner,
  };
};

/**
 * 4. Update permitted profile fields by partner
 */
const updatePartnerProfile = async (userId, updateData) => {
  const partner = await MinuteManPartner.findOne({ userId });
  if (!partner) {
    throw new Error('Partner profile not found');
  }

  // Permitted updates only: phone
  if (updateData.phone && updateData.phone.trim()) {
    partner.phone = updateData.phone.trim();
  }

  await partner.save();
  return partner;
};

/**
 * 5. Toggle partner online/offline availability
 */
const setAvailability = async (userId, targetOnlineState) => {
  const partner = await MinuteManPartner.findOne({ userId })
    .populate('hostelId')
    .populate('primaryBlockId');

  if (!partner) {
    throw new Error('Partner profile not found');
  }

  const shouldBeOnline = targetOnlineState !== undefined ? Boolean(targetOnlineState) : !partner.isOnline;

  if (shouldBeOnline) {
    // Run strict eligibility check before allowing partner to go online
    const check = await checkPartnerEligibility(partner, { ignoreOnlineState: true });
    if (!check.eligible) {
      throw new Error(`Cannot go online: ${check.reason}`);
    }
  }

  partner.isOnline = shouldBeOnline;
  partner.lastAvailabilityChangeAt = new Date();
  await partner.save();

  return partner;
};

/**
 * 6. Request account deactivation
 */
const requestDeactivation = async (userId, reason = '') => {
  const partner = await MinuteManPartner.findOne({ userId });
  if (!partner) {
    throw new Error('Partner profile not found');
  }

  partner.deactivationRequested = true;
  partner.deactivationReason = (reason || '').trim();
  partner.isOnline = false; // Take offline immediately
  partner.lastAvailabilityChangeAt = new Date();
  await partner.save();

  return partner;
};

/**
 * 7. Admin: List all partner applications with filtering & pagination
 */
const adminListPartners = async (query = {}) => {
  const filter = {};

  if (query.verificationStatus) {
    filter.verificationStatus = query.verificationStatus;
  }
  if (query.applicationStatus) {
    filter.applicationStatus = query.applicationStatus;
  }
  if (query.hostelId) {
    filter.hostelId = query.hostelId;
  }
  if (query.primaryBlockId || query.blockId) {
    filter.primaryBlockId = query.primaryBlockId || query.blockId;
  }
  if (query.isOnline !== undefined) {
    filter.isOnline = query.isOnline === 'true' || query.isOnline === true;
  }
  if (query.isSuspended !== undefined) {
    filter.isSuspended = query.isSuspended === 'true' || query.isSuspended === true;
  }
  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === 'true' || query.isActive === true;
  }
  if (query.search) {
    const s = query.search.trim();
    filter.$or = [
      { partnerId: { $regex: s, $options: 'i' } },
      { studentId: { $regex: s, $options: 'i' } },
      { phone: { $regex: s, $options: 'i' } },
      { fullName: { $regex: s, $options: 'i' } },
    ];
  }

  const partners = await MinuteManPartner.find(filter)
    .populate('userId', 'name email role registrationNumber gender college')
    .populate('hostelId', 'name hostelId category')
    .populate('primaryBlockId', 'name blockId isDeliveryEligible')
    .populate('locationId', 'name locationId')
    .sort({ createdAt: -1 });

  return partners;
};

/**
 * 8. Admin: Get single partner details
 */
const adminGetPartnerDetails = async (partnerId) => {
  if (!mongoose.Types.ObjectId.isValid(partnerId)) {
    throw new Error('Invalid partner ID');
  }

  const partner = await MinuteManPartner.findById(partnerId)
    .populate('userId', 'name email role registrationNumber gender college')
    .populate('hostelId', 'name hostelId category residentTypes isActive')
    .populate('primaryBlockId', 'name blockId isActive isDeliveryEligible')
    .populate('locationId', 'name locationId address isActive')
    .populate('verifiedBy', 'name email')
    .populate('approvedBy', 'name email')
    .populate('suspendedBy', 'name email');

  if (!partner) {
    throw new Error('Partner not found');
  }

  return partner;
};

/**
 * Promote an approved campus resident user's persisted role to canonical DELIVERY_PARTNER.
 * Preserves existing privileged roles (ADMIN, MASTER_ADMIN, VENDOR).
 */
const promoteApprovedPartnerUserRole = async (partner) => {
  if (!partner?.userId) return;
  const userDoc = await User.findById(partner.userId);
  if (userDoc && ['STUDENT', 'TEACHER', 'VISITOR'].includes(userDoc.role)) {
    userDoc.role = 'DELIVERY_PARTNER';
    await userDoc.save();
  }
};

/**
 * 9. Admin: Approve partner application
 */
const adminApprovePartner = async (partnerId, adminId, overrides = {}) => {
  const partner = await MinuteManPartner.findById(partnerId);
  if (!partner) {
    throw new Error('Partner not found');
  }

  // Validate residential assignment before approving
  const hId = partner.hostelId?._id || partner.hostelId;
  const bId = partner.primaryBlockId?._id || partner.primaryBlockId;
  const assignmentCheck = await validateResidentialAssignment(hId, bId);
  if (!assignmentCheck.valid) {
    throw new Error(`Cannot approve partner: ${assignmentCheck.reason}`);
  }

  partner.applicationStatus = 'APPROVED';
  partner.verificationStatus = 'APPROVED';
  partner.verifiedBy = adminId;
  partner.verifiedAt = new Date();
  partner.approvedBy = adminId;
  partner.approvedAt = new Date();
  partner.isSuspended = false;
  partner.suspensionReason = '';
  partner.rejectionReason = '';
  partner.isActive = true;

  if (overrides.deliveryPayoutPaise !== undefined) {
    const payout = Number(overrides.deliveryPayoutPaise);
    if (!Number.isInteger(payout) || payout < 0) {
      throw new Error('deliveryPayoutPaise must be a non-negative integer in paise');
    }
    partner.deliveryPayoutPaise = payout;
  }

  if (overrides.maxActiveOrders !== undefined) {
    const maxOrders = Number(overrides.maxActiveOrders);
    if (maxOrders < 1) throw new Error('maxActiveOrders must be at least 1');
    partner.maxActiveOrders = maxOrders;
  }

  await partner.save();
  await promoteApprovedPartnerUserRole(partner);

  return partner;
};

/**
 * 10. Admin: Reject partner application
 */
const adminRejectPartner = async (partnerId, adminId, rejectionReason = '') => {
  if (!rejectionReason || !rejectionReason.trim()) {
    throw new Error('A specific rejection reason is required');
  }

  const partner = await MinuteManPartner.findById(partnerId);
  if (!partner) {
    throw new Error('Partner not found');
  }

  partner.applicationStatus = 'REJECTED';
  partner.verificationStatus = 'REJECTED';
  partner.verifiedBy = adminId;
  partner.verifiedAt = new Date();
  partner.rejectionReason = rejectionReason.trim();
  partner.isOnline = false; // Cannot be online if rejected
  partner.lastAvailabilityChangeAt = new Date();

  await partner.save();
  return partner;
};

/**
 * 11. Admin: Suspend partner
 */
const adminSuspendPartner = async (partnerId, adminId, suspensionReason = '') => {
  const partner = await MinuteManPartner.findById(partnerId);
  if (!partner) {
    throw new Error('Partner not found');
  }

  partner.isSuspended = true;
  partner.verificationStatus = 'SUSPENDED';
  partner.suspensionReason = (suspensionReason || 'Administrative suspension').trim();
  partner.suspendedAt = new Date();
  partner.suspendedBy = adminId;
  partner.isOnline = false; // Immediately take offline
  partner.lastAvailabilityChangeAt = new Date();

  await partner.save();
  return partner;
};

/**
 * 12. Admin: Reactivate suspended partner
 */
const adminReactivatePartner = async (partnerId, adminId) => {
  const partner = await MinuteManPartner.findById(partnerId);
  if (!partner) {
    throw new Error('Partner not found');
  }

  // Reactivation must verify residential eligibility
  const hId = partner.hostelId?._id || partner.hostelId;
  const bId = partner.primaryBlockId?._id || partner.primaryBlockId;
  const assignmentCheck = await validateResidentialAssignment(hId, bId);
  if (!assignmentCheck.valid) {
    throw new Error(`Cannot reactivate partner: ${assignmentCheck.reason}`);
  }

  partner.isSuspended = false;
  partner.verificationStatus = 'APPROVED';
  partner.applicationStatus = 'APPROVED';
  partner.suspensionReason = '';
  partner.suspendedAt = null;
  partner.suspendedBy = null;
  partner.isActive = true;

  await partner.save();
  await promoteApprovedPartnerUserRole(partner);

  return partner;
};

/**
 * 13. Admin: Update hostel/block assignment
 */
const adminChangeAssignment = async (partnerId, adminId, { hostelId, blockId, primaryBlockId }) => {
  const targetBlockId = primaryBlockId || blockId;

  const partner = await MinuteManPartner.findById(partnerId);
  if (!partner) {
    throw new Error('Partner not found');
  }

  // Validate new residential assignment
  const assignmentCheck = await validateResidentialAssignment(hostelId, targetBlockId);
  if (!assignmentCheck.valid) {
    throw new Error(assignmentCheck.reason);
  }

  partner.hostelId = hostelId;
  partner.primaryBlockId = targetBlockId;
  partner.locationId = assignmentCheck.block.inventoryLocationId || assignmentCheck.hostel.inventoryLocationId || partner.locationId;

  await partner.save();
  return partner;
};

/**
 * 14. Admin: Configure capacity, payout in paise, and active status
 */
const adminConfigurePartner = async (partnerId, adminId, config = {}) => {
  const partner = await MinuteManPartner.findById(partnerId);
  if (!partner) {
    throw new Error('Partner not found');
  }

  if (config.maxActiveOrders !== undefined) {
    const maxOrders = Number(config.maxActiveOrders);
    if (!Number.isInteger(maxOrders) || maxOrders < 1) {
      throw new Error('maxActiveOrders must be an integer of at least 1');
    }
    partner.maxActiveOrders = maxOrders;
  }

  if (config.deliveryPayoutPaise !== undefined) {
    const payout = Number(config.deliveryPayoutPaise);
    if (!Number.isInteger(payout) || payout < 0) {
      throw new Error('deliveryPayoutPaise must be a non-negative integer in paise');
    }
    partner.deliveryPayoutPaise = payout;
  } else if (config.earningPerDelivery !== undefined) {
    // Rupee helper support
    partner.deliveryPayoutPaise = Math.round(Number(config.earningPerDelivery) * 100);
  }

  if (config.isActive !== undefined) {
    partner.isActive = Boolean(config.isActive);
    if (!partner.isActive) {
      partner.isOnline = false;
      partner.lastAvailabilityChangeAt = new Date();
    }
  }

  await partner.save();
  return partner;
};

module.exports = {
  submitApplication,
  getPartnerProfile,
  getApplicationStatus,
  updatePartnerProfile,
  setAvailability,
  requestDeactivation,
  adminListPartners,
  adminGetPartnerDetails,
  adminApprovePartner,
  adminRejectPartner,
  adminSuspendPartner,
  adminReactivatePartner,
  adminChangeAssignment,
  adminConfigurePartner,
};
