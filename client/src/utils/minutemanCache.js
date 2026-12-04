import axios from 'axios';

/*
 * Session-scoped cache & in-flight deduplication for Minute Man store data
 * (categories, resolved delivery destination, and default catalogue).
 *
 * Mirrors shopsCache.js so navigating to /minuteman renders immediately
 * without a skeleton flash, duplicate StrictMode fetches, or layout shift.
 */

let categoriesCache = null;
let categoriesPending = null;

let destinationCache = null;
let destinationTokenKey = null;
let destinationPending = null;

const productsCacheByLocation = new Map();
const productsPendingByLocation = new Map();

const getTokenKey = () => localStorage.getItem('eatlays_token') || '__guest__';

export const getCachedMinuteManCategories = () => categoriesCache;

export const fetchMinuteManCategories = () => {
  if (categoriesCache) return Promise.resolve(categoriesCache);
  if (!categoriesPending) {
    categoriesPending = axios
      .get('/api/minuteman/categories')
      .then(({ data }) => {
        if (Array.isArray(data)) categoriesCache = data;
        return categoriesCache || [];
      })
      .catch((err) => {
        console.error('Failed to load categories:', err);
        return categoriesCache || [];
      })
      .finally(() => {
        categoriesPending = null;
      });
  }
  return categoriesPending;
};

export const getCachedMinuteManDestination = () => {
  if (destinationTokenKey !== getTokenKey()) return null;
  return destinationCache;
};

export const setCachedMinuteManDestination = (dest) => {
  destinationTokenKey = getTokenKey();
  destinationCache = dest;
};

export const fetchMinuteManDestination = () => {
  const tokenKey = getTokenKey();
  if (destinationCache && destinationTokenKey === tokenKey) {
    return Promise.resolve(destinationCache);
  }
  if (destinationPending && destinationTokenKey === tokenKey) {
    return destinationPending;
  }

  destinationTokenKey = tokenKey;
  destinationPending = (async () => {
    try {
      const token = localStorage.getItem('eatlays_token');
      if (token) {
        const { data } = await axios.get('/api/minuteman/my-destination', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (data?.data?.resolved) {
          destinationCache = data.data;
          return destinationCache;
        }
      }

      const { data: hostelList } = await axios.get('/api/minuteman/hostels');
      if (Array.isArray(hostelList) && hostelList.length > 0) {
        const firstH = hostelList[0];
        destinationCache = {
          resolved: true,
          hostel: firstH,
          block: firstH.blocks?.[0] || null,
          location: firstH.inventoryLocationId || null,
          roomNumber: '',
        };
        return destinationCache;
      }
      return null;
    } catch (err) {
      console.warn('Destination resolution fallback:', err.message);
      return destinationCache;
    } finally {
      destinationPending = null;
    }
  })();

  return destinationPending;
};

export const getCachedMinuteManProducts = (locationId = '') => {
  const key = locationId || '__default__';
  return productsCacheByLocation.get(key) || null;
};

export const fetchMinuteManProducts = (locationId = '') => {
  const key = locationId || '__default__';
  if (productsCacheByLocation.has(key)) {
    return Promise.resolve(productsCacheByLocation.get(key));
  }
  if (!productsPendingByLocation.has(key)) {
    const params = { limit: 250 };
    if (locationId) params.locationId = locationId;
    const req = axios
      .get('/api/minuteman/products', { params })
      .then(({ data }) => {
        const list = data?.products || (Array.isArray(data) ? data : []);
        productsCacheByLocation.set(key, list);
        return list;
      })
      .finally(() => {
        productsPendingByLocation.delete(key);
      });
    productsPendingByLocation.set(key, req);
  }
  return productsPendingByLocation.get(key);
};

/**
 * Warm Minute Man data in the background (e.g. from Home or on nav hover)
 * so clicking into /minuteman paints with zero skeleton flash.
 */
export const prefetchMinuteMan = () => {
  fetchMinuteManCategories();
  fetchMinuteManDestination().then((dest) => {
    const locId = dest?.location?._id || '';
    fetchMinuteManProducts(locId).catch(() => {});
  });
};
