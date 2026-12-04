// Dedicated front-facing studio packshot tiles for Minute Man's 16 grocery & essentials categories.
export const MINUTEMAN_CATEGORY_IMAGES = {
  'dairy-bread-eggs': '/images/minuteman-categories/dairy-bread-eggs.png',
  'fruits-vegetables': '/images/minuteman-categories/fruits-vegetables.png',
  'cold-drinks-juices': '/images/minuteman-categories/cold-drinks-juices.png',
  'snacks-munchies': '/images/minuteman-categories/snacks-munchies.png',
  'breakfast-instant-food': '/images/minuteman-categories/breakfast-instant-food.png',
  'sweet-tooth': '/images/minuteman-categories/sweet-tooth.png',
  'bakery-biscuits': '/images/minuteman-categories/bakery-biscuits.png',
  'tea-coffee-milk-drinks': '/images/minuteman-categories/tea-coffee-milk-drinks.png',
  'atta-rice-dal': '/images/minuteman-categories/atta-rice-dal.png',
  'masala-oil-more': '/images/minuteman-categories/masala-oil-more.png',
  'sauces-spreads': '/images/minuteman-categories/sauces-spreads.png',
  'organic-healthy-living': '/images/minuteman-categories/organic-healthy-living.png',
  'pharma-wellness': '/images/minuteman-categories/pharma-wellness.png',
  'cleaning-essentials': '/images/minuteman-categories/cleaning-essentials.png',
  'home-office': '/images/minuteman-categories/home-office.png',
  'personal-care': '/images/minuteman-categories/personal-care.png',
};

const toSlug = (value = '') =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

export const resolveMinuteManCategoryImage = (category, fallbackUrl = '') => {
  if (category?.image) {
    return { src: category.image, isStudioCutout: category.image.includes('/images/minuteman-categories/') };
  }
  const slug = category?.slug || toSlug(category?.name);
  if (slug && MINUTEMAN_CATEGORY_IMAGES[slug]) {
    return { src: MINUTEMAN_CATEGORY_IMAGES[slug], isStudioCutout: true };
  }
  return { src: fallbackUrl, isStudioCutout: false };
};
