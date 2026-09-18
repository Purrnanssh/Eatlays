const Shop = require('../models/Shop');
const College = require('../models/College');
const FoodCourt = require('../models/FoodCourt');

// @desc    Fetch all shops
// @route   GET /api/shops
// @access  Public
const getShops = async (req, res) => {
  try {
    const shops = await Shop.find({}).populate('foodCourtId', 'name status');
    res.json(shops);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Fetch single shop
// @route   GET /api/shops/:id
// @access  Public
const getShopById = async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.id).populate('foodCourtId', 'name');
    if (shop) {
      res.json(shop);
    } else {
      res.status(404).json({ message: 'Shop not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a shop
// @route   POST /api/shops
// @access  Private/Admin
const createShop = async (req, res) => {
  try {
    const { name, description, image, collegeId, vendorId, estimatedPreparationTime } = req.body;
    
    const shop = new Shop({
      name,
      description,
      image,
      collegeId,
      vendorId,
      estimatedPreparationTime,
    });

    const createdShop = await shop.save();
    res.status(201).json(createdShop);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get logged in vendor's shop
// @route   GET /api/shops/my-shop
// @access  Private/Vendor
const getMyShop = async (req, res) => {
  try {
    if (req.user.role !== 'VENDOR') {
      return res.status(403).json({ message: 'Only vendors have a shop' });
    }
    
    const shop = await Shop.findById(req.user.outletId)
      .populate('collegeId', 'name')
      .populate('foodCourtId', 'name');
    if (shop) {
      res.json(shop);
    } else {
      res.status(404).json({ message: 'Shop not found for this vendor' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update shop status (isOpen, etc)
// @route   PUT /api/shops/:id
// @access  Private/Vendor or Admin
const updateShop = async (req, res) => {
  try {
    const { isOpen, estimatedPreparationTime, description } = req.body;
    const shop = await Shop.findById(req.params.id);

    if (shop) {
      if (req.user.role === 'VENDOR') {
        if (!req.user.outletId || shop._id.toString() !== req.user.outletId.toString()) {
          return res.status(403).json({ message: 'Not authorized to update this shop' });
        }
      }

      if (isOpen !== undefined) shop.isOpen = isOpen;
      if (estimatedPreparationTime !== undefined) shop.estimatedPreparationTime = estimatedPreparationTime;
      if (description !== undefined) shop.description = description;

      const updatedShop = await shop.save();
      res.json(updatedShop);
    } else {
      res.status(404).json({ message: 'Shop not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getShops, getShopById, createShop, updateShop, getMyShop };
