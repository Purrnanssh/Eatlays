/**
 * EatLays Minute Man — Catalog display metadata, studio themes, pricing helpers,
 * and real Blinkit subcategory packshot icons.
 */

export const PACKSHOT_FALLBACK =
  'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1776398906000-172.png';

/** Convert paise (>= 100 integer) or rupee numbers into numeric rupees. */
export const toRupeesNumber = (value) => {
  const num = Number(value || 0);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Number.isInteger(num) && num >= 100 ? num / 100 : num;
};

/** Clean currency formatting: ₹38 (whole) or ₹38.50 (fractional). */
export const formatRupeeClean = (value) => {
  const rupees = toRupeesNumber(value);
  return Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2);
};

/** Resolve authoritative selling price, MRP, savings, and discount % for a product. */
export const getProductPricing = (product) => {
  if (!product) {
    return { price: 0, priceFormatted: '0', mrp: 0, mrpFormatted: null, savings: 0, discountPercent: 0, hasDiscount: false };
  }
  const price = toRupeesNumber(product.sellingPrice);
  const mrp = toRupeesNumber(product.mrp);
  const hasDiscount = mrp > price && price > 0;
  const savings = hasDiscount ? Number((mrp - price).toFixed(2)) : 0;
  const discountPercent = hasDiscount
    ? product.discountPercent || Math.round(((mrp - price) / mrp) * 100)
    : 0;

  return {
    price,
    priceFormatted: Number.isInteger(price) ? String(price) : price.toFixed(2),
    mrp,
    mrpFormatted: hasDiscount ? (Number.isInteger(mrp) ? String(mrp) : mrp.toFixed(2)) : null,
    savings,
    savingsFormatted: Number.isInteger(savings) ? String(savings) : savings.toFixed(2),
    discountPercent,
    hasDiscount,
  };
};

/** Remove redundant trailing "(500 g)" when packageSize is already displayed separately. */
export const cleanProductTitle = (name = '', packageSize = '') => {
  const raw = String(name || '').trim();
  if (!raw) return '';
  if (!packageSize) return raw;
  const escaped = String(packageSize).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*');
  return raw
    .replace(new RegExp(`\\s*\\(${escaped}\\)\\s*$`, 'i'), '')
    .replace(new RegExp(`\\s*-\\s*${escaped}\\s*$`, 'i'), '')
    .replace(new RegExp(`\\s+${escaped}\\s*$`, 'i'), '')
    .trim();
};

/** Editorial pastel studio surfaces harmonized with EatLays's warm light design system. */
export const CATEGORY_THEMES = {
  'dairy-bread-eggs': { bg: '#F8F4EC', hover: '#F1EAD9', tint: '#7C5A2B', tagline: 'Fresh milk, breads, eggs & paneer' },
  'fruits-vegetables': { bg: '#EDF6EF', hover: '#E1F0E5', tint: '#1F6E43', tagline: 'Handpicked daily farm produce' },
  'cold-drinks-juices': { bg: '#EEF5FB', hover: '#E1EEF9', tint: '#1F5D8C', tagline: 'Ice-cold sodas, juices & energy' },
  'snacks-munchies': { bg: '#FFF3EC', hover: '#FDE7DA', tint: '#B94A22', tagline: 'Crisps, bhujia & late-night crunch' },
  'breakfast-instant-food': { bg: '#FDF5E6', hover: '#F9EBD0', tint: '#9A6214', tagline: 'Noodles, fries & morning bowls' },
  'sweet-tooth': { bg: '#FDF0F2', hover: '#FAE2E7', tint: '#B4263B', tagline: 'Chocolates & creamy ice cream tubs' },
  'bakery-biscuits': { bg: '#F9F2EA', hover: '#F2E6D7', tint: '#85532A', tagline: 'Cookies, cream biscuits & bakes' },
  'tea-coffee-milk-drinks': { bg: '#F4EFEA', hover: '#EAE2D9', tint: '#6B462B', tagline: 'Assam chai, instant & craft coffee' },
  'atta-rice-dal': { bg: '#F7F4EC', hover: '#EFE9D7', tint: '#786228', tagline: 'Chakki atta, basmati & unpolished dal' },
  'masala-oil-more': { bg: '#FCF2E8', hover: '#F7E5D3', tint: '#A44F19', tagline: 'Cold-pressed oils, ghee & spices' },
  'sauces-spreads': { bg: '#FCEFEF', hover: '#F8E1E1', tint: '#A92A35', tagline: 'Ketchup, Nutella, jams & mayo' },
  'organic-healthy-living': { bg: '#EEF5EE', hover: '#E1EFE1', tint: '#2D6A3E', tagline: 'Roasted makhana & dry fruits' },
  'pharma-wellness': { bg: '#EDF6F5', hover: '#DFF0EE', tint: '#1F6F6B', tagline: 'Sanitizers, inhalers & relief' },
  'cleaning-essentials': { bg: '#EFF4FA', hover: '#E3ECF7', tint: '#2B548E', tagline: 'Detergents, dishwash & hygiene' },
  'home-office': { bg: '#F3F2F8', hover: '#E9E7F4', tint: '#4D4478', tagline: 'Notebooks, pens & desk essentials' },
  'personal-care': { bg: '#F8F0F5', hover: '#F1E3EC', tint: '#7D3B68', tagline: 'Soaps, oral care & hair care' },
};

export const getCategoryTheme = (category) => {
  const slug = category?.slug || '';
  return CATEGORY_THEMES[slug] || { bg: '#F7F5F2', hover: '#EFECE6', tint: '#5C554F', tagline: category?.description || '' };
};

