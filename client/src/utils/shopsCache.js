import axios from 'axios';

/*
 * One shared request for the kitchen list, kept for the session, so moving
 * between Home and Kitchens never re-fetches or swaps the grid under the user.
 */
let cached = null;
let pending = null;

export const getCachedShops = () => cached;

export const fetchShops = () => {
  if (cached) return Promise.resolve(cached);
  if (!pending) {
    pending = axios
      .get('/api/shops')
      .then(({ data }) => {
        if (Array.isArray(data) && data.length > 0) cached = data;
        return cached;
      })
      .catch(() => null)
      .finally(() => {
        pending = null;
      });
  }
  return pending;
};
