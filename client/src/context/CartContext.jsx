import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const CartContext = createContext(null);

function makeItemSignature(item) {
  const variantName = item.variant?.name || '';
  const addOnNames = (item.addOns || []).map((a) => a.name).sort().join(',');
  const sauceNames = (item.sauces || []).map((s) => s.name).sort().join(',');
  const note = (item.specialInstructions || '').trim();
  return `${item.dish._id}__${variantName}__${addOnNames}__${sauceNames}__${note}`;
}

export function CartProvider({ children }) {
  const [activeSlug, setActiveSlug] = useState('');
  const [items, setItems] = useState([]);
  const [tableInfo, setTableInfo] = useState(null);

  const initTenantCart = useCallback((slug, resolvedTable) => {
    setActiveSlug(slug);
    try {
      const saved = localStorage.getItem(`dineqr_cart_${slug}`);
      setItems(saved ? JSON.parse(saved) : []);
    } catch {
      setItems([]);
    }
    if (resolvedTable) {
      setTableInfo(resolvedTable);
      localStorage.setItem(`dineqr_table_${slug}`, JSON.stringify(resolvedTable));
    } else {
      try {
        const savedTable = localStorage.getItem(`dineqr_table_${slug}`);
        setTableInfo(savedTable ? JSON.parse(savedTable) : null);
      } catch {
        setTableInfo(null);
      }
    }
  }, []);

  useEffect(() => {
    if (!activeSlug) return;
    localStorage.setItem(`dineqr_cart_${activeSlug}`, JSON.stringify(items));
  }, [activeSlug, items]);

  const addItem = ({ dish, quantity = 1, variant = null, addOns = [], sauces = [], specialInstructions = '' }) => {
    const newItem = {
      signature: makeItemSignature({ dish, variant, addOns, sauces, specialInstructions }),
      dish,
      quantity,
      variant,
      addOns,
      sauces,
      specialInstructions,
    };

    setItems((prev) => {
      const idx = prev.findIndex((i) => i.signature === newItem.signature);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + quantity };
        return copy;
      }
      return [...prev, newItem];
    });
  };

  const updateQuantity = (signature, delta) => {
    setItems((prev) =>
      prev
        .map((item) => (item.signature === signature ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (signature) => {
    setItems((prev) => prev.filter((item) => item.signature !== signature));
  };

  const clearCart = () => {
    setItems([]);
    if (activeSlug) {
      localStorage.removeItem(`dineqr_cart_${activeSlug}`);
    }
  };

  const subtotal = items.reduce((sum, item) => {
    const base = item.variant ? item.variant.price : item.dish.price;
    const extras =
      (item.addOns || []).reduce((s, a) => s + a.price, 0) +
      (item.sauces || []).reduce((s, a) => s + a.price, 0);
    return sum + (base + extras) * item.quantity;
  }, 0);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        activeSlug,
        items,
        tableInfo,
        subtotal,
        itemCount,
        initTenantCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
