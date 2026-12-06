const MenuItem = require('../models/MenuItem');
const Shop = require('../models/Shop');
const authenticMenus = require('../utils/authenticMenus');
const {
  resolvePersistedShop,
  getVendorAuthorizedShopIds,
  selectDefaultAuthorizedShopId,
  isValidObjectIdHex,
} = require('../utils/resolveSkipQueueShop');

const formatPersistedMenuItem = (item, shopDoc) => {
  const obj = typeof item?.toObject === 'function' ? item.toObject() : { ...item };
  const shopOrderable =
    !shopDoc ||
    (shopDoc.isActive !== false &&
      shopDoc.isOpen !== false &&
      shopDoc.foodCourtId?.status !== 'CLOSED');
  return {
    ...obj,
    isShowcaseOnly: false,
    isOrderable: obj.isAvailable !== false && shopOrderable,
  };
};

const formatShowcaseMenuItems = (items = []) =>
  items.map((item) => ({
    ...item,
    isShowcaseOnly: true,
    isOrderable: false,
  }));

// Helper to normalize shop names for lookup
const normalizeName = (str) => {
  if (!str) return '';
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
};

// Map shop slug or id to authentic menu key (strictMode avoids falling back to NesCafe for unmatched shops)
const findAuthenticMenu = (shopIdentifier, shopDoc, { strict = false } = {}) => {
  if (!shopIdentifier && !shopDoc) return strict ? [] : authenticMenus['NesCafe'];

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

  return strict ? [] : authenticMenus['NesCafe'];
};

// @desc    Get all dishes across all shops (optionally filtered by query)
// @route   GET /api/menu/dishes
// @access  Public
const getAllDishes = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const toShopSummary = (shop) => ({
      _id: String(shop._id),
      slug: shop.slug || '',
      name: shop.name,
      foodCourtId: shop.foodCourtId || { name: 'Campus Café' },
      isOpen: shop.isOpen !== false,
      estimatedPreparationTime: shop.estimatedPreparationTime || 10,
      image: shop.image || '',
      description: shop.description || '',
    });

    const dishes = [];

    if (mongoose.connection.readyState === 1) {
      try {
        const shops = await Shop.find({ isActive: { $ne: false } })
          .populate('foodCourtId', 'name status')
          .lean();

        if (shops.length > 0) {
          const shopIds = shops.map((s) => s._id);
          const allPersisted = await MenuItem.find({ shopId: { $in: shopIds } }).lean();
          const byShop = new Map();
          for (const item of allPersisted) {
            const sid = String(item.shopId);
            if (!byShop.has(sid)) byShop.set(sid, []);
            byShop.get(sid).push(item);
          }

          for (const shop of shops) {
            const sid = String(shop._id);
            const shopSummary = toShopSummary(shop);
            const persisted = byShop.get(sid);
            if (persisted && persisted.length > 0) {
              for (const item of persisted) {
                const formatted = formatPersistedMenuItem(item, shop);
                dishes.push({ ...formatted, shop: shopSummary });
              }
            } else {
              const fallback = findAuthenticMenu(sid, shop, { strict: true });
              for (const item of formatShowcaseMenuItems(fallback)) {
                dishes.push({
                  ...item,
                  _id: `${sid}__${item._id || normalizeName(item.name)}`,
                  shopId: sid,
                  shop: shopSummary,
                });
              }
            }
          }
        }
      } catch (e) {
        console.warn('DB getAllDishes failed, falling back to showcase menus:', e.message);
      }
    }

    if (dishes.length === 0) {
      for (const [outletName, items] of Object.entries(authenticMenus)) {
        const sid = normalizeName(outletName);
        const shopSummary = {
          _id: sid,
          name: outletName,
          foodCourtId: { name: 'Campus Café' },
          isOpen: true,
          estimatedPreparationTime: 10,
          image: '',
          description: '',
        };
        for (const item of formatShowcaseMenuItems(items)) {
          dishes.push({
            ...item,
            _id: `${sid}__${item._id || normalizeName(item.name)}`,
            shopId: sid,
            shop: shopSummary,
          });
        }
      }
    }

    const filtered = q
      ? dishes.filter((d) =>
          `${d.name || ''} ${d.category || ''} ${d.description || ''} ${d.shop?.name || ''}`
            .toLowerCase()
            .includes(q)
        )
      : dishes;

    return res.json(filtered);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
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
        shopDoc = await resolvePersistedShop(shopId);
        const menuItems = await MenuItem.find({ shopId: shopDoc._id });
        if (menuItems && menuItems.length > 0) {
          return res.json(menuItems.map((item) => formatPersistedMenuItem(item, shopDoc)));
        }
      } catch (e) {
        if (e.statusCode === 400) {
          return res.status(400).json({ message: e.message });
        }
        console.warn('DB getMenuByShop search failed, serving showcase menu:', e.message);
      }
    }

    // Fallback items are browse-only showcase records and strictly non-orderable
    const authenticItems = findAuthenticMenu(shopId, shopDoc);
    return res.json(formatShowcaseMenuItems(authenticItems));
  } catch (error) {
    return res.json(formatShowcaseMenuItems(authenticMenus['NesCafe'] || []));
  }
};

