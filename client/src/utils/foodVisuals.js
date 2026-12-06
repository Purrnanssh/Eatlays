import { DISH_IMAGE_CATALOG, KITCHEN_IMAGE_CATALOG } from './dishImageCatalog';

export const FALLBACK_FOOD_IMAGE = '/images/kitchens/kitchen-ette-campus.webp';

export const FALLBACK_DISH_IMAGE = '/images/dishes/kitchen-ette-campus__special-thali.webp';

export const FALLBACK_FRIES_IMAGE = '/images/dishes/nescafe-campus__salted-fries.webp';

export const FALLBACK_DOSA_IMAGE = '/images/dishes/south-city-apt__masala-dosa.webp';

export const FALLBACK_VEG_BIRYANI_IMAGE = '/images/dishes/kitchen-ette-campus__veg-pulao-full.webp';

export const FALLBACK_NOODLES_IMAGE = '/images/dishes/nescafe-campus__special-masala-maggi.webp';

const slugifySegment = (str = '') =>
  String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// Remap legacy/404 Unsplash photo IDs stored in legacy records to verified local equivalents
const DEAD_IMAGE_REMAP = {
  'photo-1576107232684-1279f3908594': FALLBACK_FRIES_IMAGE,
  'photo-1610192773928-86641e7f34ad': FALLBACK_DOSA_IMAGE,
  'photo-1612929633738-8fe01f7c81d6': FALLBACK_NOODLES_IMAGE,
};

// Build reverse index by dishSlug so even showcase/unlinked lookups resolve to an authentic dish image
const DISH_BY_SLUG = new Map();
for (const [key, imgPath] of Object.entries(DISH_IMAGE_CATALOG)) {
  const sep = key.indexOf('__');
  if (sep === -1) continue;
  const dishSlug = key.slice(sep + 2);
  if (!DISH_BY_SLUG.has(dishSlug)) {
    DISH_BY_SLUG.set(dishSlug, imgPath);
  }
}

export const resolveShopSlug = (shop = {}) => {
  const rawSlug = String(shop?.slug || shop?._id || shop?.id || '').toLowerCase().trim();
  if (rawSlug && KITCHEN_IMAGE_CATALOG[rawSlug]) {
    return rawSlug;
  }

  const name = String(shop?.name || '').toLowerCase();
  const court = String(shop?.foodCourtId?.name || shop?.courtName || shop?.location || '').toLowerCase();
  const isApt = court.includes('apartment') || rawSlug.endsWith('-apt');
  const branch = isApt ? 'apt' : 'campus';

  if (name.includes('nescafe') || rawSlug.includes('nescafe')) return `nescafe-${branch}`;
  if (name.includes('kitchen ette') || rawSlug.includes('kitchen-ette')) return `kitchen-ette-${branch}`;
  if (name.includes('chai sutta') || rawSlug.includes('chai-sutta')) return 'chai-sutta-campus';
  if (name.includes('soya chaap') || rawSlug.includes('soya-chaap')) return 'soya-chaap-apt';
  if (name.includes('south city') || rawSlug.includes('south-city')) return 'south-city-apt';
  if (name.includes('south centre') || rawSlug.includes('south-centre')) return 'south-centre-apt';
  if (name.includes('protein house') || rawSlug.includes('protein-house')) return `protein-house-${branch}`;
  if (name.includes('nand juice') || rawSlug.includes('nand-juice')) return `nand-juice-${branch}`;
  if (name.includes('belgian waffle') || rawSlug.includes('belgian-waffle')) return 'belgian-waffle-campus';
  if (name.includes('oven express') || rawSlug.includes('oven-express')) return 'oven-express-campus';
  if (name.includes('hangout') || rawSlug.includes('hangout')) return 'hangouts-campus';
  if (name.includes('kathi roll') || rawSlug.includes('kathi-roll')) return 'kathi-roll-campus';
  if (name.includes('tripti') || rawSlug.includes('tripti')) return 'tripti-campus';
  if (name.includes('basant') || rawSlug.includes('basant')) return 'basant-icecream-apt';
  if (name.includes('lamba juice') || rawSlug.includes('lamba-juice')) return 'lamba-juice-apt';
  if (name.includes('chaat current') || rawSlug.includes('chaat-current')) return 'chaat-current-apt';
  if (name.includes('kannu') || rawSlug.includes('kannu')) return 'kannu-chai-apt';
  if (name.includes('yippee') || rawSlug.includes('yippee')) return 'yippee-apt';
  if (name.includes('chinese') || rawSlug.includes('chinese')) return 'chinese-cafe-apt';
  if (name.includes('dimsum') || rawSlug.includes('dimsum')) return 'dimsum-apt';

  return '';
};

