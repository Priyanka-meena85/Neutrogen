// Shared retail (direct-to-consumer) pricing for the Cart/Checkout flow, kept separate from the
// B2B bulk/export pricePerKg and PACKAGING_MULTIPLIER used by the quote calculator in routes/public.js.

/** Grams in a packaging-option label like '200g', '500g', '1kg'; null for bulk-only labels like '25kg Bulk'. */
export function packGrams(label) {
  const m = String(label || '')
    .trim()
    .match(/^(\d+(?:\.\d+)?)\s*(g|kg)$/i);
  if (!m) return null;
  const value = Number(m[1]);
  return m[2].toLowerCase() === 'kg' ? value * 1000 : value;
}

/** Retail packs are sold as single consumer units; bulk (25kg) labels are B2B/quote-only. */
export function isRetailPack(label) {
  const g = packGrams(label);
  return g != null && g <= 5000;
}

// Retail consumer price for a single pack, derived from the bulk wholesale pricePerKg.
// Small packs carry a higher per-kg markup to cover retail packing, handling and courier cost;
// the markup tapers down as pack size approaches bulk volumes.
export function retailPriceInr(pricePerKg, grams) {
  const markup = grams <= 250 ? 2.0 : grams <= 600 ? 1.6 : grams <= 1200 ? 1.4 : 1.15;
  const raw = (Number(pricePerKg) / 1000) * grams * markup;
  return Math.max(49, Math.round(raw / 10) * 10);
}
