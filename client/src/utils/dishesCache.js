import axios from 'axios';
import { AUTHENTIC_MENUS } from '../data/authenticMenus';
import { getOutletHighlights } from './foodVisuals';

/*
 * Shared session cache for all campus dishes across every kitchen.
 * Uses GET /api/menu/dishes when available, and gracefully falls back to
 * parallel /api/shops/:id/menu fetches (or local showcase menus when offline).
 */
let cachedDishes = null;
let pendingRequest = null;

const HEX_24_REGEX = /^[a-fA-F0-9]{24}$/;

const normalizeKey = (str = '') => String(str).toLowerCase().replace(/[^a-z0-9]/g, '');

const buildShopMeta = (shop = {}) => {
  const highlights = getOutletHighlights(shop.name, shop.description);
  return {
    _id: String(shop._id || shop.id || ''),
    slug: shop.slug || '',
    name: shop.name || 'Campus Kitchen',
    courtName: shop.foodCourtId?.name || shop.location || 'Campus Café',
    isOpen: shop.isOpen !== false,
    prepTime: Number(shop.estimatedPreparationTime) || 10,
    rating: String(shop.rating || highlights.rating || '4.8'),
    description: shop.description || '',
    image: shop.image || '',
  };
};

const normalizeDish = (item, shopMeta) => {
  const rawId = String(item._id || item.id || normalizeKey(item.name));
  const isValidOrderableId = HEX_24_REGEX.test(rawId);
  const isShowcaseOnly = Boolean(item.isShowcaseOnly) || !isValidOrderableId;
  const isOrderable =
    !isShowcaseOnly &&
    item.isOrderable !== false &&
    item.isAvailable !== false &&
    shopMeta.isOpen !== false;

  return {
    ...item,
    _id: rawId,
    uid: `${shopMeta._id}::${rawId}`,
    shopId: shopMeta._id,
    price: Number(item.price) || 0,
    isVeg: item.isVeg !== false,
    isAvailable: item.isAvailable !== false,
    isShowcaseOnly,
    isOrderable,
    shop: shopMeta,
  };
};

const buildLocalShowcaseDishes = (shops = []) => {
  const out = [];
  if (Array.isArray(shops) && shops.length > 0) {
    for (const shop of shops) {
      const shopMeta = buildShopMeta(shop);
      const norm = normalizeKey(shop.name);
      let matchedItems = null;
      for (const [key, items] of Object.entries(AUTHENTIC_MENUS)) {
        const kNorm = normalizeKey(key);
        if (norm.includes(kNorm) || kNorm.includes(norm)) {
          matchedItems = items;
          break;
        }
      }
      if (!matchedItems && (norm.includes('southcentre') || norm.includes('southcity'))) {
        matchedItems = AUTHENTIC_MENUS['South City Café'];
      }
      if (!matchedItems) continue;
      for (const item of matchedItems) {
        out.push(normalizeDish({ ...item, isShowcaseOnly: true, isOrderable: false }, shopMeta));
      }
    }
    return out;
  }

  for (const [outletName, items] of Object.entries(AUTHENTIC_MENUS)) {
    const shopMeta = buildShopMeta({ _id: normalizeKey(outletName), name: outletName, isOpen: true });
    for (const item of items) {
      out.push(normalizeDish({ ...item, isShowcaseOnly: true, isOrderable: false }, shopMeta));
    }
  }
  return out;
};

export const getCachedDishes = () => cachedDishes;