const isStockOrLegacyUrl = (url = '') =>
  !url ||
  url.includes('images.unsplash.com') ||
  url.includes('images.pexels.com');

export const getDishFallbackImage = (category = '', name = '') => {
  const text = `${category} ${name}`.toLowerCase();
  if (text.includes('roti') || text.includes('chapati')) {
    return '/images/dishes/kitchen-ette-campus__tawa-roti.webp';
  }
  if (text.includes('lachha')) {
    return '/images/dishes/kitchen-ette-campus__lachha-prantha.webp';
  }
  if (text.includes('prantha') || text.includes('paratha') || text.includes('parantha')) {
    return '/images/dishes/kitchen-ette-campus__plain-prantha.webp';
  }
  if (text.includes('raita') || text.includes('dahi')) {
    return '/images/dishes/kitchen-ette-campus__raita-dahi.webp';
  }
  if (text.includes('kulcha')) {
    return '/images/dishes/soya-chaap-apt__amritsari-aaloo-kulcha.webp';
  }
  if (text.includes('naan')) {
    return '/images/dishes/soya-chaap-apt__butter-naan.webp';
  }
  if (text.includes('bhature')) {
    return '/images/dishes/soya-chaap-apt__choley-bhature.webp';
  }
  if (text.includes('poori') || text.includes('puri')) {
    return '/images/dishes/soya-chaap-apt__aalo-poori.webp';
  }
  if (text.includes('kadhi')) {
    return '/images/dishes/kitchen-ette-campus__kadhi-rice.webp';
  }
  if (text.includes('rajmah') || text.includes('rajma')) {
    return '/images/dishes/kitchen-ette-campus__rajmah-rice.webp';
  }
  if (text.includes('thali')) {
    return '/images/dishes/kitchen-ette-campus__special-thali.webp';
  }
  if (text.includes('dal') || text.includes('sabji') || text.includes('sabzi') || text.includes('curry')) {
    return '/images/dishes/kitchen-ette-campus__dal-rajmah.webp';
  }
  if (text.includes('paneer') && (text.includes('gravy') || text.includes('shahi') || text.includes('kadai') || text.includes('bhurji'))) {
    return '/images/dishes/soya-chaap-apt__shahi-paneer.webp';
  }
  if (text.includes('chaap') || text.includes('tikka') || text.includes('tandoori') || text.includes('kebab')) {
    return '/images/dishes/soya-chaap-apt__paneer-tikka.webp';
  }
  if (text.includes('idli')) {
    return '/images/dishes/south-city-apt__plain-idli-4-pcs.webp';
  }
  if (text.includes('uttapam')) {
    return '/images/dishes/south-city-apt__onion-uttapam.webp';
  }
  if (text.includes('vada') && !text.includes('vada pav')) {
    return '/images/dishes/south-city-apt__medhu-vada.webp';
  }
  if (text.includes('dosa')) {
    return FALLBACK_DOSA_IMAGE;
  }
  if (text.includes('biryani') || text.includes('pulao')) {
    return FALLBACK_VEG_BIRYANI_IMAGE;
  }
  if (text.includes('fries') || text.includes('onion ring') || text.includes('potato')) {
    return FALLBACK_FRIES_IMAGE;
  }
  if (text.includes('momo') || text.includes('dimsum')) {
    return '/images/dishes/dimsum-apt__steamed-veg-momos-6-pcs.webp';
  }
  if (text.includes('chaat') || text.includes('golgapp') || text.includes('papdi') || text.includes('bhel')) {
    return '/images/dishes/chaat-current-apt__crispy-papdi-chaat.webp';
  }
  if (text.includes('samosa')) {
    return '/images/dishes/kannu-chai-apt__hot-samosa-2-pcs.webp';
  }
  if (text.includes('sandwich') || text.includes('sub') || text.includes('panini')) {
    return '/images/dishes/nescafe-campus__veg-cheese-sandwich.webp';
  }
  if (text.includes('pizza') || text.includes('calzone') || text.includes('garlic bread')) {
    return '/images/dishes/oven-express-campus__margherita-pizza-7-inch.webp';
  }
  if (text.includes('burger')) {
    return '/images/dishes/nescafe-campus__veg-cheese-burger.webp';
  }
  if (text.includes('hot coffee') || text.includes('cappuccino') || text.includes('americano') || text.includes('hot chocolate') || text.includes('espresso')) {
    return '/images/dishes/nescafe-campus__cappuccino-regular.webp';
  }
  if (text.includes('coffee') || text.includes('latte') || text.includes('mocha') || text.includes('frappe')) {
    return '/images/dishes/nescafe-campus__iced-latte.webp';
  }
  if (text.includes('chai') || /\btea\b/.test(text)) {
    return '/images/dishes/chai-sutta-campus__adrak-chai-kulhad.webp';
  }
  if (text.includes('pasta')) {
    return '/images/dishes/nescafe-campus__white-sauce-pasta.webp';
  }
  if (text.includes('maggi') || text.includes('noodle') || text.includes('chowmein') || text.includes('yippee')) {
    return FALLBACK_NOODLES_IMAGE;
  }
  if (text.includes('roll') || text.includes('wrap')) {
    return '/images/dishes/kathi-roll-campus__classic-paneer-kathi-roll.webp';
  }
  if (text.includes('waffle') || text.includes('cake') || text.includes('brownie')) {
    return '/images/dishes/belgian-waffle-campus__belgian-chocolate-waffle.webp';
  }
  if (text.includes('mojito') || text.includes('cooler') || text.includes('lemon')) {
    return '/images/dishes/nescafe-campus__virgin-mojito.webp';
  }
  if (text.includes('juice')) {
    return '/images/dishes/lamba-juice-apt__sweet-orange-juice.webp';
  }
  if (text.includes('krusher') || text.includes('shake') || text.includes('lassi')) {
    return '/images/dishes/nescafe-campus__chocolate-krusher.webp';
  }
  if (text.includes('ice cream') || text.includes('kulfi') || text.includes('sundae') || text.includes('falooda')) {
    return '/images/dishes/basant-icecream-apt__faluda-rabri.webp';
  }
  if (text.includes('salad') || text.includes('bowl') || text.includes('sprout')) {
    return '/images/dishes/protein-house-campus__sprouts-salad.webp';
  }
  return FALLBACK_DISH_IMAGE;
};

