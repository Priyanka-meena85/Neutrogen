'use client';

import { useMemo, useState } from 'react';
import { useNavigate } from '@/components/router-compat';
import { Minus, Plus, ShoppingCart, Zap } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { packGrams, retailPacksOf, retailPriceInr, formatInr } from '@/lib/client/retailPricing';

/** Direct-to-consumer "buy now" box: pack size + quantity + Add to Cart / Buy Now, shown
 *  alongside the existing B2B "Add to Quote" flow. Hidden for needsReview / out-of-stock items,
 *  since those don't yet have a reviewed retail price. */
export default function RetailBuyBox({ product, compact = false }) {
  const { addToCart, setCartOpen } = useCart();
  const navigate = useNavigate();
  const packs = useMemo(() => retailPacksOf(product), [product]);
  const [packLabel, setPackLabel] = useState(packs[0] || '');
  const [qty, setQty] = useState(1);

  if (product.needsReview || product.inStock === false || packs.length === 0) return null;

  const grams = packGrams(packLabel) || 0;
  const unitPriceInr = retailPriceInr(product.pricePerKg, grams);

  const handleAddToCart = () => {
    addToCart(product, packLabel, grams, unitPriceInr, qty);
  };

  const handleBuyNow = () => {
    addToCart(product, packLabel, grams, unitPriceInr, qty);
    setCartOpen(false);
    navigate('/checkout');
  };

  return (
    <div className={compact ? 'mt-3' : 'mt-4 rounded-2xl border border-forest/10 bg-white p-4'}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-charcoal-muted">Buy a retail pack</span>
        <span className="font-heading text-lg font-extrabold text-forest">
          {formatInr(unitPriceInr)}
          <span className="text-xs font-semibold text-charcoal-muted"> / {packLabel}</span>
        </span>
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        <select
          value={packLabel}
          onChange={(e) => setPackLabel(e.target.value)}
          aria-label="Pack size"
          className="flex-1 rounded-xl border border-forest/15 bg-white px-2.5 py-2 text-xs font-bold text-forest"
        >
          {packs.map((p) => (
            <option key={p} value={p}>
              {p} pack
            </option>
          ))}
        </select>
        <div className="flex items-center gap-1 rounded-xl border border-forest/15 px-1.5 py-1">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="rounded-lg p-1 text-forest hover:bg-cream"
            aria-label="Decrease quantity"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-5 text-center text-xs font-bold text-forest">{qty}</span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(50, q + 1))}
            className="rounded-lg p-1 text-forest hover:bg-cream"
            aria-label="Increase quantity"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleAddToCart}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-forest/20 bg-white py-2.5 text-xs font-bold text-forest shadow-sm transition hover:border-harvest"
        >
          <ShoppingCart className="h-3.5 w-3.5" />
          Add to Cart
        </button>
        <button
          type="button"
          onClick={handleBuyNow}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-forest py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-forest-light"
        >
          <Zap className="h-3.5 w-3.5 text-harvest" />
          Buy Now
        </button>
      </div>
      <p className="mt-2 text-[10px] text-charcoal-muted">Charged in INR • UPI, cards &amp; netbanking at checkout</p>
    </div>
  );
}
