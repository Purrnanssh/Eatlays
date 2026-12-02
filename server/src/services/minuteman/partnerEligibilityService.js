const mongoose = require('mongoose');
const MinuteManPartner = require('../../models/minuteman/MinuteManPartner');
const MinuteManHostel = require('../../models/minuteman/MinuteManHostel');
const MinuteManBlock = require('../../models/minuteman/MinuteManBlock');

/**
 * Validate that a hostel and block assignment is legitimate, active, and delivery-eligible.
 * Also checks gender/residentType compatibility for residential hostels.
 */
const validateResidentialAssignment = async (hostelRef, blockRef, user = null) => {
  const hostelId = hostelRef && typeof hostelRef === 'object' && hostelRef._id ? hostelRef._id : hostelRef;
  const blockId = blockRef && typeof blockRef === 'object' && blockRef._id ? blockRef._id : blockRef;

  if (!hostelId || !mongoose.Types.ObjectId.isValid(hostelId)) {
    return { valid: false, reason: 'Invalid or missing hostel reference' };
  }
  if (!blockId || !mongoose.Types.ObjectId.isValid(blockId)) {
    return { valid: false, reason: 'Invalid or missing block reference' };
  }

  const hostel = await MinuteManHostel.findById(hostelId);
  if (!hostel) {
    return { valid: false, reason: 'Specified residential hostel does not exist' };
  }
  if (!hostel.isActive) {
    return { valid: false, reason: `Hostel ${hostel.name} is currently inactive` };
  }

  const block = await MinuteManBlock.findOne({ _id: blockId, hostelId });
  if (!block) {
    return { valid: false, reason: 'Specified block does not belong to the selected hostel' };
  }
  if (!block.isActive) {
    return { valid: false, reason: `Block ${block.name} is currently inactive` };
  }
  if (block.isDeliveryEligible === false) {
    return { valid: false, reason: `Block ${block.name} is not currently eligible for delivery operations` };
  }

  // User residential eligibility checks
  if (user) {
    // Role check: Only campus residents can apply as delivery partners
    if (['VENDOR', 'ADMIN', 'MASTER_ADMIN'].includes(user.role)) {
      return { valid: false, reason: 'Vendors and administrators are not eligible to apply as delivery partners' };
    }

    // Gender checks for single-gender hostels if user gender is recorded
    if (user.gender) {
      const userGenderLower = user.gender.toLowerCase();
      if (hostel.category === 'BOYS' && userGenderLower === 'female') {
        return { valid: false, reason: 'Female students cannot be assigned to Boys hostels' };
      }
      if (hostel.category === 'GIRLS' && userGenderLower === 'male') {
        return { valid: false, reason: 'Male students cannot be assigned to Girls hostels' };
      }
    }

    // Resident type checks (treat DELIVERY_PARTNER compatibly with STUDENT)
    const effectiveRole = user.role === 'DELIVERY_PARTNER' ? 'STUDENT' : user.role;
    if (hostel.residentTypes && hostel.residentTypes.length > 0 && effectiveRole) {
      if (!hostel.residentTypes.includes(effectiveRole) && !hostel.residentTypes.includes('STUDENT')) {
        return { valid: false, reason: `User role (${user.role}) is not an eligible resident type for ${hostel.name}` };
      }
    }
  }

  return { valid: true, hostel, block };
};

/**
 * Check if a partner is eligible for dispatch / delivery operations.
 * Foundation for future allocation waves in subsequent milestones.
 */
const checkPartnerEligibility = async (partnerIdOrDoc, options = {}) => {
  let partner = null;

  if (typeof partnerIdOrDoc === 'object' && partnerIdOrDoc !== null && partnerIdOrDoc._id) {
    partner = partnerIdOrDoc;
  } else if (mongoose.Types.ObjectId.isValid(partnerIdOrDoc)) {
    partner = await MinuteManPartner.findById(partnerIdOrDoc)
      .populate('hostelId')
      .populate('primaryBlockId');
  }

  if (!partner) {
    return { eligible: false, reason: 'Partner account not found' };
  }

  // 1. Verification & Application status
  const isApproved =
    (partner.verificationStatus === 'APPROVED' || partner.applicationStatus === 'APPROVED') &&
    partner.verificationStatus !== 'SUSPENDED' &&
    partner.verificationStatus !== 'REJECTED' &&
    partner.applicationStatus !== 'REJECTED';

  if (!isApproved) {
    return {
      eligible: false,
      reason: `Partner is not approved (applicationStatus: ${partner.applicationStatus}, verificationStatus: ${partner.verificationStatus})`,
      partner,
    };
  }

  // 2. Account active state
  if (!partner.isActive) {
    return { eligible: false, reason: 'Partner account is deactivated', partner };
  }

  // 3. Suspension state
  if (partner.isSuspended || partner.verificationStatus === 'SUSPENDED') {
    return {
      eligible: false,
      reason: `Partner account is suspended: ${partner.suspensionReason || 'Administrative suspension'}`,
      partner,
    };
  }

  // 4. Online availability (can be ignored if checking pre-shift eligibility)
  if (!options.ignoreOnlineState && !partner.isOnline) {
    return { eligible: false, reason: 'Partner is currently offline', partner };
  }

  // 5. Active orders capacity
  const currentOrders = partner.currentActiveOrders !== undefined ? partner.currentActiveOrders : partner.activeOrdersCount || 0;
  const maxOrders = partner.maxActiveOrders || 2;
  if (currentOrders >= maxOrders) {
    return {
      eligible: false,
      reason: `Partner has reached maximum active orders capacity (${currentOrders}/${maxOrders})`,
      partner,
    };
  }

  // 6. Residential assignment validity
  const hostel = partner.hostelId?._id ? partner.hostelId : await MinuteManHostel.findById(partner.hostelId);
  const block = partner.primaryBlockId?._id ? partner.primaryBlockId : await MinuteManBlock.findById(partner.primaryBlockId);

  if (!hostel || !hostel.isActive) {
    return { eligible: false, reason: 'Assigned hostel is invalid or inactive', partner };
  }

  if (!block || !block.isActive || block.isDeliveryEligible === false) {
    return { eligible: false, reason: 'Assigned block is invalid, inactive, or not delivery-eligible', partner };
  }

  return { eligible: true, partner };
};

/**
 * Retrieve all currently eligible, online partners for a specific hostel and block.
 */
const getEligibleOnlinePartnersForBlock = async (hostelId, blockId) => {
  const partners = await MinuteManPartner.find({
    hostelId,
    primaryBlockId: blockId,
    verificationStatus: 'APPROVED',
    isActive: true,
    isSuspended: false,
    isOnline: true,
  })
    .populate('hostelId')
    .populate('primaryBlockId')
    .populate('userId', 'name email phone');

  const eligiblePartners = [];
  for (const partner of partners) {
    const currentOrders = partner.currentActiveOrders !== undefined ? partner.currentActiveOrders : partner.activeOrdersCount || 0;
    const maxOrders = partner.maxActiveOrders || 2;
    if (currentOrders < maxOrders && partner.primaryBlockId?.isDeliveryEligible) {
      eligiblePartners.push(partner);
    }
  }

  return eligiblePartners;
};

module.exports = {
  validateResidentialAssignment,
  checkPartnerEligibility,
  getEligibleOnlinePartnersForBlock,
};
