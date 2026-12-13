'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useQuote } from './QuoteContext';

const CartContext = createContext(null);

const STORAGE_KEY = 'nz_cart_v1';
const FREE_SHIPPING_THRESHOLD = 999;
const FLAT_SHIPPING_INR = 79;

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const { showToast } = useQuote();
  const [items, setItems] = useState(loadCart);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage unavailable (private browsing etc.) — cart just won't persist across reloads
    }
  }, [items]);

  const addToCart = (product, packLabel, grams, unitPriceInr, qty = 1) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === product._id && i.packLabel === packLabel);
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: Math.min(50, next[idx].qty + qty) };
        return next;
      }
      return [
        ...prev,
        {
          productId: product._id,
          slug: product.slug,
          name: product.name,
          image: product.image,
          packLabel,
          grams,
          unitPriceInr,
          qty: Math.min(50, qty),
        },
      ];
    });
    showToast(`Added ${product.name} (${packLabel}) to cart`);
    setCartOpen(true);
  };

  const updateCartQty = (productId, packLabel, qty) => {
    const next = Math.max(1, Math.min(50, Number(qty) || 1));
    setItems((prev) =>
      prev.map((i) => (i.productId === productId && i.packLabel === packLabel ? { ...i, qty: next } : i))
    );
  };

  const removeFromCart = (productId, packLabel) => {
    setItems((prev) => prev.filter((i) => !(i.productId === productId && i.packLabel === packLabel)));
  };

  const clearCart = () => setItems([]);

  const subtotalInr = items.reduce((sum, i) => sum + i.unitPriceInr * i.qty, 0);
  const shippingInr = items.length === 0 ? 0 : subtotalInr >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_INR;
  const totalInr = subtotalInr + shippingInr;

  return (
    <CartContext.Provider
      value={{
        items,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        subtotalInr,
        shippingInr,
        totalInr,
        freeShippingThresholdInr: FREE_SHIPPING_THRESHOLD,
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
