import axios from 'axios';

/**
 * Monetary utilities: All internal calculations are performed using integer paise.
 * ₹1.00 = 100 paise.
 */
export const toPaise = (rupees) => {
  if (rupees === null || rupees === undefined) return 0;
  return Math.round(Number(rupees) * 100);
};

export const toRupees = (paise) => {
  if (paise === null || paise === undefined) return 0;
  return Number(paise) / 100;
};

export const formatRupees = (paise) => {
  const num = toRupees(paise);
  return num.toFixed(2);
};

export const calculateLineTotalPaise = (unitPricePaise, quantity) => {
  const price = Math.round(Number(unitPricePaise) || 0);
  const qty = Math.max(0, Math.floor(Number(quantity) || 0));
  return price * qty;
};

export const calculateSubtotalPaise = (items) => {
  if (!items || !Array.isArray(items)) return 0;
  return items.reduce((sum, item) => {
    const itemPaise = item.pricePaise !== undefined 
      ? item.pricePaise 
      : (item.price >= 100 && Number.isInteger(item.price) ? item.price : toPaise(item.price));
    return sum + calculateLineTotalPaise(itemPaise, item.quantity);
  }, 0);
};

/**
 * Calls backend cart validation endpoint to verify prices, stock, and destination.
 * Zero inventory reservations are created during this call.
 */
export const validateCartWithServer = async ({ items, destinationHostelId, destinationBlockId }) => {
  const token = localStorage.getItem('eatlays_token');
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  const payload = {
    items: items.map((i) => ({
      productId: i.productId || i._id,
      quantity: Number(i.quantity) || 1,
    })),
    destinationHostelId,
    destinationBlockId,
  };

  const { data } = await axios.post('/api/minuteman/cart/validate', payload, { headers });
  return data?.data || data;
};
