import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { 
  calculateLineTotalPaise, 
  calculateSubtotalPaise, 
  formatRupees, 
  toPaise, 
  toRupees,
  validateCartWithServer 
} from '../services/minutemanCartService';

const MinuteManCartContext = createContext();

const CART_STORAGE_KEY = 'minuteman_cart';
const HOSTEL_STORAGE_KEY = 'minuteman_hostel';
const BLOCK_STORAGE_KEY = 'minuteman_block';

export const MinuteManCartProvider = ({ children }) => {
  // Load initial cart items from localStorage (minuteman_cart with legacy fallback)
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY) || localStorage.getItem('eatlays_minuteman_cart');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [deliveryHostelId, setDeliveryHostelId] = useState(() => {
    return localStorage.getItem(HOSTEL_STORAGE_KEY) || localStorage.getItem('eatlays_mm_hostel') || '';
  });

  const [deliveryBlockId, setDeliveryBlockId] = useState(() => {
    return localStorage.getItem(BLOCK_STORAGE_KEY) || '';
  });

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
  }, [cartItems]);

  useEffect(() => {
    if (deliveryHostelId) {
      localStorage.setItem(HOSTEL_STORAGE_KEY, deliveryHostelId);
    }
  }, [deliveryHostelId]);

  useEffect(() => {
    if (deliveryBlockId) {
      localStorage.setItem(BLOCK_STORAGE_KEY, deliveryBlockId);
    }
  }, [deliveryBlockId]);

  /**
   * Adds product to Minute Man cart.
   * Calculates price strictly in integer paise.
   * Enforces stock ceiling based on latest available stock snapshot.
   * Zero reservation created.
   */
  const addToCart = (product, quantity = 1) => {
    if (!product || !product._id) return;

    // Price is stored in paise (e.g. 2000 paise = ₹20.00)
    const pricePaise = product.sellingPrice >= 100 && Number.isInteger(product.sellingPrice)
      ? product.sellingPrice
      : toPaise(product.sellingPrice);

    const availableStock = product.availableStock !== undefined ? product.availableStock : 99;

    setCartItems((prev) => {
      const existing = prev.find((item) => item.productId === product._id);
      const currentQty = existing ? existing.quantity : 0;
      const targetQty = currentQty + quantity;

      if (availableStock !== undefined && targetQty > availableStock) {
        toast.error(`Only ${availableStock} units available in stock`);
        return prev;
      }

      toast.success(`Added ${product.name} to Minute Bag`, {
        icon: '🛍️',
        style: { background: '#101710', color: '#F5F7F2', border: '1px solid #8FFF00' },
      });

      if (existing) {
        return prev.map((item) =>
          item.productId === product._id
            ? {
                ...item,
                quantity: targetQty,
                lineTotalPaise: calculateLineTotalPaise(pricePaise, targetQty),
                subtotal: toRupees(calculateLineTotalPaise(pricePaise, targetQty)),
              }
            : item
        );
      }

      return [
        ...prev,
        {
          productId: product._id,
          name: product.name,
          brand: product.brand || '',
          pricePaise,
          price: toRupees(pricePaise),
          quantity: targetQty,
          unit: product.unit || 'pack',
          packageSize: product.packageSize || '',
          image: product.image || '',
          availableStock,
          lineTotalPaise: calculateLineTotalPaise(pricePaise, targetQty),
          subtotal: toRupees(calculateLineTotalPaise(pricePaise, targetQty)),
          isAvailable: true,
        },
      ];
    });
  };

  /**
   * Updates product quantity in cart.
   * Caps at available stock.
   */
  const updateQuantity = (productId, newQuantity) => {
    const qty = Math.floor(Number(newQuantity));
    if (qty <= 0) {
      removeFromCart(productId);
      return;
    }

    setCartItems((prev) =>
      prev.map((item) => {
        if (item.productId === productId) {
          if (item.availableStock !== undefined && qty > item.availableStock) {
            toast.error(`Only ${item.availableStock} units available in stock`);
            return item;
          }

          const lineTotalPaise = calculateLineTotalPaise(item.pricePaise, qty);
          return {
            ...item,
            quantity: qty,
            lineTotalPaise,
            subtotal: toRupees(lineTotalPaise),
          };
        }
        return item;
      })
    );
  };

  /**
   * Removes item from cart.
   */
  const removeFromCart = (productId) => {
    setCartItems((prev) => prev.filter((item) => item.productId !== productId));
    toast('Removed item from bag', { icon: '🗑️' });
  };

  /**
   * Clears entire cart.
   */
  const clearCart = () => {
    setCartItems([]);
    localStorage.removeItem(CART_STORAGE_KEY);
  };

  /**
   * Validates cart with server and updates cached item prices and stock statuses.
   */
  const refreshCartValidation = useCallback(async () => {
    if (cartItems.length === 0) return null;

    try {
      const result = await validateCartWithServer({
        items: cartItems,
        destinationHostelId: deliveryHostelId,
        destinationBlockId: deliveryBlockId,
      });

      if (result && Array.isArray(result.items)) {
        // Sync cart state with server validated details
        setCartItems((prev) =>
          prev.map((localItem) => {
            const serverItem = result.items.find((si) => si.productId === localItem.productId);
            if (!serverItem) return localItem;

            return {
              ...localItem,
              pricePaise: serverItem.unitPricePaise,
              price: serverItem.unitPriceRupees,
              availableStock: serverItem.availableQuantity,
              isAvailable: serverItem.isAvailable,
              isValid: serverItem.isValid,
              error: serverItem.error,
              lineTotalPaise: serverItem.lineTotalPaise,
              subtotal: serverItem.lineTotalRupees,
            };
          })
        );
      }
      return result;
    } catch (err) {
      console.warn('Cart re-validation skipped:', err.message);
      return null;
    }
  }, [cartItems, deliveryHostelId, deliveryBlockId]);

  // Authoritative integer paise subtotal
  const cartSubtotalPaise = calculateSubtotalPaise(cartItems);
  const cartSubtotal = formatRupees(cartSubtotalPaise);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <MinuteManCartContext.Provider
      value={{
        cartItems,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        refreshCartValidation,
        cartSubtotalPaise,
        cartSubtotal,
        cartCount,
        deliveryHostelId,
        setDeliveryHostelId,
        deliveryBlockId,
        setDeliveryBlockId,
      }}
    >
      {children}
    </MinuteManCartContext.Provider>
  );
};

export const useMinuteManCart = () => {
  const context = useContext(MinuteManCartContext);
  if (!context) {
    throw new Error('useMinuteManCart must be used within a MinuteManCartProvider');
  }
  return context;
};