/** Real Blinkit subcategory icon packshots (all HTTPS) used in the split category rail. */
export const SUBCATEGORY_ICONS = {
  // Dairy, Bread & Eggs
  'Milk': 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/app/images/category/cms_images/icon/922_1643384380004.png',
  'Bread & Pav': 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/app/images/category/cms_images/icon/953_1657599742631.png',
  'Eggs': 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/app/images/category/cms_images/icon/1200_1657599895699.png',
  'Curd & Yogurt': 'https://cdn.grofers.com/app/images/collections/groupings/grouping_asset_Curd_&_yogurt_1696937206304',
  'Cheese & Butter': 'https://cdn.grofers.com/app/images/collections/groupings/grouping_asset_Cheese_&_Butter_1699866190842',
  'Paneer & Tofu': 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/app/images/category/cms_images/icon/923_1643384369257.png',

  // Vegetables & Fruits
  'Fresh Vegetables': 'https://cdn.grofers.com/app/images/collections/groupings/grouping_asset_Fresh_Vegetables_1776063637547',

  // Snacks & Munchies
  'Chips & Wafers': 'https://cdn.grofers.com/app/images/collections/groupings/grouping_asset_Chips_&_Namkeen_1783073044584',
  'Bhujia & Mixtures': 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/app/images/category/cms_images/icon/1178_1643445391732.png',
  'Popcorn': 'https://cdn.grofers.com/app/images/collections/groupings/grouping_asset_Popcorn_1768375825741',

  // Cold Drinks & Juices
  'Soft Drinks': 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/app/images/category/cms_images/icon/1102_1649432926740.png',
  'Fruit Juices': 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/app/images/category/cms_images/icon/955_1643385414974.png',
  'Water': 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/app/images/category/cms_images/icon/270_1643385402833.png',
  'Energy Drinks': 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/app/images/category/cms_images/icon/91_1684226377332.png',

  // Bakery & Biscuits
  'Cookies': 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/app/images/category/cms_images/icon/28_1643445056245.png',
  'Cream Biscuits': 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/app/images/category/cms_images/icon/105_1668515747141.png',

  // Breakfast & Instant Food
  'Noodles': 'https://cdn.grofers.com/app/images/collections/groupings/grouping_asset_Noodles_288x480_1746901601315',
  'Frozen Veg Snacks': 'https://cdn.grofers.com/app/images/collections/groupings/grouping_asset_10781_Default_(1)_1771218388046',

  // Atta, Rice & Dal
  'Atta': 'https://cdn.grofers.com/app/images/collections/groupings/grouping_asset_Atta_1706506675815',
  'Rice': 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/app/images/category/cms_images/icon/1161_1643445823265.png',
  'Dal': 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/app/images/category/cms_images/icon/2366_1696425598335.png',

  // Tea, Coffee & Milk Drinks
  'Tea': 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/app/images/category/cms_images/icon/957_1643445598079.png',
  'Coffee': 'https://cdn.grofers.com/app/images/collections/groupings/grouping_asset_v1_1746556724665',
};

/** Preferred shelf display order when browsing all aisles (leads with flagship grocery & daily cravings). */
export const FEATURED_AISLE_ORDER = [
  'Dairy, Bread & Eggs',
  'Fruits & Vegetables',
  'Snacks & Munchies',
  'Cold Drinks & Juices',
  'Breakfast & Instant Food',
  'Bakery & Biscuits',
  'Sweet Tooth',
  'Tea, Coffee & Milk Drinks',
  'Atta, Rice & Dal',
  'Masala, Oil & More',
  'Sauces & Spreads',
  'Organic & Healthy Living',
  'Personal Care',
  'Cleaning Essentials',
  'Pharma & Wellness',
  'Home & Office',
];

export const getSubcategoryIcon = (subcategoryName, fallbackProductImage) =>
  SUBCATEGORY_ICONS[subcategoryName] || fallbackProductImage || PACKSHOT_FALLBACK;

/** Canonical subcategory display order per aisle (matches natural grocery shopping hierarchy). */
export const SUBCATEGORY_ORDER = {
  'Dairy, Bread & Eggs': ['Milk', 'Bread & Pav', 'Eggs', 'Curd & Yogurt', 'Cheese & Butter', 'Paneer & Tofu'],
  'Fruits & Vegetables': ['Fresh Vegetables', 'Fresh Fruits'],
  'Snacks & Munchies': ['Chips & Wafers', 'Bhujia & Mixtures', 'Popcorn'],
  'Cold Drinks & Juices': ['Soft Drinks', 'Fruit Juices', 'Energy Drinks', 'Water'],
  'Breakfast & Instant Food': ['Noodles', 'Frozen Veg Snacks', 'Cereals'],
  'Bakery & Biscuits': ['Cookies', 'Cream Biscuits'],
  'Sweet Tooth': ['Chocolates', 'Ice Cream Tubs'],
  'Tea, Coffee & Milk Drinks': ['Tea', 'Coffee'],
  'Atta, Rice & Dal': ['Atta', 'Rice', 'Dal'],
  'Masala, Oil & More': ['Oil', 'Desi Ghee', 'Powdered Spices', 'Salt & Sugar'],
  'Sauces & Spreads': ['Tomato Ketchup', 'Jam & Spreads', 'Mayonnaise'],
  'Organic & Healthy Living': ['Dry Fruits', 'Dry Fruits Snacks'],
  'Pharma & Wellness': ['Masks & Sanitizers', 'Cough, Cold & Flu', 'Digestive Care'],
  'Cleaning Essentials': ['Detergents', 'Dishwashing', 'Toilet Cleaners'],
  'Home & Office': ['Notebooks & Diaries', 'Pens & Pencils', 'Glue & Tape'],
  'Personal Care': ['Bathing Soaps', 'Oral Care', 'Shampoo', 'Handwash', 'Body Lotions & Oils'],
};
