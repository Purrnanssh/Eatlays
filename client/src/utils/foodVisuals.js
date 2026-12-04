export const FALLBACK_FOOD_IMAGE =
  'https://images.pexels.com/photos/8148149/pexels-photo-8148149.jpeg?auto=compress&cs=tinysrgb&w=1000';

export const FALLBACK_DISH_IMAGE =
  'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=85&w=900';

export const FALLBACK_FRIES_IMAGE =
  'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&q=85&w=900';

export const FALLBACK_DOSA_IMAGE =
  'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&q=85&w=1000';

// Verified South Indian dosa photography variants (visually audited) so multi-dosa grids feel editorial and appetizing
const DOSA_PHOTO_VARIANTS = {
  classic: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&q=85&w=900',
  paper: 'https://images.unsplash.com/photo-1751560455942-f859f1215826?auto=format&fit=crop&q=85&w=900',
  podi: 'https://images.pexels.com/photos/5560763/pexels-photo-5560763.jpeg?auto=compress&cs=tinysrgb&w=900',
  roast: 'https://images.pexels.com/photos/20422123/pexels-photo-20422123.jpeg?auto=compress&cs=tinysrgb&w=900',
  butter: 'https://images.pexels.com/photos/20422138/pexels-photo-20422138.jpeg?auto=compress&cs=tinysrgb&w=900',
  platter: 'https://images.pexels.com/photos/9619560/pexels-photo-9619560.jpeg?auto=compress&cs=tinysrgb&w=900',
  masala: 'https://images.pexels.com/photos/12392915/pexels-photo-12392915.jpeg?auto=compress&cs=tinysrgb&w=900',
};

// Generic salad photo that legacy seed scripts assigned as a catch-all placeholder to non-salad items (Dosa, Coffee, Chaap, Thali, etc.)
const GENERIC_PLACEHOLDER_PHOTO_ID = 'photo-1546069901-ba9599a7e63c';

const hashText = (str = '') => {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
};

const pickDosaPhoto = (name = '') => {
  const n = name.toLowerCase();
  if (n.includes('paper')) return DOSA_PHOTO_VARIANTS.paper;
  if (n.includes('podi')) return DOSA_PHOTO_VARIANTS.podi;
  if (n.includes('butter') && !n.includes('masala')) return DOSA_PHOTO_VARIANTS.butter;
  if (n.includes('butter') && n.includes('masala')) return DOSA_PHOTO_VARIANTS.butter;
  if (n.includes('mysore') || n.includes('kadhai') || n.includes('schezwan') || n.includes('chilli')) {
    return DOSA_PHOTO_VARIANTS.masala;
  }
  if (n.includes('masala') && n.includes('ghee')) return DOSA_PHOTO_VARIANTS.podi;
  if (n.includes('masala')) return DOSA_PHOTO_VARIANTS.masala;
  if (n.includes('plain') || n.includes('jain')) return DOSA_PHOTO_VARIANTS.roast;
  if (n.includes('spl') || n.includes('special') || n.includes('onion')) return DOSA_PHOTO_VARIANTS.classic;
  if (n.includes('uttapam') || n.includes('idli') || n.includes('vada')) return DOSA_PHOTO_VARIANTS.platter;
  const pool = [
    DOSA_PHOTO_VARIANTS.classic,
    DOSA_PHOTO_VARIANTS.masala,
    DOSA_PHOTO_VARIANTS.podi,
    DOSA_PHOTO_VARIANTS.butter,
    DOSA_PHOTO_VARIANTS.paper,
    DOSA_PHOTO_VARIANTS.roast,
  ];
  return pool[hashText(n) % pool.length];
};

export const FALLBACK_VEG_BIRYANI_IMAGE =
  'https://images.pexels.com/photos/37303308/pexels-photo-37303308.jpeg?auto=compress&cs=tinysrgb&w=900';

export const FALLBACK_NOODLES_IMAGE =
  'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&q=85&w=1000';

// Remap legacy/404 Unsplash photo IDs stored in seed/DB records to verified high-res equivalents
const DEAD_IMAGE_REMAP = {
  'photo-1576107232684-1279f3908594': FALLBACK_FRIES_IMAGE,
  'photo-1610192773928-86641e7f34ad': FALLBACK_DOSA_IMAGE,
  'photo-1612929633738-8fe01f7c81d6': FALLBACK_NOODLES_IMAGE,
};

