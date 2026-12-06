const Shop = require('../models/Shop');
const College = require('../models/College');
const FoodCourt = require('../models/FoodCourt');
const mongoose = require('mongoose');
const {
  resolvePersistedShop,
  getVendorAuthorizedShopIds,
  selectDefaultAuthorizedShopId,
  isValidObjectIdHex,
} = require('../utils/resolveSkipQueueShop');

const formatPersistedShop = (shop) => {
  const obj = typeof shop?.toObject === 'function' ? shop.toObject() : { ...shop };
  return {
    ...obj,
    isShowcaseOnly: false,
    isOrderable:
      obj.isActive !== false &&
      obj.isOpen !== false &&
      obj.foodCourtId?.status !== 'CLOSED',
  };
};

const formatShowcaseShop = (shop) => ({
  ...shop,
  isShowcaseOnly: true,
  isOrderable: false,
});

// Authentic 22 Campus Shops for instant 0ms response
const AUTHENTIC_SHOPS = [
  // Campus Café (8 Outlets)
  {
    _id: 'nescafe-campus',
    name: 'NesCafe',
    foodCourtId: { _id: 'fc-campus', name: 'Campus Café', status: 'OPEN' },
    description: 'Artisanal hot & cold coffees, signature sandwiches, fresh pastas, loaded fries, and krushers.',
    image: '/images/kitchens/nescafe-campus.webp',
    estimatedPreparationTime: 10,
    isOpen: true
  },
  {
    _id: 'kitchen-ette-campus',
    name: 'Kitchen Ette',
    foodCourtId: { _id: 'fc-campus', name: 'Campus Café', status: 'OPEN' },
    description: 'Authentic homestyle North Indian thalis, stuffed tawa paranthas, and rich gravies.',
    image: '/images/kitchens/kitchen-ette-campus.webp',
    estimatedPreparationTime: 12,
    isOpen: true
  },
  {
    _id: 'chai-sutta-campus',
    name: 'Chai Sutta Bar',
    foodCourtId: { _id: 'fc-campus', name: 'Campus Café', status: 'OPEN' },
    description: 'Famous aromatic kulhad chai varieties, toasted bun maska, and peri-peri snacks.',
    image: '/images/kitchens/chai-sutta-campus.webp',
    estimatedPreparationTime: 5,
    isOpen: true
  },
  {
    _id: 'protein-house-campus',
    name: 'Protein House',
    foodCourtId: { _id: 'fc-campus', name: 'Campus Café', status: 'OPEN' },
    description: 'High-protein fitness meals, wholesome tofu subs, hearty salads, and clean shakes.',
    image: '/images/kitchens/protein-house-campus.webp',
    estimatedPreparationTime: 10,
    isOpen: true
  },
  {
    _id: 'nand-juice-campus',
    name: 'Nand Juice',
    foodCourtId: { _id: 'fc-campus', name: 'Campus Café', status: 'OPEN' },
    description: '100% fresh cold-pressed seasonal juices, fruit platters, and thick milkshakes.',
    image: '/images/kitchens/nand-juice-campus.webp',
    estimatedPreparationTime: 6,
    isOpen: true
  },
  {
    _id: 'belgian-waffle-campus',
    name: 'Belgian Waffle',
    foodCourtId: { _id: 'fc-campus', name: 'Campus Café', status: 'OPEN' },
    description: 'Crispy warm waffles, loaded chocolate drizzles, red velvet, and ice cream combos.',
    image: '/images/kitchens/belgian-waffle-campus.webp',
    estimatedPreparationTime: 8,
    isOpen: true
  },
  {
    _id: 'tripti-campus',
    name: 'Tripti',
    foodCourtId: { _id: 'fc-campus', name: 'Campus Café', status: 'OPEN' },
    description: 'Delicious Indian street snacks, samosa chaat, chole bhature, and hot beverages.',
    image: '/images/kitchens/tripti-campus.webp',
    estimatedPreparationTime: 7,
    isOpen: true
  },
  {
    _id: 'oven-express-campus',
    name: 'Oven Express',
    foodCourtId: { _id: 'fc-campus', name: 'Campus Café', status: 'OPEN' },
    description: 'Wood-fired oven pizzas, cheesy garlic breads, stuffed calzones, and burgers.',
    image: '/images/kitchens/oven-express-campus.webp',
    estimatedPreparationTime: 12,
    isOpen: true
  },

  // Apartment Food Courts (12 Outlets)
  {
    _id: 'soya-chaap-apt',
    name: 'Soya Chaap Amritsari Kulcha',
    foodCourtId: { _id: 'fc-apt', name: 'Apartment Food Courts', status: 'OPEN' },
    description: 'Tandoori malai chaap, Amritsari chur chur kulchas, and rich gravies.',
    image: '/images/kitchens/soya-chaap-apt.webp',
    estimatedPreparationTime: 15,
    isOpen: true
  },
  {
    _id: 'south-city-apt',
    name: 'South City Café',
    foodCourtId: { _id: 'fc-apt', name: 'Apartment Food Courts', status: 'OPEN' },
    description: 'Traditional South Indian dosas, ghee podi idlis, crispy vadas, and filter coffee.',
    image: '/images/kitchens/south-city-apt.webp',
    estimatedPreparationTime: 8,
    isOpen: true
  },
  {
    _id: 'basant-icecream-apt',
    name: 'Basant Ice Cream',
    foodCourtId: { _id: 'fc-apt', name: 'Apartment Food Courts', status: 'OPEN' },
    description: 'Legendary Punjab ice creams, thick sundaes, royal kulfis, and rabri falooda.',
    image: '/images/kitchens/basant-icecream-apt.webp',
    estimatedPreparationTime: 5,
    isOpen: true
  },
  {
    _id: 'kitchen-ette-apt',
    name: 'Kitchen Ette',
    foodCourtId: { _id: 'fc-apt', name: 'Apartment Food Courts', status: 'OPEN' },
    description: 'Special student meal thalis, dal makhani, shahi paneer, and hot rotis.',
    image: '/images/kitchens/kitchen-ette-apt.webp',
    estimatedPreparationTime: 12,
    isOpen: true
  },
  {
    _id: 'nand-juice-apt',
    name: 'Nand Juice',
    foodCourtId: { _id: 'fc-apt', name: 'Apartment Food Courts', status: 'OPEN' },
    description: 'Fresh seasonal fruit bowls, citrus juices, energy smoothies, and coconut water.',
    image: '/images/kitchens/nand-juice-apt.webp',
    estimatedPreparationTime: 5,
    isOpen: true
  },
  {
    _id: 'nescafe-apt',
    name: 'NesCafe',
    foodCourtId: { _id: 'fc-apt', name: 'Apartment Food Courts', status: 'OPEN' },
    description: 'Signature iced frappes, grilled paninis, cheese garlic bread, and maggi.',
    image: '/images/kitchens/nescafe-apt.webp',
    estimatedPreparationTime: 8,
    isOpen: true
  },
  {
    _id: 'protein-house-apt',
    name: 'Protein House',
    foodCourtId: { _id: 'fc-apt', name: 'Apartment Food Courts', status: 'OPEN' },
    description: 'Gym diets, boiled sprouts, peanut butter oats bowls, and clean whey smoothies.',
    image: '/images/kitchens/protein-house-apt.webp',
    estimatedPreparationTime: 10,
    isOpen: true
  },
  {
    _id: 'south-centre-apt',
    name: 'South Centre',
    foodCourtId: { _id: 'fc-apt', name: 'Apartment Food Courts', status: 'OPEN' },
    description: 'Mysore masala dosas, onion uttapams, piping hot sambar, and coconut chutney.',
    image: '/images/kitchens/south-centre-apt.webp',
    estimatedPreparationTime: 9,
    isOpen: true
  },
  {
    _id: 'yippee-apt',
    name: 'Yippee Café',
    foodCourtId: { _id: 'fc-apt', name: 'Apartment Food Courts', status: 'OPEN' },
    description: 'Quick-tossed spicy noodles, schezwan stir-fry bowls, and cheesy bites.',
    image: '/images/kitchens/yippee-apt.webp',
    estimatedPreparationTime: 7,
    isOpen: true
  },
  {
    _id: 'kannu-chai-apt',
    name: 'Kannu Ki Chai',
    foodCourtId: { _id: 'fc-apt', name: 'Apartment Food Courts', status: 'OPEN' },
    description: 'Pure milk adrak-elaichi chai, crusty samosas, and evening snacks.',
    image: '/images/kitchens/kannu-chai-apt.webp',
    estimatedPreparationTime: 4,
    isOpen: true
  },
  {
    _id: 'chinese-cafe-apt',
    name: 'Chinese Café',
    foodCourtId: { _id: 'fc-apt', name: 'Apartment Food Courts', status: 'OPEN' },
    description: 'Hakka noodles, manchurian gravies, chilli paneer, and fried rice bowls.',
    image: '/images/kitchens/chinese-cafe-apt.webp',
    estimatedPreparationTime: 11,
    isOpen: true
  },
  {
    _id: 'dimsum-apt',
    name: 'Dimsum',
    foodCourtId: { _id: 'fc-apt', name: 'Apartment Food Courts', status: 'OPEN' },
    description: 'Steamed momos, fried kurkure momos, chilli garlic dip, and hot wonton soups.',
    image: '/images/kitchens/dimsum-apt.webp',
    estimatedPreparationTime: 8,
    isOpen: true
  }
];