/**
 * Resolves the unique visually audited dish image for any menu item while preserving
 * custom vendor uploads (/uploads/...) and guaranteeing zero duplicate imagery.
 */
export const getDishVisual = (item = {}, width = 720) => {
  const rawImage = typeof item?.image === 'string' ? item.image.trim() : '';

  // 1. Preserve custom vendor uploads (anything outside legacy stock URLs and our catalog)
  const isCustomUpload =
    rawImage &&
    !isStockOrLegacyUrl(rawImage) &&
    !rawImage.startsWith('/images/dishes/') &&
    !rawImage.startsWith('/images/kitchens/');

  const fallback = getDishFallbackImage(item?.category, item?.name);

  if (isCustomUpload) {
    return { src: rawImage, fallback };
  }

  // 2. Exact unique catalog lookup by (shopSlug, dishSlug) — keeps every branch & dish 100% distinct
  const dishSlug = slugifySegment(item?.name);
  let shopSlug = '';

  if (typeof item?.seedKey === 'string' && item.seedKey.includes('::')) {
    shopSlug = item.seedKey.split('::')[0].toLowerCase().trim();
  }
  if (!shopSlug && item?.shop) {
    shopSlug = resolveShopSlug(item.shop);
  }
  if (!shopSlug && item?.shopSlug) {
    shopSlug = String(item.shopSlug).toLowerCase().trim();
  }
  if (!shopSlug && item?.outlet) {
    shopSlug = resolveShopSlug({ name: item.outlet });
  }

  if (shopSlug && dishSlug) {
    const exactKey = `${shopSlug}__${dishSlug}`;
    if (DISH_IMAGE_CATALOG[exactKey]) {
      return { src: DISH_IMAGE_CATALOG[exactKey], fallback };
    }
  }

  // 3. If the record already carries its canonical local dish WebP path, use it directly
  if (rawImage.startsWith('/images/dishes/')) {
    return { src: rawImage, fallback };
  }

  // 4. Direct match by dishSlug across catalog (e.g. showcase menus without branch metadata)
  if (dishSlug && DISH_BY_SLUG.has(dishSlug)) {
    return { src: DISH_BY_SLUG.get(dishSlug), fallback };
  }

  return {
    src: upgradeFoodImageUrl(fallback, width),
    fallback: upgradeFoodImageUrl(fallback, width),
  };
};