export const fetchAllDishes = (shops = []) => {
  if (cachedDishes && cachedDishes.length > 0) {
    return Promise.resolve(cachedDishes);
  }
  if (pendingRequest) return pendingRequest;

  pendingRequest = (async () => {
    // 1. Prefer the unified backend endpoint when available
    try {
      const { data } = await axios.get('/api/menu/dishes');
      if (Array.isArray(data) && data.length > 0) {
        cachedDishes = data.map((d) => normalizeDish(d, buildShopMeta(d.shop || {})));
        return cachedDishes;
      }
    } catch {
      // Fall through to parallel per-shop menu fetch
    }

    // 2. Fallback: fetch menus for all known shops in parallel
    let shopList = Array.isArray(shops) && shops.length > 0 ? shops : [];
    if (shopList.length === 0) {
      try {
        const { data } = await axios.get('/api/shops');
        if (Array.isArray(data)) shopList = data;
      } catch {
        shopList = [];
      }
    }

    if (shopList.length > 0) {
      const results = await Promise.all(
        shopList.map(async (shop) => {
          const shopMeta = buildShopMeta(shop);
          try {
            const { data } = await axios.get(`/api/shops/${shopMeta._id}/menu`);
            if (!Array.isArray(data) || data.length === 0) return [];
            // Guard against legacy server fallback returning NesCafe showcase items for unrelated outlets
            const isMismatchedNescafeFallback =
              !normalizeKey(shopMeta.name).includes('nescafe') &&
              data.every((item) => item?.isShowcaseOnly && String(item?._id || '').startsWith('dish_nescafe_'));
            if (isMismatchedNescafeFallback) return [];
            return data.map((item) => normalizeDish(item, shopMeta));
          } catch {
            return [];
          }
        })
      );
      const flattened = results.flat();
      if (flattened.length > 0) {
        cachedDishes = flattened;
        return cachedDishes;
      }
    }

    // 3. Offline fallback from bundled showcase menus
    cachedDishes = buildLocalShowcaseDishes(shopList);
    return cachedDishes;
  })().finally(() => {
    pendingRequest = null;
  });

  return pendingRequest;
};

/* ───────────────────────── Craving Matching ───────────────────────── */

const NON_VEG_MEAT_RE = /\b(chicken|mutton|egg|eggs|fish|prawn|prawns|shrimp|lamb|meat|beef|pork)\b/i;

