const MenuItem = require('../models/MenuItem');
const Shop = require('../models/Shop');

// @desc    Get menu for a specific shop
// @route   GET /api/shops/:shopId/menu
// @access  Public
const getMenuByShop = async (req, res) => {
  try {
    const menuItems = await MenuItem.find({ shopId: req.params.shopId });
    res.json(menuItems);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a menu item
// @route   POST /api/menu
// @access  Private/Vendor
const addMenuItem = async (req, res) => {
  try {
    const { name, description, price, category, image, isAvailable } = req.body;
    
    // Enforce isolation: Vendors can ONLY add to their assigned outletId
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