// Curated, cuisine-authentic food photography for campus kitchens (with branch-specific variants
// so outlets with multiple food-court branches never show duplicate card imagery).
const KITCHEN_VISUALS = {
  'nescafe:campus': {
    url: 'https://images.pexels.com/photos/35054704/pexels-photo-35054704/free-photo-of-delicious-grilled-sandwiches-and-cappuccino-on-wooden-table.jpeg?auto=compress&cs=tinysrgb&w=900',
    objectPosition: '50% 72%',
  },
  'nescafe:apt': {
    url: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&q=85&w=900',
    objectPosition: '50% 55%',
  },
  'kitchen-ette:campus': {
    url: 'https://images.pexels.com/photos/8148149/pexels-photo-8148149.jpeg?auto=compress&cs=tinysrgb&w=900',
    objectPosition: '50% 50%',
  },
  'kitchen-ette:apt': {
    url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&q=85&w=900',
    objectPosition: '50% 50%',
  },
  'chai-sutta': {
    url: 'https://images.pexels.com/photos/31141291/pexels-photo-31141291/free-photo-of-classic-indian-chai-on-wooden-table.jpeg?auto=compress&cs=tinysrgb&w=900',
    objectPosition: '50% 72%',
  },
  'soya-chaap': {
    url: 'https://images.pexels.com/photos/3928854/pexels-photo-3928854.png?auto=compress&cs=tinysrgb&w=900',
    objectPosition: '50% 50%',
  },
  'south-city': {
    url: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&q=85&w=900',
    objectPosition: '50% 50%',
  },
  'south-centre': {
    url: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&q=85&w=900',
    objectPosition: '50% 50%',
  },
  'protein-house:campus': {
    url: 'https://images.pexels.com/photos/19150338/pexels-photo-19150338/free-photo-of-bowls-with-salads.jpeg?auto=compress&cs=tinysrgb&w=900',
    objectPosition: '50% 58%',
  },
  'protein-house:apt': {
    url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=85&w=900',
    objectPosition: '50% 50%',
  },
  'nand-juice:campus': {
    url: 'https://images.pexels.com/photos/30900665/pexels-photo-30900665/free-photo-of-refreshing-glass-of-orange-juice-with-slice.jpeg?auto=compress&cs=tinysrgb&w=900',
    objectPosition: '50% 45%',
  },
  'nand-juice:apt': {
    url: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&q=85&w=900',
    objectPosition: '50% 45%',
  },
  'belgian-waffle': {
    url: 'https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&q=85&w=900',
    objectPosition: '50% 50%',
  },
  'oven-express': {
    url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=85&w=900',
    objectPosition: '50% 50%',
  },
  hangouts: {
    url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=85&w=900',
    objectPosition: '50% 50%',
  },
  'kathi-roll': {
    url: 'https://images.pexels.com/photos/29173104/pexels-photo-29173104/free-photo-of-delicious-indian-kathi-rolls-with-chutney.jpeg?auto=compress&cs=tinysrgb&w=900',
    objectPosition: '50% 76%',
  },
  tripti: {
    url: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&q=85&w=900',
    objectPosition: '50% 50%',
  },
  'basant-icecream': {
    url: 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?auto=format&fit=crop&q=85&w=900',
    objectPosition: '50% 50%',
  },
  'lamba-juice': {
    url: 'https://images.unsplash.com/photo-1622597467836-f3285f2131b8?auto=format&fit=crop&q=85&w=900',
    objectPosition: '50% 50%',
  },
  'chaat-current': {
    url: 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&q=85&w=900',
    objectPosition: '50% 50%',
  },
  'kannu-chai': {
    url: 'https://images.pexels.com/photos/10377676/pexels-photo-10377676.jpeg?auto=compress&cs=tinysrgb&w=900',
    objectPosition: '50% 72%',
  },
  yippee: {
    url: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&q=85&w=900',
    objectPosition: '50% 50%',
  },
  'chinese-cafe': {
    url: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&q=85&w=900',
    objectPosition: '50% 50%',
  },
  dimsum: {
    url: 'https://images.pexels.com/photos/33670191/pexels-photo-33670191/free-photo-of-artistic-presentation-of-momos-with-sauce.jpeg?auto=compress&cs=tinysrgb&w=900',
    objectPosition: '50% 52%',
  },
};

