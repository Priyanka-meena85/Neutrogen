'use client';

import { useEffect } from 'react';
import { useNavigate } from '@/components/router-compat';
import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Plus, ShoppingCart, Trash2, X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { formatInr } from '@/lib/client/retailPricing';
import SmartImage from './SmartImage';

export default function CartDrawer() {
  const { items, cartOpen, setCartOpen, updateCartQty, removeFromCart, subtotalInr, shippingInr, totalInr, freeShippingThresholdInr } =
    useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!cartOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cartOpen, setCartOpen]);

  return (
    <AnimatePresence>
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-charcoal/55 backdrop-blur-sm"
          onClick={() => setCartOpen(false)}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-heading"
            className="flex h-full w-full max-w-lg flex-col bg-cream shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-forest/10 bg-forest px-6 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <ShoppingCart className="h-5 w-5 text-harvest" />
                <div>
                  <h2 id="cart-drawer-heading" className="font-heading text-base font-extrabold">
                    Your Cart
                  </h2>
                  <p className="text-[11px] text-cream/75">
                    {items.length} item{items.length === 1 ? '' : 's'} • Charged in INR via UPI/Card
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
                className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {items.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-forest/20 bg-white p-10 text-center">
                  <ShoppingCart className="mx-auto h-10 w-10 text-forest/35" />
                  <h3 className="mt-3 font-heading text-base font-bold text-forest">Your Cart is Empty</h3>
                  <p className="mt-1 text-xs text-charcoal-muted">
                    Add a retail pack of Moringa, Ashwagandha, or any superfood powder to check out directly.
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {items.map((item) => (
                      <div
                        key={`${item.productId}-${item.packLabel}`}
                        className="flex items-center gap-3 rounded-2xl border border-forest/10 bg-white p-3.5 shadow-sm"
                      >
                        <SmartImage
                          src={item.image}
                          alt={item.name}
                          className="h-14 w-14 shrink-0 rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-heading text-sm font-bold text-forest">{item.name}</div>
                          <div className="text-[11px] font-semibold text-leaf">{item.packLabel} pack</div>
                          <div className="text-[11px] text-charcoal-muted">{formatInr(item.unitPriceInr, 0)} each</div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, item.packLabel, item.qty - 1)}
                            className="rounded-lg border border-forest/15 p-1 text-forest hover:bg-cream"
                            aria-label={`Decrease quantity of ${item.name}`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold text-forest">{item.qty}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, item.packLabel, item.qty + 1)}
                            className="rounded-lg border border-forest/15 p-1 text-forest hover:bg-cream"
                            aria-label={`Increase quantity of ${item.name}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId, item.packLabel)}
                          aria-label={`Remove ${item.name} from cart`}
                          className="text-charcoal-muted hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 space-y-1.5 rounded-2xl bg-cream p-4 text-xs">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <strong>{formatInr(subtotalInr, 0)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <strong>{shippingInr === 0 ? 'FREE' : formatInr(shippingInr, 0)}</strong>
                    </div>
                    {shippingInr > 0 && (
                      <p className="text-[11px] text-leaf">
                        Add {formatInr(freeShippingThresholdInr - subtotalInr, 0)} more for free shipping.
                      </p>
                    )}
                    <div className="flex justify-between border-t border-forest/10 pt-1.5 text-sm text-forest">
                      <span>Total</span>
                      <strong>{formatInr(totalInr, 0)}</strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate('/checkout');
                    }}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-harvest py-3.5 font-heading text-sm font-extrabold text-forest-dark shadow-soft transition hover:bg-harvest-dark hover:text-white"
                  >
                    Proceed to Checkout
                  </button>
                </>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