// Curated dish matchers per grouped craving section so matches are authentic and never bleed
// across cuisines (e.g. Paneer Pizza stays in Pizza, Spring Rolls stay in Chinese,
// Vada Pav stays in Chaat & Snacks, and Veg Biryani strictly excludes non-veg items).
const CRAVING_MATCHERS = {
  'north-indian': (dish) => {
    const name = dish.name || '';
    const cat = dish.category || '';
    const hay = `${name} ${cat}`;

    // Exclude items that belong cleanly to other cuisines/sections
    if (
      /\b(dosas?|idlis?|utt?apams?|vadas?|upma|momos?|dimsums?|noodles?|maggi|yippee|chowmein|manchurian|fried rice|spring rolls?|pizzas?|calzones?|burgers?|sandwich(?:es)?|paninis?|subz?|salads?|pastas?|wraps?|waffles?|ice[\s-]?creams?|shakes?|juices?|mojitos?|krushers?|coffees?|chai|tea|soya milk|100\s*gram|raw paneer|grill paneer)\b/i.test(
        hay
      )
    ) {
      return false;
    }
    // Keep Biryani & Veg Pulao in their dedicated Veg Biryani section
    if (/\b(biryanis?|pulao)\b/i.test(name)) return false;
    // Keep Indo-Chinese Chilli Paneer (dry/gravy) in Chinese, while Chilli Paneer Roll stays in North Indian
    if (/\bchilli paneer\b/i.test(name) && !/\brolls?\b/i.test(name)) return false;

    return [
      /\bthalis?\b/i,
      /\bchaap\b/i,
      /\bpaneer\b/i,
      /\bpar[ao]?nthas?\b/i,
      /\bparathas?\b/i,
      /\bpranthas?\b/i,
      /\bkulchas?\b/i,
      /\bnaans?\b/i,
      /\brotis?\b/i,
      /\brolls?\b/i,
      /\bkathi\b/i,
      /\btikkas?\b/i,
      /\btandoori\b/i,
      /\bkebabs?\b/i,
      /\bcholey?\s*bhature\b/i,
      /\baal[ou]+\s*poori\b/i,
      /\bdal\b/i,
      /\brajmah?\b/i,
      /\bkadhi\b/i,
      /\bsab[jz]i\b/i,
      /\braita\b/i,
      /\brogan josh\b/i,
      /\brara\b/i,
      /\bsoya\b/i,
      /\bgravy\b/i,
      /\bmain course\b/i,
      /\btawa se\b/i,
      /\bdesi munch\b/i,
    ].some((re) => re.test(hay));
  },

  'south-indian': (dish) => {
    const hay = `${dish.name || ''} ${dish.category || ''}`;
    if (/\bvada pav\b/i.test(hay)) return false;
    return [
      /\bdosas?\b/i,
      /\bidlis?\b/i,
      /\butt?apams?\b/i,
      /\bmedh?u\s*vada\b/i,
      /\bdahi\s*vada\b/i,
      /\bidli\s*&\s*vada\b/i,
      /\bsambar\b/i,
      /\bupma\b/i,
      /\bappam\b/i,
      /\bpongal\b/i,
      /\brasam\b/i,
    ].some((re) => re.test(hay));
  },

  // Strictly pure-vegetarian biryanis & aromatic veg pulaos
  'veg-biryani': (dish) => {
    if (dish.isVeg === false) return false;
    const name = dish.name || '';
    const cat = dish.category || '';
    if (NON_VEG_MEAT_RE.test(name)) return false;
    return /\bbiryanis?\b/i.test(`${name} ${cat}`) || /\bpulao\b/i.test(name);
  },

  chinese: (dish) => {
    const hay = `${dish.name || ''} ${dish.category || ''}`;
    if (/\b(dosas?|burgers?|pizzas?|sandwich(?:es)?|kathi|rolls?)\b/i.test(hay) && !/\bspring rolls?\b/i.test(hay)) {
      return false;
    }
    return [
      /\bmomos?\b/i,
      /\bdimsums?\b/i,
      /\bnoodles?\b/i,
      /\bmaggi\b/i,
      /\byippee\b/i,
      /\bchowmein\b/i,
      /\bfried rice\b/i,
      /\bmanchurian\b/i,
      /\bchilli paneer\b/i,
      /\bhoney chilli\b/i,
      /\bspring rolls?\b/i,
      /\bschezwan\b/i,
      /\bhakka\b/i,
      /\bwonton\b/i,
    ].some((re) => re.test(hay));
  },

  pizza: (dish) => {
    const hay = `${dish.name || ''} ${dish.category || ''}`;
    return [/\bpizzas?\b/i, /\bcalzones?\b/i, /\bgarlic bread/i].some((re) => re.test(hay));
  },

  burger: (dish) => {
    const hay = `${dish.name || ''} ${dish.category || ''}`;
    return /\bburgers?\b/i.test(hay);
  },

  'tea-coffee': (dish) => {
    const hay = `${dish.name || ''} ${dish.category || ''}`;
    if (/\b(fudge|sundaes?)\b/i.test(hay)) return false;
    return [
      /\bchai\b/i,
      /\btea\b/i,
      /\bcoffees?\b/i,
      /\bcappuccino\b/i,
      /\blatte\b/i,
      /\bamericano\b/i,
      /\bmocha\b/i,
      /\bfrappe\b/i,
      /\baffogato\b/i,
      /\bespresso\b/i,
      /\bhot chocolate\b/i,
    ].some((re) => re.test(hay));
  },

  'chaat-snacks': (dish) => {
    const hay = `${dish.name || ''} ${dish.category || ''}`;
    if (/\b(rolls?|burgers?|sandwich(?:es)?|subz?|wraps?|dosas?|idlis?|vadas?)\b/i.test(hay) && !/\bvada pav\b/i.test(hay)) {
      return false;
    }
    return [
      /\bchaat\b/i,
      /\bgolgapp/i,
      /\bpapdi\b/i,
      /\bbhel\b/i,
      /\bsev puri\b/i,
      /\bdahi bhalla\b/i,
      /\braj kachori\b/i,
      /\baloo tikki\b/i,
      /\bsamosas?\b/i,
      /\bvada pav\b/i,
      /\bbun maska\b/i,
      /\bpoha\b/i,
      /\bfries\b/i,
      /\bnachos\b/i,
      /\bpastas?\b/i,
    ].some((re) => re.test(hay));
  },

  'shakes-juices': (dish) => {
    const name = dish.name || '';
    const hay = `${name} ${dish.category || ''}`;
    if (/\bcoffee\b/i.test(name)) return false;
    return [
      /\bjuices?\b/i,
      /\bshakes?\b/i,
      /\bmilkshakes?\b/i,
      /\bsmoothies?\b/i,
      /\bmojitos?\b/i,
      /\bkrushers?\b/i,
      /\blassi\b/i,
      /\blime soda\b/i,
      /\blemonade\b/i,
      /\bmocktails?\b/i,
      /\bcoolers?\b/i,
      /\bblue curacao\b/i,
      /\bgreen apple\b/i,
      /\bsoya milk\b/i,
      /\bkesar milk\b/i,
    ].some((re) => re.test(hay));
  },

  desserts: (dish) => {
    const hay = `${dish.name || ''} ${dish.category || ''}`;
    if (/\b(coffees?|shakes?|krushers?)\b/i.test(hay)) return false;
    return [
      /\bwaffles?\b/i,
      /\bice[\s-]?creams?\b/i,
      /\bkulfis?\b/i,
      /\bsundaes?\b/i,
      /\bfal[ou]+da\b/i,
      /\bcustard\b/i,
      /\bcakes?\b/i,
      /\bbrownies?\b/i,
      /\bhot chocolate fudge\b/i,
      /\bmilk badam\b/i,
    ].some((re) => re.test(hay));
  },

  sandwiches: (dish) => {
    const hay = `${dish.name || ''} ${dish.category || ''}`;
    if (/\bsteamed.*momos?\b/i.test(hay)) return false;
    return /\b(sandwich(?:es)?|paninis?|subz?|wraps?|salads?|steam)\b/i.test(hay);
  },
};