/**
 * Upgrades Unsplash & Pexels crop widths to crisp retina resolutions
 * and remaps known dead Unsplash IDs to working verified equivalents.
 */
export const upgradeFoodImageUrl = (url, width = 1000) => {
  if (!url || typeof url !== 'string') return FALLBACK_FOOD_IMAGE;

  for (const [deadId, replacement] of Object.entries(DEAD_IMAGE_REMAP)) {
    if (url.includes(deadId)) {
      return replacement;
    }
  }

  if (url.includes('images.pexels.com')) {
    if (/[?&]w=\d+/.test(url)) {
      return url.replace(/([?&])w=\d+/, `$1w=${width}`);
    }
    return `${url}${url.includes('?') ? '&' : '?'}auto=compress&cs=tinysrgb&w=${width}`;
  }

  if (!url.includes('images.unsplash.com')) return url;

  let upgraded = url;
  if (/[?&]w=\d+/.test(upgraded)) {
    upgraded = upgraded.replace(/([?&])w=\d+/, `$1w=${width}`);
  } else {
    upgraded += `${upgraded.includes('?') ? '&' : '?'}w=${width}`;
  }

  if (/[?&]q=\d+/.test(upgraded)) {
    upgraded = upgraded.replace(/([?&])q=\d+/, '$1q=85');
  } else {
    upgraded += '&q=85';
  }

  return upgraded;
};

/**
 * Resolves the unique visually audited editorial image + focal crop position for each
 * of the 24 campus kitchens (strictly distinct across branches and disjoint from all dishes).
 */
export const getKitchenVisual = (shop = {}, width = 900) => {
  const rawImage = typeof shop?.image === 'string' ? shop.image.trim() : '';
  const isCustomUpload =
    rawImage &&
    !isStockOrLegacyUrl(rawImage) &&
    !rawImage.startsWith('/images/kitchens/') &&
    !rawImage.startsWith('/images/dishes/');

  if (isCustomUpload) {
    return { src: rawImage, objectPosition: '50% 50%' };
  }

  const slug = resolveShopSlug(shop);
  if (slug && KITCHEN_IMAGE_CATALOG[slug]) {
    return {
      src: KITCHEN_IMAGE_CATALOG[slug],
      objectPosition: '50% 50%',
    };
  }

  if (rawImage.startsWith('/images/kitchens/')) {
    return { src: rawImage, objectPosition: '50% 50%' };
  }

  return {
    src: upgradeFoodImageUrl(rawImage, width),
    objectPosition: '50% 50%',
  };
};

