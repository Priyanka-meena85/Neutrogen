'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, FileDown, Minus, Plus, Send, Share2, ShoppingBag, Trash2, X } from 'lucide-react';
import { useQuote } from '@/context/QuoteContext';
import { apiRequest, getApiUrl } from '@/lib/client/api';
import { trackEvent } from '@/lib/client/consent';

export default function QuoteDrawer() {
  const {
    basket,
    drawerOpen,
    setDrawerOpen,
    updateItemQty,
    removeFromBasket,
    clearBasket,
    formatPrice,
    currency,
    lang,
    siteConfig,
  } = useQuote();

  const [form, setForm] = useState({
    companyName: '',
    contactName: '',
    email: '',
    phone: '',
    destination: 'Export',
    incoterm: 'FOB Nhava Sheva',
    packaging: '25kg Bulk',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedQuote, setSubmittedQuote] = useState(null);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen, setDrawerOpen]);

  const subtotal = basket.reduce(
    (sum, item) =>
      sum + Math.round(item.product.pricePerKg * (item.gradeMultiplier || 1)) * item.quantityKg,
    0
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (basket.length === 0) return;
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        ...form,
        currency,
        items: basket.map((b) => ({
          productId: b.product._id,
          quantityKg: Number(b.quantityKg),
          grade: b.grade || 'Raw Organic Powder',
        })),
      };
      const res = await apiRequest('/api/quote', {
        method: 'POST',
        body: payload,
      });
      setSubmittedQuote(res.quote);
      trackEvent('generate_lead', { method: 'bulk_quote', value: basket.length });
      clearBasket();
    } catch (err) {
      setError(err.message || 'Failed to submit quote request');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappShareUrl = submittedQuote
    ? `https://wa.me/${String(siteConfig.whatsappNumber || '919694698030').replace(/\D/g, '')}?text=${encodeURIComponent(
        `Hello NutraGen Export Desk, I submitted Quote ${submittedQuote.quoteCode} for ${submittedQuote.companyName} (${submittedQuote.incoterm}, ${submittedQuote.packaging}).`
      )}`
    : '#';

  return (
    <AnimatePresence>
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-charcoal/55 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="quote-drawer-heading"
            className="flex h-full w-full max-w-lg flex-col bg-cream shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-forest/10 bg-forest px-6 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-harvest" />
                <div>
                  <h2 id="quote-drawer-heading" className="font-heading text-base font-extrabold">Export &amp; Bulk Quote Basket</h2>
                  <p className="text-[11px] text-cream/75">
                    {basket.length} SKU{basket.length === 1 ? '' : 's'} • Currency: {currency}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close quote basket"
                className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {submittedQuote ? (
                <div role="status" aria-live="polite" className="rounded-3xl border border-leaf/30 bg-white p-6 text-center shadow-soft">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-leaf-light text-leaf">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="mt-4 font-heading text-xl font-extrabold text-forest">
                    Quote Request Submitted!
                  </h3>
                  <p className="mt-1 text-sm text-charcoal-muted">
                    Reference ID:{' '}
                    <span className="font-bold text-harvest">{submittedQuote.quoteCode}</span>
                  </p>
                  <p className="mt-2 text-xs text-charcoal-muted">
                    <strong>What happens next:</strong> the export desk reviews your spec and replies with
                    confirmed pricing within 4 business hours. Download the proforma now or confirm over WhatsApp.
                  </p>
                  <div className="mt-4 space-y-1.5 rounded-2xl bg-cream p-4 text-left text-xs">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <strong>{formatPrice(submittedQuote.subtotalInr, 0)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>GST + Shipping ({submittedQuote.incoterm}):</span>
                      <strong>
                        {formatPrice(submittedQuote.gstInr + submittedQuote.shippingInr, 0)}
                      </strong>
                    </div>
                    <div className="flex justify-between border-t border-forest/10 pt-1.5 text-sm text-forest">
                      <span>Estimated Total:</span>
                      <strong>{formatPrice(submittedQuote.totalEstimatedInr, 0)}</strong>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    <a
                      href={getApiUrl(
                        `/api/quotes/${submittedQuote.quoteCode}/proforma.pdf?email=${encodeURIComponent(
                          submittedQuote.email
                        )}&lang=${lang}`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-harvest py-3 text-xs font-extrabold text-forest-dark shadow-soft hover:bg-harvest-dark hover:text-white"
                    >
                      <FileDown className="h-4 w-4" />
                      Download Official Proforma PDF
                    </a>
                    <a
                      href={whatsappShareUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-full border border-leaf/30 bg-leaf-light py-2.5 text-xs font-bold text-forest hover:bg-forest hover:text-white"
                    >
                      <Share2 className="h-4 w-4" />
                      Confirm via WhatsApp Export Desk
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedQuote(null);
                        setDrawerOpen(false);
                      }}
                      className="w-full rounded-full bg-forest py-3 text-xs font-bold text-white"
                    >
                      Continue Browsing
                    </button>
                  </div>
                </div>
              ) : basket.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-forest/20 bg-white p-10 text-center">
                  <ShoppingBag className="mx-auto h-10 w-10 text-forest/35" />
                  <h3 className="mt-3 font-heading text-base font-bold text-forest">
                    Your Quote Basket is Empty
                  </h3>
                  <p className="mt-1 text-xs text-charcoal-muted">
                    Add Organic Moringa, Ashwagandha, or superfood powders to generate an instant
                    multi-currency Proforma PDF quote.
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {basket.map(({ product, quantityKg, grade, gradeMultiplier }) => {
                      const unitInr = Math.round(product.pricePerKg * (gradeMultiplier || 1));
                      return (
                        <div
                          key={`${product._id}-${grade}`}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-forest/10 bg-white p-3.5 shadow-sm"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-heading text-sm font-bold text-forest">
                              {product.name}
                            </div>
                            <div className="truncate text-[11px] font-semibold text-leaf">
                              {grade}
                            </div>
                            <div className="text-[11px] text-charcoal-muted">
                              {product.needsReview ? 'Price on request' : `${formatPrice(unitInr)}/kg base`}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateItemQty(product._id, grade, quantityKg - 25)}
                              className="rounded-lg border border-forest/15 p-1 text-forest hover:bg-cream"
                              aria-label="Decrease kg"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <input
                              type="number"
                              min={10}
                              value={quantityKg}
                              onChange={(e) => updateItemQty(product._id, grade, e.target.value)}
                              className="w-16 rounded-lg border border-forest/15 py-1 text-center text-xs font-bold text-forest"
                            />
                            <button
                              type="button"
                              onClick={() => updateItemQty(product._id, grade, quantityKg + 25)}
                              className="rounded-lg border border-forest/15 p-1 text-forest hover:bg-cream"
                              aria-label="Increase kg"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFromBasket(product._id, grade)}
                            aria-label={`Remove ${product.name}`}
                            className="text-charcoal-muted hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex items-center justify-between rounded-2xl bg-forest/10 px-4 py-3 text-sm font-bold text-forest">
                    <span>Indicative Basket Value</span>
                    <span>{formatPrice(subtotal, 0)}</span>
                  </div>

                  <form onSubmit={handleSubmit} className="mt-6 space-y-3">
                    <h3 className="font-heading text-sm font-extrabold text-forest">
                      Buyer &amp; Export Dispatch Details
                    </h3>
                    {error && (
                      <div role="alert" aria-live="assertive" className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
                        {error}
                      </div>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="qd-company" className="sr-only">Company Name</label>
                        <input
                          id="qd-company"
                          required
                          placeholder="Company Name *"
                          value={form.companyName}
                          onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                          className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
                        />
                      </div>
                      <div>
                        <label htmlFor="qd-contact" className="sr-only">Your Name</label>
                        <input
                          id="qd-contact"
                          required
                          placeholder="Your Name *"
                          value={form.contactName}
                          onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                          className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
                        />
                      </div>
                      <div>
                        <label htmlFor="qd-email" className="sr-only">Business Email</label>
                        <input
                          id="qd-email"
                          required
                          type="email"
                          placeholder="Business Email *"
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
                        />
                      </div>
                      <div>
                        <label htmlFor="qd-phone" className="sr-only">Phone / WhatsApp</label>
                        <input
                          id="qd-phone"
                          required
                          placeholder="Phone / WhatsApp *"
                          value={form.phone}
                          onChange={(e) => setForm({ ...form, phone: e.target.value })}
                          className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label htmlFor="qd-destination" className="sr-only">Destination</label>
                        <select
                          id="qd-destination"
                          value={form.destination}
                          onChange={(e) => setForm({ ...form, destination: e.target.value })}
                          className="w-full rounded-xl border border-forest/15 bg-white px-2.5 py-2.5 text-xs font-semibold text-forest"
                        >
                          <option value="Export">Global Export</option>
                          <option value="India">India</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="qd-incoterm" className="sr-only">Incoterm</label>
                        <select
                          id="qd-incoterm"
                          value={form.incoterm}
                          onChange={(e) => setForm({ ...form, incoterm: e.target.value })}
                          className="w-full rounded-xl border border-forest/15 bg-white px-2.5 py-2.5 text-xs font-semibold text-forest"
                        >
                          <option value="FOB Nhava Sheva">FOB Nhava Sheva</option>
                          <option value="CIF Air / Sea">CIF Air / Sea</option>
                          <option value="Ex-Works India">Ex-Works India</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="qd-packaging" className="sr-only">Packaging</label>
                        <select
                          id="qd-packaging"
                          value={form.packaging}
                          onChange={(e) => setForm({ ...form, packaging: e.target.value })}
                          className="w-full rounded-xl border border-forest/15 bg-white px-2.5 py-2.5 text-xs font-semibold text-forest"
                        >
                          <option value="25kg Bulk">25kg Bulk</option>
                          <option value="5kg">5kg Bags</option>
                          <option value="1kg">1kg Pouches</option>
                          <option value="500g">500g Packs</option>
                          <option value="200g">200g Retail</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="qd-notes" className="sr-only">Notes</label>
                      <textarea
                        id="qd-notes"
                        rows={2}
                        placeholder="Target port, USDA/EU TC needs, or private-label notes (optional)"
                        value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                        className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-harvest py-3.5 font-heading text-sm font-extrabold text-forest-dark shadow-soft transition hover:bg-harvest-dark hover:text-white disabled:opacity-60"
                    >
                      <Send className="h-4 w-4" />
                      {submitting ? 'Generating Proforma...' : 'Submit & Get Proforma PDF'}
                    </button>
                  </form>
                </>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