export const getDishFallbackImage = (category = '', name = '') => {
  const text = `${category} ${name}`.toLowerCase();
  if (text.includes('dosa') || text.includes('idli') || text.includes('vada') || text.includes('uttapam')) {
    return pickDosaPhoto(name || category);
  }
  if (text.includes('biryani') || String(name).toLowerCase().includes('pulao')) {
    return FALLBACK_VEG_BIRYANI_IMAGE;
  }
  if (text.includes('fries') || text.includes('onion ring') || text.includes('potato')) {
    return FALLBACK_FRIES_IMAGE;
  }
  if (text.includes('momo') || text.includes('dimsum')) {
    return 'https://images.pexels.com/photos/33670191/pexels-photo-33670191/free-photo-of-artistic-presentation-of-momos-with-sauce.jpeg?auto=compress&cs=tinysrgb&w=900';
  }
  if (text.includes('thali') || text.includes('dal') || text.includes('paneer gravy') || text.includes('curry') || text.includes('sabzi')) {
    return 'https://images.pexels.com/photos/8148149/pexels-photo-8148149.jpeg?auto=compress&cs=tinysrgb&w=900';
  }
  if (text.includes('chaap') || text.includes('tikka') || text.includes('tandoori')) {
    return 'https://images.pexels.com/photos/3928854/pexels-photo-3928854.png?auto=compress&cs=tinysrgb&w=900';
  }
  if (text.includes('chaat') || text.includes('golgapp') || text.includes('papdi') || text.includes('bhel')) {
    return 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&q=85&w=900';
  }
  if (text.includes('samosa') || text.includes('kulcha') || text.includes('bhature') || text.includes('parantha') || text.includes('paratha')) {
    return 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&q=85&w=900';
  }
  if (text.includes('sandwich') || text.includes('sub') || text.includes('panini')) {
    return 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&q=85&w=900';
  }
  if (text.includes('pizza') || text.includes('calzone') || text.includes('garlic bread')) {
    return 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=85&w=900';
  }
  if (text.includes('burger')) {
    return 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=85&w=900';
  }
  if (text.includes('hot coffee') || text.includes('cappuccino') || text.includes('americano') || text.includes('hot chocolate') || text.includes('espresso')) {
    return 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&q=85&w=900';
  }
  if (text.includes('coffee') || text.includes('latte') || text.includes('mocha') || text.includes('frappe') || text.includes('krusher') || text.includes('shake')) {
    return 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&q=85&w=900';
  }
  if (text.includes('chai') || /\btea\b/.test(text)) {
    return 'https://images.pexels.com/photos/31141291/pexels-photo-31141291/free-photo-of-classic-indian-chai-on-wooden-table.jpeg?auto=compress&cs=tinysrgb&w=900';
  }
  if (text.includes('maggi') || text.includes('noodle') || text.includes('pasta') || text.includes('chowmein')) {
    return FALLBACK_NOODLES_IMAGE;
  }
  if (text.includes('roll') || text.includes('wrap')) {
    return 'https://images.pexels.com/photos/29173104/pexels-photo-29173104/free-photo-of-delicious-indian-kathi-rolls-with-chutney.jpeg?auto=compress&cs=tinysrgb&w=900';
  }
  if (text.includes('waffle') || text.includes('cake') || text.includes('brownie')) {
    return 'https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&q=85&w=900';
  }
  if (text.includes('juice') || text.includes('mojito') || text.includes('cooler') || text.includes('lemon')) {
    return 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&q=85&w=900';
  }
  if (text.includes('ice cream') || text.includes('kulfi') || text.includes('sundae') || text.includes('falooda')) {
    return 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?auto=format&fit=crop&q=85&w=900';
  }
  if (text.includes('salad') || text.includes('bowl') || text.includes('sprout')) {
    return 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=85&w=900';
  }
  return FALLBACK_DISH_IMAGE;
};

/**
 * Resolves the best appetizing image for a menu dish while preserving custom vendor uploads
 * and replacing generic placeholder / dead seed URLs with authentic dish photography.
 */