// @desc    Fetch all shops
// @route   GET /api/shops
// @access  Public
const getShops = async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      try {
        const shops = await Shop.find({}).populate('foodCourtId', 'name status');
        if (shops && shops.length > 0) {
          return res.json(shops.map(formatPersistedShop));
        }
      } catch (e) {
        console.warn('DB Shop.find failed, returning showcase campus outlets immediately');
      }
    }
    return res.json(AUTHENTIC_SHOPS.map(formatShowcaseShop));
  } catch (error) {
    return res.json(AUTHENTIC_SHOPS.map(formatShowcaseShop));
  }
};

// @desc    Fetch single shop (by persisted ObjectId or valid slug)
// @route   GET /api/shops/:id
// @access  Public
const getShopById = async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      try {
        const shop = await resolvePersistedShop(req.params.id);
        return res.json(formatPersistedShop(shop));
      } catch (resolveErr) {
        if (resolveErr.statusCode === 400) {
          return res.status(400).json({ message: resolveErr.message });
        }
      }
    }

    const cached = AUTHENTIC_SHOPS.find(
      (s) => s._id === req.params.id || s.name.toLowerCase() === String(req.params.id).toLowerCase()
    );
    if (cached) return res.json(formatShowcaseShop(cached));

    return res.status(404).json({ message: 'Shop not found' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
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

// @desc    Get logged in vendor's shop(s)
// @route   GET /api/shops/my-shop
// @access  Private/Vendor
const getMyShop = async (req, res) => {
  try {
    if (req.user.role !== 'VENDOR') {
      return res.status(403).json({ message: 'Only vendors have a shop' });
    }

    const shopIds = await getVendorAuthorizedShopIds(req.user);
    const preferredId = selectDefaultAuthorizedShopId(req.user, shopIds);
    if (!preferredId) {
      return res.status(404).json({ message: 'No active shop owned by this vendor' });
    }

    const shop = await Shop.findById(preferredId)
      .populate('collegeId', 'name')
      .populate('foodCourtId', 'name');
    if (shop && shop.isActive !== false) {
      return res.json(formatPersistedShop(shop));
    }
    return res.status(404).json({ message: 'No active shop owned by this vendor' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get all active shops owned by logged in vendor
// @route   GET /api/shops/vendor/my-shops
// @access  Private/Vendor
const getMyShops = async (req, res) => {
  try {
    if (req.user.role !== 'VENDOR') {
      return res.status(403).json({ message: 'Only vendors have owned shops' });
    }

    const shopIds = await getVendorAuthorizedShopIds(req.user);
    if (!shopIds || shopIds.length === 0) {
      return res.json([]);
    }

    const shops = await Shop.find({ _id: { $in: shopIds }, isActive: true })
      .populate('collegeId', 'name')
      .populate('foodCourtId', 'name status')
      .sort({ name: 1 });

    return res.json(shops.map((shop) => formatPersistedShop(shop)));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Update shop status (isOpen, etc)
// @route   PUT /api/shops/:id
// @access  Private/Vendor or Admin
const updateShop = async (req, res) => {
  try {
    if (!isValidObjectIdHex(req.params.id)) {
      return res.status(400).json({ message: 'Invalid shop ID' });
    }
    const { isOpen, isActive, estimatedPreparationTime, description } = req.body;
    const shop = await Shop.findById(req.params.id);

    if (shop) {
      if (req.user.role === 'VENDOR') {
        const authorizedShopIds = (await getVendorAuthorizedShopIds(req.user)).map((id) => id.toString());
        if (!authorizedShopIds.includes(shop._id.toString())) {
          return res.status(403).json({ message: 'Not authorized to update this shop' });
        }
      }

      if (isOpen !== undefined) shop.isOpen = isOpen;
      if (isActive !== undefined && ['ADMIN', 'MASTER_ADMIN'].includes(req.user.role)) {
        shop.isActive = Boolean(isActive);
      }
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

module.exports = { getShops, getShopById, createShop, updateShop, getMyShop, getMyShops };
