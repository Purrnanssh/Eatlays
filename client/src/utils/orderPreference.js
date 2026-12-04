// Remembers whether the student picked "Dine in" or "Takeaway" while browsing,
// so checkout can preselect it. Session-scoped and best-effort only.
const KEY = 'eatlays_order_type';
const VALID = ['DINE_IN', 'TAKEAWAY'];

export const getOrderPreference = () => {
  try {
    const value = window.sessionStorage.getItem(KEY);
    return VALID.includes(value) ? value : null;
  } catch {
    return null;
  }
};

export const setOrderPreference = (value) => {
  try {
    if (VALID.includes(value)) {
      window.sessionStorage.setItem(KEY, value);
    } else {
      window.sessionStorage.removeItem(KEY);
    }
  } catch {
    // Storage can be unavailable (private mode); the preference is optional.
  }
};
