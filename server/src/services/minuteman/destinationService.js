const MinuteManHostel = require('../../models/minuteman/MinuteManHostel');
const MinuteManBlock = require('../../models/minuteman/MinuteManBlock');
const MinuteManLocation = require('../../models/minuteman/MinuteManLocation');
const MinuteManPartner = require('../../models/minuteman/MinuteManPartner');
const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');
const User = require('../../models/User');

/**
 * Resolves the authenticated user's permitted residential destination.
 * Checks partner assignment, user profile residential fields, and previous orders.
 * Derives the active fulfilment location without trusting client-provided location IDs.
 */
const resolveUserDestination = async (user) => {
  if (!user || !user._id) {
    return {
      resolved: false,
      message: 'Authentication required to resolve residential destination',
    };
  }

  let hostel = null;
  let block = null;
  let roomNumber = user.residentialRoomNumber || '';
  let source = 'NONE';

  // 1. Check if user is an approved/active or registered MinuteManPartner
  const partner = await MinuteManPartner.findOne({ userId: user._id })
    .populate('hostelId')
    .populate('primaryBlockId');

  if (partner && partner.hostelId && partner.primaryBlockId) {
    hostel = partner.hostelId;
    block = partner.primaryBlockId;
    source = 'PARTNER_PROFILE';
  }

  // 2. Check user's direct residential fields on User record
  if (!hostel || !block) {
    if (user.residentialHostelId && user.residentialBlockId) {
      hostel = await MinuteManHostel.findById(user.residentialHostelId);
      block = await MinuteManBlock.findOne({
        _id: user.residentialBlockId,
        hostelId: user.residentialHostelId,
      });
      if (hostel && block) {
        source = 'USER_PROFILE';
      }
    }
  }

  // 3. Fallback: Check user's most recent successful/delivered MinuteManOrder
  if (!hostel || !block) {
    const lastOrder = await MinuteManOrder.findOne({ studentId: user._id })
      .sort({ createdAt: -1 })
      .populate('hostelId')
      .populate('blockId');

    if (lastOrder && lastOrder.hostelId && lastOrder.blockId) {
      hostel = lastOrder.hostelId;
      block = lastOrder.blockId;
      if (!roomNumber && lastOrder.roomNumber) {
        roomNumber = lastOrder.roomNumber;
      }
      source = 'PREVIOUS_ORDER';
    }
  }

  // If no destination could be resolved from existing records
  if (!hostel || !block) {
    return {
      resolved: false,
      hasDestination: false,
      message: 'No residential hostel destination currently assigned to your account.',
    };
  }

  // Validate active status
  if (!hostel.isActive) {
    return {
      resolved: false,
      hasDestination: false,
      message: `Assigned hostel '${hostel.name}' is currently inactive for Minute Man service.`,
    };
  }

  if (!block.isActive) {
    return {
      resolved: false,
      hasDestination: false,
      message: `Assigned residential block '${block.name}' is currently inactive for deliveries.`,
    };
  }

  // 4. Resolve the fulfilment location serving this hostel/block
  const locationId = block.inventoryLocationId || hostel.inventoryLocationId;
  let location = null;
  if (locationId) {
    location = await MinuteManLocation.findById(locationId);
  }

  if (!location || !location.isActive) {
    return {
      resolved: false,
      hasDestination: true,
      hostel: {
        _id: hostel._id,
        hostelId: hostel.hostelId,
        name: hostel.name,
        category: hostel.category,
      },
      block: {
        _id: block._id,
        blockId: block.blockId,
        name: block.name,
      },
      roomNumber,
      message: 'No active fulfilment location is currently serving this residential hostel block.',
    };
  }

  return {
    resolved: true,
    hasDestination: true,
    source,
    hostel: {
      _id: hostel._id,
      hostelId: hostel.hostelId,
      name: hostel.name,
      category: hostel.category,
      residentTypes: hostel.residentTypes,
    },
    block: {
      _id: block._id,
      blockId: block.blockId,
      name: block.name,
    },
    location: {
      _id: location._id,
      locationId: location.locationId,
      name: location.name,
      type: location.type,
      isActive: location.isActive,
    },
    roomNumber,
  };
};

/**
 * Updates or sets the user's residential destination on their profile record.
 * Validates hostel active status, block membership, gender compatibility, and resident types.
 */
const setUserDestination = async (user, { hostelId, blockId, roomNumber }) => {
  if (!user || !user._id) {
    throw new Error('Authentication required');
  }

  if (!hostelId || !blockId) {
    throw new Error('Hostel ID and Block ID are required');
  }

  const hostel = await MinuteManHostel.findById(hostelId);
  if (!hostel || !hostel.isActive) {
    throw new Error('Selected hostel is invalid or inactive');
  }

  const block = await MinuteManBlock.findOne({ _id: blockId, hostelId: hostel._id });
  if (!block || !block.isActive) {
    throw new Error('Selected block does not belong to this hostel or is inactive');
  }

  // Role validation
  if (user.role === 'VENDOR') {
    throw new Error('Vendor accounts cannot be assigned residential hostel delivery destinations');
  }

  if (user.role === 'TEACHER' && !hostel.residentTypes?.includes('TEACHER')) {
    throw new Error('Faculty members are restricted to University Apartment residential quarters');
  }

  // Gender compatibility validation (Single-gender hostels)
  if (user.gender) {
    if (hostel.category === 'BOYS' && user.gender.toLowerCase() === 'female') {
      throw new Error(`Female residents cannot select ${hostel.name} (Boys Hostel)`);
    }
    if (hostel.category === 'GIRLS' && user.gender.toLowerCase() === 'male') {
      throw new Error(`Male residents cannot select ${hostel.name} (Girls Hostel)`);
    }
  }

  // Persist to user record
  const userDoc = await User.findById(user._id);
  if (!userDoc) {
    throw new Error('User record not found');
  }

  userDoc.residentialHostelId = hostel._id;
  userDoc.residentialBlockId = block._id;
  if (roomNumber !== undefined) {
    userDoc.residentialRoomNumber = String(roomNumber).trim();
  }
  await userDoc.save();

  // Return updated destination resolution
  return resolveUserDestination(userDoc);
};

module.exports = {
  resolveUserDestination,
  setUserDestination,
};