// @desc    Create a menu item
// @route   POST /api/menu
// @access  Private/Vendor or Admin
const addMenuItem = async (req, res) => {
  try {
    const { name, description, price, category, image, isAvailable, shopId: bodyShopId } = req.body;
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const numericPrice = Number(price);

    if (!trimmedName) {
      return res.status(400).json({ message: 'Menu item name is required' });
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      return res.status(400).json({ message: 'Menu item price must be a non-negative number' });
    }

    let targetShopId = null;

    if (req.user.role === 'VENDOR') {
      const authorizedShopIds = await getVendorAuthorizedShopIds(req.user);

      if (bodyShopId !== undefined && bodyShopId !== null && String(bodyShopId).trim() !== '') {
        const trimmedShopId = String(bodyShopId).trim();
        if (!isValidObjectIdHex(trimmedShopId)) {
          return res.status(400).json({ message: 'Invalid shopId' });
        }
        if (!authorizedShopIds.some((id) => id.toString() === trimmedShopId)) {
          return res.status(403).json({ message: 'Not authorized for this shop' });
        }
        targetShopId = trimmedShopId;
      } else {
        targetShopId = selectDefaultAuthorizedShopId(req.user, authorizedShopIds);
      }

      if (!targetShopId) {
        return res.status(403).json({ message: 'No active shop owned by this vendor' });
      }
    } else if (['ADMIN', 'MASTER_ADMIN'].includes(req.user.role)) {
      const trimmedShopId = bodyShopId !== undefined && bodyShopId !== null ? String(bodyShopId).trim() : '';
      if (!trimmedShopId || !isValidObjectIdHex(trimmedShopId)) {
        return res.status(400).json({ message: 'Valid shopId is required' });
      }
      const shop = await Shop.findById(trimmedShopId);
      if (!shop) {
        return res.status(404).json({ message: 'Shop not found' });
      }
      targetShopId = shop._id;
    } else {
      return res.status(403).json({ message: 'Not authorized to create menu items' });
    }

    const menuItem = new MenuItem({
      shopId: targetShopId,
      name: trimmedName,
      description: description !== undefined ? String(description).trim() : '',
      price: numericPrice,
      category: category || 'Snacks & Quick Bites',
      image: image !== undefined ? String(image).trim() : '',
      isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
    });

    const createdMenuItem = await menuItem.save();
    return res.status(201).json(createdMenuItem);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Update a menu item
// @route   PUT /api/menu/:id
// @access  Private/Vendor
const updateMenuItem = async (req, res) => {
  try {
    if (!isValidObjectIdHex(req.params.id)) {
      return res.status(400).json({ message: 'Invalid menu item ID' });
    }
    const { name, description, price, category, image, isAvailable } = req.body;
    const menuItem = await MenuItem.findById(req.params.id);

    if (menuItem) {
      if (req.user.role === 'VENDOR') {
        const authorizedShopIds = (await getVendorAuthorizedShopIds(req.user)).map((id) => id.toString());
        if (!authorizedShopIds.includes(menuItem.shopId.toString())) {
          return res.status(403).json({ message: 'Not authorized for this shop' });
        }
      }

      if (name !== undefined) {
        const trimmedName = String(name).trim();
        if (!trimmedName) {
          return res.status(400).json({ message: 'Menu item name cannot be empty' });
        }
        menuItem.name = trimmedName;
      }
      if (description !== undefined) menuItem.description = String(description).trim();
      if (price !== undefined) {
        const numericPrice = Number(price);
        if (!Number.isFinite(numericPrice) || numericPrice < 0) {
          return res.status(400).json({ message: 'Menu item price must be a non-negative number' });
        }
        menuItem.price = numericPrice;
      }
      if (category !== undefined) menuItem.category = String(category).trim() || menuItem.category;
      if (image !== undefined) menuItem.image = String(image).trim();
      if (isAvailable !== undefined) menuItem.isAvailable = Boolean(isAvailable);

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
    if (!isValidObjectIdHex(req.params.id)) {
      return res.status(400).json({ message: 'Invalid menu item ID' });
    }
    const menuItem = await MenuItem.findById(req.params.id);
    
    if (menuItem) {
      if (req.user.role === 'VENDOR') {
        const authorizedShopIds = (await getVendorAuthorizedShopIds(req.user)).map((id) => id.toString());
        if (!authorizedShopIds.includes(menuItem.shopId.toString())) {
          return res.status(403).json({ message: 'Not authorized for this shop' });
        }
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

module.exports = { getAllDishes, getMenuByShop, addMenuItem, updateMenuItem, deleteMenuItem };