export const matchDishToCraving = (dish, cravingQuery = '') => {
  const key = String(cravingQuery).trim().toLowerCase();
  if (!key) return false;
  const matcher = CRAVING_MATCHERS[key];
  if (matcher) {
    return matcher(dish);
  }
  const hay = `${dish.name || ''} ${dish.category || ''}`;
  return hay.toLowerCase().includes(key);
};

export const cleanDishDescription = (description) =>
  description && !/^freshly prepared .+ specialty at the counter\.?$/i.test(description.trim())
    ? description.trim()
    : '';

export const getDishBadge = (dish) => {
  if (!dish?.shop?.isOpen) return { label: 'Closed now', tone: 'dark' };
  const n = String(dish.name || '').toLowerCase();
  if (n.includes('spl') || n.includes('special') || n.includes('signature') || n.includes('maharaja')) {
    return { label: "Chef's special", tone: 'light' };
  }
  if (n.includes('ghee podi') || n.includes('mysore') || n.includes('butter masala') || n.includes('loaded')) {
    return { label: 'Popular', tone: 'light' };
  }
  return null;
};

/** Concise flavor/style pill derived from dish name when description is generic */
export const getDishFlavorTags = (dish, cravingQuery = '') => {
  const name = String(dish?.name || '').toLowerCase();
  const tags = [];
  if (name.includes('ghee podi')) tags.push('Ghee Podi');
  else if (name.includes('ghee')) tags.push('Pure Ghee');
  if (name.includes('butter')) tags.push('Buttery');
  if (name.includes('cheese')) tags.push('Cheesy');
  if (name.includes('paneer')) tags.push('Paneer');
  if (name.includes('schezwan') || name.includes('chilli') || name.includes('peri peri')) tags.push('Spicy');
  if (name.includes('mysore')) tags.push('Mysore Style');
  if (name.includes('jain')) tags.push('No Onion · Garlic');
  if (name.includes('paper')) tags.push('Extra Crispy');
  if (name.includes('tandoori')) tags.push('Tandoori');
  if (name.includes('malai')) tags.push('Creamy Malai');
  if (name.includes('kulhad')) tags.push('Kulhad');

  const filtered = tags.filter((t) => t.toLowerCase() !== String(cravingQuery).toLowerCase());
  return filtered.slice(0, 2);
};
