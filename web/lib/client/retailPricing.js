// Mirrors backend/src/utils/retailPricing.js — kept in sync by hand since the repo has no
// shared code between frontend and backend. Used only for display; the server always
// recomputes the authoritative price when an order is created.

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

export function retailPacksOf(product) {
  return (product?.packagingOptions || []).filter(isRetailPack);
}

// Retail consumer price for a single pack, derived from the bulk wholesale pricePerKg.
// Small packs carry a higher per-kg markup to cover retail packing, handling and courier cost;
// the markup tapers down as pack size approaches bulk volumes.
export function retailPriceInr(pricePerKg, grams) {
  const markup = grams <= 250 ? 2.0 : grams <= 600 ? 1.6 : grams <= 1200 ? 1.4 : 1.15;
  const raw = (Number(pricePerKg) / 1000) * grams * markup;
  return Math.max(49, Math.round(raw / 10) * 10);
}

// Cart/Checkout is always charged in real INR via PayU — deliberately not routed through
// QuoteContext's formatPrice (which converts to the site's display currency for B2B quotes),
// so a buyer never sees a converted amount that differs from what they're actually charged.
export function formatInr(amount) {
  return `₹${Math.round(Number(amount) || 0).toLocaleString('en-IN')}`;
}
