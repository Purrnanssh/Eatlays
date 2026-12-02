const mongoose = require('mongoose');
const Shop = require('../models/Shop');

// Canonical Skip the Queue campus outlet slug-to-name/food-court catalog
const SHOP_SLUG_CATALOG = {
  'nescafe-campus': { name: 'NesCafe', foodCourtName: 'Campus Café' },
  'kitchen-ette-campus': { name: 'Kitchen Ette', foodCourtName: 'Campus Café' },
  'chai-sutta-campus': { name: 'Chai Sutta Bar', foodCourtName: 'Campus Café' },
  'protein-house-campus': { name: 'Protein House', foodCourtName: 'Campus Café' },
  'nand-juice-campus': { name: 'Nand Juice', foodCourtName: 'Campus Café' },
  'belgian-waffle-campus': { name: 'Belgian Waffle', foodCourtName: 'Campus Café' },
  'tripti-campus': { name: 'Tripti', foodCourtName: 'Campus Café' },
  'oven-express-campus': { name: 'Oven Express', foodCourtName: 'Campus Café' },
  'soya-chaap-apt': { name: 'Soya Chaap Amritsari Kulcha', foodCourtName: 'Apartment Food Courts' },
  'south-city-apt': { name: 'South City Café', foodCourtName: 'Apartment Food Courts' },
  'basant-icecream-apt': { name: 'Basant Ice Cream', foodCourtName: 'Apartment Food Courts' },
  'kitchen-ette-apt': { name: 'Kitchen Ette', foodCourtName: 'Apartment Food Courts' },
  'nand-juice-apt': { name: 'Nand Juice', foodCourtName: 'Apartment Food Courts' },
  'nescafe-apt': { name: 'NesCafe', foodCourtName: 'Apartment Food Courts' },
  'protein-house-apt': { name: 'Protein House', foodCourtName: 'Apartment Food Courts' },
  'south-centre-apt': { name: 'South Centre', foodCourtName: 'Apartment Food Courts' },
  'yippee-apt': { name: 'Yippee Café', foodCourtName: 'Apartment Food Courts' },
  'kannu-chai-apt': { name: 'Kannu Ki Chai', foodCourtName: 'Apartment Food Courts' },
  'chinese-cafe-apt': { name: 'Chinese Café', foodCourtName: 'Apartment Food Courts' },
  'dimsum-apt': { name: 'Dimsum', foodCourtName: 'Apartment Food Courts' },
  'hangouts-campus': { name: 'Hangouts', foodCourtName: 'Campus Café' },
  'kathi-roll-campus': { name: 'Kathi Roll', foodCourtName: 'Campus Café' },
  'lamba-juice-apt': { name: 'Lamba Juice Bar', foodCourtName: 'Apartment Food Courts' },
  'lamba-juice-campus': { name: 'Lamba Juice Bar', foodCourtName: 'Apartment Food Courts' },
  'chaat-current-apt': { name: 'Chaat Current', foodCourtName: 'Apartment Food Courts' },
  'chaat-current-campus': { name: 'Chaat Current', foodCourtName: 'Apartment Food Courts' },
};

const HEX_24_REGEX = /^[a-fA-F0-9]{24}$/;
const HEX_ONLY_REGEX = /^[a-fA-F0-9]+$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const isValidObjectIdHex = (val) => typeof val === 'string' && HEX_24_REGEX.test(val.trim());

/**
 * Resolve a Skip the Queue shop reference (strict 24-hex ObjectId OR shop slug)
 * to a real persisted MongoDB Shop document. Never fabricates ObjectIds from slugs.
 */
const resolvePersistedShop = async (shopIdentifier) => {
  if (!shopIdentifier || typeof shopIdentifier !== 'string') {
    const err = new Error('shopId is required');
    err.statusCode = 400;
    throw err;
  }

  const trimmed = shopIdentifier.trim();
  if (!trimmed) {
    const err = new Error('shopId is required');
    err.statusCode = 400;
    throw err;
  }

  // Case 1: Strict 24-char ObjectId
  if (HEX_24_REGEX.test(trimmed)) {
    const shop = await Shop.findById(trimmed).populate('foodCourtId', 'name status');
    if (!shop) {
      const err = new Error('Shop not found');
      err.statusCode = 404;
      throw err;
    }
    return shop;
  }

  // Reject malformed ObjectId-like hex strings or invalid characters explicitly
  const normalizedSlug = trimmed.toLowerCase();
  if (HEX_ONLY_REGEX.test(trimmed) || !SLUG_REGEX.test(normalizedSlug)) {
    const err = new Error('Invalid shopId format');
    err.statusCode = 400;
    throw err;
  }

  // Case 2: Match persisted slug field first
  let shop = await Shop.findOne({ slug: normalizedSlug }).populate('foodCourtId', 'name status');
  if (shop) {
    return shop;
  }

  // Case 3: Map known catalog slug -> persisted Shop name + foodCourtId.name
  const catalogEntry = SHOP_SLUG_CATALOG[normalizedSlug];
  if (catalogEntry) {
    const escapedName = catalogEntry.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const candidates = await Shop.find({
      name: new RegExp(`^${escapedName}$`, 'i'),
    }).populate('foodCourtId', 'name status');

    if (candidates && candidates.length > 0) {
      const fcMatch = candidates.find(
        (c) => (c.foodCourtId?.name || '').toLowerCase() === catalogEntry.foodCourtName.toLowerCase()
      );
      return fcMatch || candidates[0];
    }
  }

  const err = new Error(`Shop not found for identifier '${trimmed}'`);
  err.statusCode = 404;
  throw err;
};

/**
 * Resolve all persisted active Shop ObjectIds authoritatively owned by the authenticated vendor.
 * Uses Shop.vendorId as the single authoritative ownership link; User.outletId never grants
 * independent access and inactive shops (isActive === false) are excluded.
 */
const getVendorAuthorizedShopIds = async (user) => {
  if (!user || !user._id) return [];

  const ownedShops = await Shop.find({
    vendorId: user._id,
    isActive: { $ne: false },
  }).select('_id isActive');

  const idMap = new Map();
  for (const s of ownedShops || []) {
    if (s?._id && s.isActive !== false) {
      idMap.set(s._id.toString(), s._id);
    }
  }

  return Array.from(idMap.values()).sort((a, b) =>
    a.toString().localeCompare(b.toString())
  );
};

/**
 * Deterministically select a vendor's default outlet from already-authorized shops.
 * Uses user.outletId as a preference ONLY when that ID is in authorizedShopIds.
 */
const selectDefaultAuthorizedShopId = (user, authorizedShopIds = []) => {
  if (!Array.isArray(authorizedShopIds) || authorizedShopIds.length === 0) {
    return null;
  }

  const preferredRaw = user?.outletId ? user.outletId.toString().trim() : '';
  if (preferredRaw && isValidObjectIdHex(preferredRaw)) {
    const matched = authorizedShopIds.find((id) => id.toString() === preferredRaw);
    if (matched) return matched;
  }

  return authorizedShopIds[0];
};

module.exports = {
  SHOP_SLUG_CATALOG,
  isValidObjectIdHex,
  resolvePersistedShop,
  getVendorAuthorizedShopIds,
  selectDefaultAuthorizedShopId,
};
