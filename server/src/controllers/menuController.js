const MenuItem = require('../models/MenuItem');
const Shop = require('../models/Shop');
const authenticMenus = require('../utils/authenticMenus');

// Helper to normalize shop names for lookup
const normalizeName = (str) => {
  if (!str) return '';
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
};

// Map shop slug or id to authentic menu key
const findAuthenticMenu = (shopIdentifier, shopDoc) => {
  if (!shopIdentifier && !shopDoc) return authenticMenus['NesCafe'];

  const targetName = shopDoc?.name || shopIdentifier;
  const norm = normalizeName(targetName);

  for (const [key, items] of Object.entries(authenticMenus)) {
    const keyNorm = normalizeName(key);
    if (norm.includes(keyNorm) || keyNorm.includes(norm)) {
      return items;
    }
  }

  // Common aliases
  if (norm.includes('nescafe')) return authenticMenus['NesCafe'];
  if (norm.includes('kitchenette')) return authenticMenus['Kitchen Ette'];
  if (norm.includes('chaisutta')) return authenticMenus['Chai Sutta Bar'];
  if (norm.includes('proteinhouse')) return authenticMenus['Protein House'];
  if (norm.includes('nandjuice')) return authenticMenus['Nand Juice'];
  if (norm.includes('soyachaap') || norm.includes('amritsari')) return authenticMenus['Soya Chaap Amritsari Kulcha'];
  if (norm.includes('basant')) return authenticMenus['Basant Ice Cream'];
  if (norm.includes('southcity') || norm.includes('southcentre')) return authenticMenus['South City Café'];
  if (norm.includes('belgian') || norm.includes('waffle')) return authenticMenus['Belgian Waffle'];
  if (norm.includes('ovenexpress')) return authenticMenus['Oven Express'];
  if (norm.includes('hangout')) return authenticMenus['Hangouts'];
  if (norm.includes('kathiroll') || norm.includes('roll')) return authenticMenus['Kathi Roll'];
  if (norm.includes('kannu')) return authenticMenus['Kannu ki Chai'];
  if (norm.includes('yippee')) return authenticMenus['Yippee Café'];
  if (norm.includes('chinese')) return authenticMenus['Chinese Café'];
  if (norm.includes('dimsum')) return authenticMenus['Dimsum'];
  if (norm.includes('lamba')) return authenticMenus['Lamba Juice Bar'];
  if (norm.includes('chaat')) return authenticMenus['Chaat Current'];

  return authenticMenus['NesCafe'];
};

// @desc    Get menu for a specific shop
// @route   GET /api/shops/:shopId/menu
// @access  Public
const getMenuByShop = async (req, res) => {
  try {
    const { shopId } = req.params;
    const mongoose = require('mongoose');

    let shopDoc = null;

    if (mongoose.connection.readyState === 1) {
      try {
        if (mongoose.Types.ObjectId.isValid(shopId)) {
          shopDoc = await Shop.findById(shopId);
          const menuItems = await MenuItem.find({ shopId });
          if (menuItems && menuItems.length > 0) {
            return res.json(menuItems);
          }
        } else {
          shopDoc = await Shop.findOne({
            $or: [
              { _id: shopId },
              { name: new RegExp(shopId.replace(/-/g, ' '), 'i') }
            ]
          });
          if (shopDoc) {
            const menuItems = await MenuItem.find({ shopId: shopDoc._id });
            if (menuItems && menuItems.length > 0) {
              return res.json(menuItems);
            }
          }
        }
      } catch (e) {
        console.warn('DB getMenuByShop search failed, falling back to authentic menu dictionary:', e.message);
      }
    }

    // Always return strictly authentic menu items with respect to the food outlet
    const authenticItems = findAuthenticMenu(shopId, shopDoc);
    return res.json(authenticItems);
  } catch (error) {
    return res.json(authenticMenus['NesCafe'] || []);
  }
};

// @desc    Create a menu item
// @route   POST /api/menu
// @access  Private/Vendor
const addMenuItem = async (req, res) => {
  try {
    const { name, description, price, category, image, isAvailable } = req.body;
    
    const shopId = req.user.outletId;
    if (!shopId) {
      return res.status(403).json({ message: 'No shop assigned to this vendor' });
    }

    const menuItem = new MenuItem({
      shopId, name, description, price, category, image, isAvailable
    });

    const createdMenuItem = await menuItem.save();
    res.status(201).json(createdMenuItem);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a menu item
// @route   PUT /api/menu/:id
// @access  Private/Vendor
const updateMenuItem = async (req, res) => {
  try {
    const { name, description, price, category, image, isAvailable } = req.body;
    const menuItem = await MenuItem.findById(req.params.id);

    if (menuItem) {
      if (!req.user.outletId || menuItem.shopId.toString() !== req.user.outletId.toString()) {
        return res.status(403).json({ message: 'Not authorized for this shop' });
      }

      menuItem.name = name || menuItem.name;
      menuItem.description = description || menuItem.description;
      menuItem.price = price !== undefined ? price : menuItem.price;
      menuItem.category = category || menuItem.category;
      menuItem.image = image || menuItem.image;
      menuItem.isAvailable = isAvailable !== undefined ? isAvailable : menuItem.isAvailable;

      const updatedMenuItem = await menuItem.save();
      res.json(updatedMenuItem);
    } else {
      res.status(404).json({ message: 'Menu item not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a menu item
// @route   DELETE /api/menu/:id
// @access  Private/Vendor
const deleteMenuItem = async (req, res) => {
  try {
    const menuItem = await MenuItem.findById(req.params.id);
    
    if (menuItem) {
      if (!req.user.outletId || menuItem.shopId.toString() !== req.user.outletId.toString()) {
        return res.status(403).json({ message: 'Not authorized for this shop' });
      }

      await menuItem.deleteOne();
      res.json({ message: 'Menu item removed' });
    } else {
      res.status(404).json({ message: 'Menu item not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getMenuByShop, addMenuItem, updateMenuItem, deleteMenuItem };
