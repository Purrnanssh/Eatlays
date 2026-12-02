import { useState, useEffect } from 'react';
import { CartContext } from './cart';

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('eatlays_cart');
    return saved ? JSON.parse(saved) : { items: [], shopId: null };
  });

  useEffect(() => {
    localStorage.setItem('eatlays_cart', JSON.stringify(cart));
  }, [cart]);

  const addToCart = (item, shopId) => {
    // Reject browse-only showcase items or non-ObjectId records from entering cart
    const isValidOrderableId = /^[a-fA-F0-9]{24}$/.test(String(item?._id || ''));
    if (!item || item.isShowcaseOnly === true || item.isOrderable === false || !isValidOrderableId) {
      return;
    }

    setCart((prev) => {
      // Clear cart if adding from a different shop
      let items = prev.items;
      if (prev.shopId && prev.shopId !== shopId) {
        if (!window.confirm('Adding items from a new shop will clear your current cart. Continue?')) {
          return prev;
        }
        items = [];
      }

      const existingItem = items.find((i) => i.menuItemId === item._id);
      let newItems;
      
      if (existingItem) {
        newItems = items.map((i) =>
          i.menuItemId === item._id
            ? { ...i, quantity: i.quantity + 1, subtotal: (i.quantity + 1) * i.price }
            : i
        );
      } else {
        newItems = [...items, {
          menuItemId: item._id,
          name: item.name,
          price: item.price,
          quantity: 1,
          subtotal: item.price
        }];
      }
      
      return { items: newItems, shopId };
    });
  };

  const removeFromCart = (menuItemId) => {
    setCart((prev) => {
      const newItems = prev.items.filter((i) => i.menuItemId !== menuItemId);
      return { items: newItems, shopId: newItems.length === 0 ? null : prev.shopId };
    });
  };

  const updateQuantity = (menuItemId, delta) => {
    setCart((prev) => {
      const newItems = prev.items.map((i) => {
        if (i.menuItemId === menuItemId) {
          const newQty = Math.max(1, i.quantity + delta);
          return { ...i, quantity: newQty, subtotal: newQty * i.price };
        }
        return i;
      });
      return { items: newItems, shopId: prev.shopId };
    });
  };

  const clearCart = () => {
    setCart({ items: [], shopId: null });
  };

  const cartTotal = cart.items.reduce((sum, item) => sum + item.subtotal, 0);
  const cartCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, cartTotal, cartCount }}>
      {children}
    </CartContext.Provider>
  );
};