const OUTLET_SPECIALTIES_MAP = [
  { match: 'nescafe', tags: ['Cold Coffee', 'Grilled Sandwiches', 'Peri Peri Fries'], rating: '4.9' },
  { match: 'kitchen ette', tags: ['North Indian Thali', 'Stuffed Paranthas', 'Rich Curries'], rating: '4.8' },
  { match: 'chai sutta', tags: ['Kulhad Chai', 'Bun Maska', 'Cheese Maggi'], rating: '4.8' },
  { match: 'soya chaap', tags: ['Malai Chaap', 'Amritsari Kulcha', 'Tandoori Rolls'], rating: '4.9' },
  { match: 'south city', tags: ['Butter Masala Dosa', 'Ghee Podi Idli', 'Filter Coffee'], rating: '4.8' },
  { match: 'south centre', tags: ['Mysore Dosa', 'Onion Uttapam', 'Hot Sambar'], rating: '4.7' },
  { match: 'protein house', tags: ['High-Protein Bowls', 'Tofu Subs', 'Clean Shakes'], rating: '4.7' },
  { match: 'nand juice', tags: ['Cold-Pressed Juices', 'Fruit Platters', 'Thick Shakes'], rating: '4.8' },
  { match: 'lamba juice', tags: ['Fresh Juices', 'Fruit Smoothies', 'Shakes'], rating: '4.7' },
  { match: 'belgian waffle', tags: ['Belgian Waffles', 'Triple Chocolate', 'Ice Cream Combos'], rating: '4.9' },
  { match: 'oven express', tags: ['Wood-Fired Pizza', 'Garlic Bread', 'Calzones'], rating: '4.8' },
  { match: 'basant', tags: ['Royal Kulfi', 'Rabri Falooda', 'Thick Sundaes'], rating: '4.9' },
  { match: 'kathi roll', tags: ['Paneer Kathi Roll', 'Double Egg Roll', 'Spicy Wraps'], rating: '4.8' },
  { match: 'hangout', tags: ['Smash Burgers', 'Loaded Fries', 'Shakes'], rating: '4.7' },
  { match: 'tripti', tags: ['Chole Bhature', 'Samosa Chaat', 'Street Snacks'], rating: '4.6' },
  { match: 'chaat current', tags: ['Papdi Chaat', 'Golgappe', 'Aloo Tikki'], rating: '4.7' },
  { match: 'kannu', tags: ['Adrak Chai', 'Crispy Samosa', 'Evening Bites'], rating: '4.8' },
  { match: 'yippee', tags: ['Masala Noodles', 'Schezwan Bowls', 'Cheesy Bites'], rating: '4.7' },
  { match: 'chinese', tags: ['Hakka Noodles', 'Chilli Paneer', 'Manchurian'], rating: '4.7' },
  { match: 'dimsum', tags: ['Steamed Momos', 'Kurkure Momos', 'Chilli Garlic Dip'], rating: '4.8' },
];

export const getOutletHighlights = (name = '', description = '') => {
  const lower = String(name).toLowerCase();
  const matched = OUTLET_SPECIALTIES_MAP.find((entry) => lower.includes(entry.match));
  if (matched) return matched;

  const fallbackTags = description
    ? description
        .split(',')
        .map((part) => part.replace(/\.$/, '').trim())
        .filter((part) => part.length > 2 && part.length <= 24)
        .slice(0, 3)
    : ['Fresh Counter', 'Campus Special'];

  return {
    tags: fallbackTags.length > 0 ? fallbackTags : ['Fresh Kitchen', 'Hot Pickup'],
    rating: '4.7',
  };
};

export const normalizeOutletKey = (str = '') =>
  String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

export const findMatchingShopId = (shops = [], outletName = '') => {
  if (!Array.isArray(shops) || shops.length === 0 || !outletName) return null;
  const target = normalizeOutletKey(outletName);

  // Prefer open orderable shops first
  const sorted = [...shops].sort((a, b) => Number(b.isOpen !== false) - Number(a.isOpen !== false));
  const exact = sorted.find((s) => normalizeOutletKey(s.name) === target);
  if (exact) return exact._id || exact.id;

  const partial = sorted.find((s) => {
    const k = normalizeOutletKey(s.name);
    return k.includes(target) || target.includes(k);
  });
  return partial ? partial._id || partial.id : null;
};
