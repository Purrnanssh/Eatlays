const MinuteManHostel = require('../../models/minuteman/MinuteManHostel');
const MinuteManBlock = require('../../models/minuteman/MinuteManBlock');
const MinuteManLocation = require('../../models/minuteman/MinuteManLocation');
const MinuteManPartner = require('../../models/minuteman/MinuteManPartner');
const MinuteManOrder = require('../../models/minuteman/MinuteManOrder');
const MinuteManInventory = require('../../models/minuteman/MinuteManInventory');

// ==========================================
// HOSTEL CONTROLLERS
// ==========================================

// @desc    Get all hostels with their active blocks and assigned inventory location
// @route   GET /api/minuteman/hostels
// @access  Public
const getAllHostels = async (req, res) => {
  try {
    const { category, includeInactive, residentType } = req.query;
    const filter = {};
    if (!includeInactive) filter.isActive = true;
    if (category) filter.category = category;
    if (residentType) filter.residentTypes = residentType;

    const hostels = await MinuteManHostel.find(filter)
      .populate('inventoryLocationId')
      .populate('associatedLocationIds')
      .sort({ category: 1, name: 1 });

    const hostelIds = hostels.map((h) => h._id);
    const blockFilter = { hostelId: { $in: hostelIds } };
    if (!includeInactive) {
      blockFilter.isActive = true;
    }

    const blocks = await MinuteManBlock.find(blockFilter)
      .populate('inventoryLocationId')
      .sort({ name: 1 });

    const groupedHostels = hostels.map((h) => {
      const hBlocks = blocks.filter((b) => b.hostelId.toString() === h._id.toString());
      return {
        ...h.toObject(),
        blocks: hBlocks,
        totalActiveBlocks: hBlocks.filter((b) => b.isActive).length,
      };
    });

    res.json(groupedHostels);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single hostel by ID
// @route   GET /api/minuteman/hostels/:id
// @access  Public
const getHostelById = async (req, res) => {
  try {
    const hostel = await MinuteManHostel.findById(req.params.id)
      .populate('inventoryLocationId')
      .populate('associatedLocationIds');

    if (!hostel) {
      return res.status(404).json({ message: 'Hostel not found' });
    }

    const blocks = await MinuteManBlock.find({ hostelId: hostel._id })
      .populate('inventoryLocationId')
      .sort({ name: 1 });

    const partners = await MinuteManPartner.find({ hostelId: hostel._id })
      .populate('userId', 'name email')
      .populate('primaryBlockId', 'name blockId');

    res.json({
      ...hostel.toObject(),
      blocks,
      partners,
      totalPartners: partners.length,
      activePartnersCount: partners.filter((p) => p.isOnline && p.verificationStatus === 'APPROVED').length,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create new hostel (Admin)
// @route   POST /api/minuteman/admin/hostels
// @access  Private/Admin
const createHostel = async (req, res) => {
  try {
    const {
      hostelId,
      name,
      category,
      residentTypes,
      inventoryLocationId,
      associatedLocationIds,
      description,
    } = req.body;

    if (!hostelId || !name || !category) {
      return res.status(400).json({ message: 'hostelId, name, and category are required' });
    }

    const formattedId = hostelId.trim().toUpperCase();
    const exists = await MinuteManHostel.findOne({ hostelId: formattedId });
    if (exists) {
      return res.status(400).json({ message: `Hostel with ID ${formattedId} already exists` });
    }

    // Default resident types: university apartment supports student and teacher
    let rTypes = residentTypes;
    if (!rTypes || !Array.isArray(rTypes) || rTypes.length === 0) {
      rTypes = (category === 'UNIVERSITY_APARTMENT' || category === 'APARTMENT')
        ? ['STUDENT', 'TEACHER']
        : ['STUDENT'];
    }

    // Verify inventory location if provided
    if (inventoryLocationId) {
      const loc = await MinuteManLocation.findById(inventoryLocationId);
      if (!loc) {
        return res.status(400).json({ message: 'Designated inventory fulfilment location not found' });
      }
    }

    const hostel = await MinuteManHostel.create({
      hostelId: formattedId,
      name: name.trim(),
      category,
      residentTypes: rTypes,
      inventoryLocationId: inventoryLocationId || null,
      associatedLocationIds: associatedLocationIds || (inventoryLocationId ? [inventoryLocationId] : []),
      description: description || '',
      isActive: true,
      totalBlocks: 0,
    });

    // If location assigned, link hostel to location
    if (inventoryLocationId) {
      await MinuteManLocation.findByIdAndUpdate(inventoryLocationId, {
        $addToSet: { servingHostelIds: hostel._id },
      });
    }

    res.status(201).json(hostel);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update hostel (Admin)
// @route   PUT /api/minuteman/admin/hostels/:id
// @access  Private/Admin
const updateHostel = async (req, res) => {
  try {
    const hostel = await MinuteManHostel.findById(req.params.id);
    if (!hostel) {
      return res.status(404).json({ message: 'Hostel not found' });
    }

    const {
      name,
      category,
      residentTypes,
      inventoryLocationId,
      associatedLocationIds,
      description,
      isActive,
    } = req.body;

    if (name !== undefined) hostel.name = name.trim();
    if (category !== undefined) hostel.category = category;
    if (residentTypes !== undefined && Array.isArray(residentTypes)) hostel.residentTypes = residentTypes;
    if (description !== undefined) hostel.description = description;
    if (isActive !== undefined) hostel.isActive = isActive;

    if (associatedLocationIds !== undefined && Array.isArray(associatedLocationIds)) {
      hostel.associatedLocationIds = associatedLocationIds;
    }

    if (inventoryLocationId !== undefined) {
      // Remove from previous location if changed
      if (hostel.inventoryLocationId && hostel.inventoryLocationId.toString() !== inventoryLocationId?.toString()) {
        await MinuteManLocation.findByIdAndUpdate(hostel.inventoryLocationId, {
          $pull: { servingHostelIds: hostel._id },
        });
      }
      hostel.inventoryLocationId = inventoryLocationId;
      if (inventoryLocationId) {
        await MinuteManLocation.findByIdAndUpdate(inventoryLocationId, {
          $addToSet: { servingHostelIds: hostel._id },
        });
      }
    }

    const updated = await hostel.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete hostel with referential integrity guard (Admin)
// @route   DELETE /api/minuteman/admin/hostels/:id
// @access  Private/Admin
const deleteHostel = async (req, res) => {
  try {
    const hostel = await MinuteManHostel.findById(req.params.id);
    if (!hostel) {
      return res.status(404).json({ message: 'Hostel not found' });
    }

    // Referential integrity check 1: Active orders in progress
    const activeOrders = await MinuteManOrder.countDocuments({
      hostelId: hostel._id,
      orderStatus: { $in: ['PLACED', 'ACCEPTED', 'PACKING', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY'] },
    });
    if (activeOrders > 0) {
      return res.status(400).json({
        message: `Cannot delete hostel: ${activeOrders} active order(s) are currently in progress. Deactivate the hostel instead.`,
      });
    }

    // Referential integrity check 2: Associated blocks
    const blockCount = await MinuteManBlock.countDocuments({ hostelId: hostel._id });
    if (blockCount > 0) {
      return res.status(400).json({
        message: `Cannot delete hostel: ${blockCount} associated block(s) exist. Remove or reassign blocks first, or set hostel status to inactive.`,
      });
    }

    // Clean up location references
    if (hostel.inventoryLocationId) {
      await MinuteManLocation.findByIdAndUpdate(hostel.inventoryLocationId, {
        $pull: { servingHostelIds: hostel._id },
      });
    }

    await MinuteManHostel.findByIdAndDelete(hostel._id);
    res.json({ message: `Hostel ${hostel.name} deleted successfully` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// BLOCK CONTROLLERS
// ==========================================

// @desc    Get all blocks for a given hostel
// @route   GET /api/minuteman/hostels/:hostelId/blocks
// @access  Public
const getBlocksByHostel = async (req, res) => {
  try {
    const { hostelId } = req.params;
    const { includeInactive } = req.query;

    const filter = { hostelId };
    if (!includeInactive) {
      filter.isActive = true;
    }

    const blocks = await MinuteManBlock.find(filter)
      .populate('inventoryLocationId')
      .sort({ name: 1 });

    res.json(blocks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single block by ID
// @route   GET /api/minuteman/blocks/:id
// @access  Public
const getBlockById = async (req, res) => {
  try {
    const block = await MinuteManBlock.findById(req.params.id)
      .populate('hostelId', 'name hostelId category residentTypes')
      .populate('inventoryLocationId');

    if (!block) {
      return res.status(404).json({ message: 'Block not found' });
    }

    res.json(block);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create new block for a hostel (Admin)
// @route   POST /api/minuteman/admin/blocks
// @access  Private/Admin
const createBlock = async (req, res) => {
  try {
    const {
      blockId,
      hostelId,
      name,
      inventoryLocationId,
      isDeliveryEligible,
      roomRange,
      floorCount,
    } = req.body;

    if (!blockId || !hostelId || !name) {
      return res.status(400).json({ message: 'blockId, hostelId, and name are required' });
    }

    const hostel = await MinuteManHostel.findById(hostelId);
    if (!hostel) {
      return res.status(404).json({ message: 'Parent hostel not found' });
    }

    const formattedBlockId = blockId.trim().toUpperCase();
    const exists = await MinuteManBlock.findOne({ blockId: formattedBlockId });
    if (exists) {
      return res.status(400).json({ message: `Block with ID ${formattedBlockId} already exists` });
    }

    // Determine assigned location: explicit or inherit from parent hostel
    const targetLocationId = inventoryLocationId || hostel.inventoryLocationId || null;

    const block = await MinuteManBlock.create({
      blockId: formattedBlockId,
      hostelId,
      name: name.trim(),
      inventoryLocationId: targetLocationId,
      isActive: true,
      isDeliveryEligible: isDeliveryEligible !== undefined ? Boolean(isDeliveryEligible) : true,
      roomRange: roomRange || '',
      floorCount: floorCount || 4,
    });

    // Update parent hostel block count
    const totalBlocks = await MinuteManBlock.countDocuments({ hostelId: hostel._id });
    hostel.totalBlocks = totalBlocks;
    await hostel.save();

    // Link block to fulfilment location
    if (targetLocationId) {
      await MinuteManLocation.findByIdAndUpdate(targetLocationId, {
        $addToSet: { servingBlockIds: block._id },
      });
    }

    res.status(201).json(block);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update block (Admin)
// @route   PUT /api/minuteman/admin/blocks/:id
// @access  Private/Admin
const updateBlock = async (req, res) => {
  try {
    const block = await MinuteManBlock.findById(req.params.id);
    if (!block) {
      return res.status(404).json({ message: 'Block not found' });
    }

    const {
      name,
      inventoryLocationId,
      isActive,
      isDeliveryEligible,
      roomRange,
      floorCount,
    } = req.body;

    if (name !== undefined) block.name = name.trim();
    if (isActive !== undefined) block.isActive = Boolean(isActive);
    if (isDeliveryEligible !== undefined) block.isDeliveryEligible = Boolean(isDeliveryEligible);
    if (roomRange !== undefined) block.roomRange = roomRange.trim();
    if (floorCount !== undefined) block.floorCount = Number(floorCount);

    if (inventoryLocationId !== undefined) {
      // Unlink previous location if changed
      if (block.inventoryLocationId && block.inventoryLocationId.toString() !== inventoryLocationId?.toString()) {
        await MinuteManLocation.findByIdAndUpdate(block.inventoryLocationId, {
          $pull: { servingBlockIds: block._id },
        });
      }
      block.inventoryLocationId = inventoryLocationId;
      if (inventoryLocationId) {
        await MinuteManLocation.findByIdAndUpdate(inventoryLocationId, {
          $addToSet: { servingBlockIds: block._id },
        });
      }
    }

    const updated = await block.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete block with referential integrity guard (Admin)
// @route   DELETE /api/minuteman/admin/blocks/:id
// @access  Private/Admin
const deleteBlock = async (req, res) => {
  try {
    const block = await MinuteManBlock.findById(req.params.id);
    if (!block) {
      return res.status(404).json({ message: 'Block not found' });
    }

    // Referential integrity check 1: Active orders
    const activeOrders = await MinuteManOrder.countDocuments({
      blockId: block._id,
      orderStatus: { $in: ['PLACED', 'ACCEPTED', 'PACKING', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY'] },
    });
    if (activeOrders > 0) {
      return res.status(400).json({
        message: `Cannot delete block: ${activeOrders} active order(s) are currently in progress. Deactivate the block instead.`,
      });
    }

    // Referential integrity check 2: Active delivery partners
    const activePartners = await MinuteManPartner.countDocuments({
      primaryBlockId: block._id,
      verificationStatus: 'APPROVED',
      isOnline: true,
    });
    if (activePartners > 0) {
      return res.status(400).json({
        message: `Cannot delete block: ${activePartners} approved online delivery partner(s) have this as their primary block. Reassign them first.`,
      });
    }

    // Unlink from location
    if (block.inventoryLocationId) {
      await MinuteManLocation.findByIdAndUpdate(block.inventoryLocationId, {
        $pull: { servingBlockIds: block._id },
      });
    }

    const hostelId = block.hostelId;
    await MinuteManBlock.findByIdAndDelete(block._id);

    // Update parent hostel total blocks
    const totalBlocks = await MinuteManBlock.countDocuments({ hostelId });
    await MinuteManHostel.findByIdAndUpdate(hostelId, { totalBlocks });

    res.json({ message: `Block ${block.name} deleted successfully` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// FULFILMENT LOCATION CONTROLLERS
// ==========================================

// @desc    Get all fulfilment locations
// @route   GET /api/minuteman/locations
// @access  Public
const getAllLocations = async (req, res) => {
  try {
    const { includeInactive } = req.query;
    const filter = includeInactive ? {} : { isActive: true };

    const locations = await MinuteManLocation.find(filter)
      .populate('servingHostelIds', 'name hostelId category')
      .populate('servingBlockIds', 'name blockId')
      .sort({ name: 1 });

    res.json(locations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single fulfilment location by ID
// @route   GET /api/minuteman/locations/:id
// @access  Public
const getLocationById = async (req, res) => {
  try {
    const loc = await MinuteManLocation.findById(req.params.id)
      .populate('servingHostelIds', 'name hostelId category residentTypes')
      .populate('servingBlockIds', 'name blockId isDeliveryEligible');

    if (!loc) {
      return res.status(404).json({ message: 'Fulfilment location not found' });
    }

    // Query inventory stock summary
    const inventorySummary = await MinuteManInventory.aggregate([
      { $match: { locationId: loc._id } },
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalCurrentStock: { $sum: '$currentStock' },
          totalReservedStock: { $sum: '$reservedStock' },
        },
      },
    ]);

    res.json({
      ...loc.toObject(),
      inventoryStats: inventorySummary[0] || { totalProducts: 0, totalCurrentStock: 0, totalReservedStock: 0 },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create fulfilment location (Admin)
// @route   POST /api/minuteman/admin/locations
// @access  Private/Admin
const createLocation = async (req, res) => {
  try {
    const { locationId, name, description, address, isInventoryReady } = req.body;

    if (!locationId || !name || !address) {
      return res.status(400).json({ message: 'locationId, name, and address are required' });
    }

    const formattedId = locationId.trim().toUpperCase();
    const exists = await MinuteManLocation.findOne({ locationId: formattedId });
    if (exists) {
      return res.status(400).json({ message: `Location ${formattedId} already exists` });
    }

    const loc = await MinuteManLocation.create({
      locationId: formattedId,
      name: name.trim(),
      description: description || '',
      address: address.trim(),
      isActive: true,
      isInventoryReady: isInventoryReady !== undefined ? Boolean(isInventoryReady) : true,
      servingHostelIds: [],
      servingBlockIds: [],
    });

    res.status(201).json(loc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update fulfilment location (Admin)
// @route   PUT /api/minuteman/admin/locations/:id
// @access  Private/Admin
const updateLocation = async (req, res) => {
  try {
    const loc = await MinuteManLocation.findById(req.params.id);
    if (!loc) {
      return res.status(404).json({ message: 'Location not found' });
    }

    const { name, description, address, isActive, isInventoryReady } = req.body;
    if (name !== undefined) loc.name = name.trim();
    if (description !== undefined) loc.description = description;
    if (address !== undefined) loc.address = address.trim();
    if (isActive !== undefined) loc.isActive = Boolean(isActive);
    if (isInventoryReady !== undefined) loc.isInventoryReady = Boolean(isInventoryReady);

    const updated = await loc.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete fulfilment location with referential integrity guard (Admin)
// @route   DELETE /api/minuteman/admin/locations/:id
// @access  Private/Admin
const deleteLocation = async (req, res) => {
  try {
    const loc = await MinuteManLocation.findById(req.params.id);
    if (!loc) {
      return res.status(404).json({ message: 'Location not found' });
    }

    // Referential integrity check 1: Hostels or blocks serving
    const servingHostelsCount = await MinuteManHostel.countDocuments({ inventoryLocationId: loc._id });
    const servingBlocksCount = await MinuteManBlock.countDocuments({ inventoryLocationId: loc._id });
    if (servingHostelsCount > 0 || servingBlocksCount > 0) {
      return res.status(400).json({
        message: `Cannot delete location: Currently serving ${servingHostelsCount} hostel(s) and ${servingBlocksCount} block(s). Reassign them first or set status to inactive.`,
      });
    }

    // Referential integrity check 2: Existing inventory records with stock
    const activeStock = await MinuteManInventory.findOne({
      locationId: loc._id,
      $or: [{ currentStock: { $gt: 0 } }, { reservedStock: { $gt: 0 } }],
    });
    if (activeStock) {
      return res.status(400).json({
        message: 'Cannot delete location: Active inventory stock is recorded for this depot. Deplete or transfer stock first.',
      });
    }

    await MinuteManLocation.findByIdAndDelete(loc._id);
    res.json({ message: `Fulfilment location ${loc.name} deleted successfully` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getAllHostels,
  getHostelById,
  createHostel,
  updateHostel,
  deleteHostel,
  getBlocksByHostel,
  getBlockById,
  createBlock,
  updateBlock,
  deleteBlock,
  getAllLocations,
  getLocationById,
  createLocation,
  updateLocation,
  deleteLocation,
};