export const getDishVisual = (item = {}, width = 720) => {
  const rawImage = typeof item?.image === 'string' ? item.image.trim() : '';
  const isCustomUpload =
    rawImage &&
    !rawImage.includes('images.unsplash.com') &&
    !rawImage.includes('images.pexels.com');
  if (isCustomUpload) {
    return { src: rawImage, fallback: getDishFallbackImage(item.category, item.name) };
  }

  const text = `${item?.category || ''} ${item?.name || ''}`.toLowerCase();
  const isSaladLike = text.includes('salad') || text.includes('sprout') || text.includes('protein bowl');
  const isGenericPlaceholder = rawImage.includes(GENERIC_PLACEHOLDER_PHOTO_ID) && !isSaladLike;
  const isDosaLike = text.includes('dosa') || text.includes('idli') || text.includes('vada') || text.includes('uttapam');
  const isBiryaniLike = text.includes('biryani') || String(item?.name || '').toLowerCase().includes('pulao');

  const fallback = getDishFallbackImage(item?.category, item?.name);

  if (!rawImage || isGenericPlaceholder || isDosaLike || isBiryaniLike) {
    return {
      src: upgradeFoodImageUrl(fallback, width),
      fallback: upgradeFoodImageUrl(fallback, width),
    };
  }

  return {
    src: upgradeFoodImageUrl(rawImage, width),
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
 * Resolves the best editorial image + focal crop position for a campus kitchen.
 * Preserves vendor-uploaded custom images while upgrading legacy seed stock photos
 * and assigning distinct photography across multi-branch outlets.
 */
export const getKitchenVisual = (shop = {}, width = 900) => {
  const rawImage = typeof shop?.image === 'string' ? shop.image : '';
  const isCustomUpload =
    rawImage &&
    !rawImage.includes('images.unsplash.com') &&
    !rawImage.includes('images.pexels.com');
  if (isCustomUpload) {
    return { src: rawImage, objectPosition: '50% 50%' };
  }

  const name = String(shop?.name || '').toLowerCase();
  const slug = String(shop?.slug || shop?._id || shop?.id || '').toLowerCase();
  const court = String(shop?.foodCourtId?.name || shop?.location || '').toLowerCase();
  const isApt = court.includes('apartment') || slug.endsWith('-apt');
  const branch = isApt ? 'apt' : 'campus';

  let visual = null;
  if (name.includes('nescafe') || slug.includes('nescafe')) {
    visual = KITCHEN_VISUALS[`nescafe:${branch}`];
  } else if (name.includes('kitchen ette') || slug.includes('kitchen-ette')) {
    visual = KITCHEN_VISUALS[`kitchen-ette:${branch}`];
  } else if (name.includes('chai sutta') || slug.includes('chai-sutta')) {
    visual = KITCHEN_VISUALS['chai-sutta'];
  } else if (name.includes('soya chaap') || slug.includes('soya-chaap')) {
    visual = KITCHEN_VISUALS['soya-chaap'];
  } else if (name.includes('south city') || slug.includes('south-city')) {
    visual = KITCHEN_VISUALS['south-city'];
  } else if (name.includes('south centre') || slug.includes('south-centre')) {
    visual = KITCHEN_VISUALS['south-centre'];
  } else if (name.includes('protein house') || slug.includes('protein-house')) {
    visual = KITCHEN_VISUALS[`protein-house:${branch}`];
  } else if (name.includes('nand juice') || slug.includes('nand-juice')) {
    visual = KITCHEN_VISUALS[`nand-juice:${branch}`];
  } else if (name.includes('belgian waffle') || slug.includes('belgian-waffle')) {
    visual = KITCHEN_VISUALS['belgian-waffle'];
  } else if (name.includes('oven express') || slug.includes('oven-express')) {
    visual = KITCHEN_VISUALS['oven-express'];
  } else if (name.includes('hangout') || slug.includes('hangout')) {
    visual = KITCHEN_VISUALS.hangouts;
  } else if (name.includes('kathi roll') || slug.includes('kathi-roll')) {
    visual = KITCHEN_VISUALS['kathi-roll'];
  } else if (name.includes('tripti') || slug.includes('tripti')) {
    visual = KITCHEN_VISUALS.tripti;
  } else if (name.includes('basant') || slug.includes('basant')) {
    visual = KITCHEN_VISUALS['basant-icecream'];
  } else if (name.includes('lamba juice') || slug.includes('lamba-juice')) {
    visual = KITCHEN_VISUALS['lamba-juice'];
  } else if (name.includes('chaat current') || slug.includes('chaat-current')) {
    visual = KITCHEN_VISUALS['chaat-current'];
  } else if (name.includes('kannu') || slug.includes('kannu')) {
    visual = KITCHEN_VISUALS['kannu-chai'];
  } else if (name.includes('yippee') || slug.includes('yippee')) {
    visual = KITCHEN_VISUALS.yippee;
  } else if (name.includes('chinese') || slug.includes('chinese')) {
    visual = KITCHEN_VISUALS['chinese-cafe'];
  } else if (name.includes('dimsum') || slug.includes('dimsum')) {
    visual = KITCHEN_VISUALS.dimsum;
  }

  if (visual) {
    return {
      src: upgradeFoodImageUrl(visual.url, width),
      objectPosition: visual.objectPosition || '50% 50%',
    };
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
