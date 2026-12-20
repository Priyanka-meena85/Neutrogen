'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Package, Plane, Send, X } from 'lucide-react';
import { useQuote } from '@/context/QuoteContext';
import { apiRequest } from '@/lib/client/api';
import { trackEvent } from '@/lib/client/consent';

const DEFAULT_BOTANICALS = [
  'Moringa Capsules (60 Caps / Bulk OEM)',
  'Organic Moringa Leaf Powder',
  'Organic Ashwagandha Powder',
  'Organic Safed Musli Powder',
  'Organic Lakadong Turmeric Powder',
  'Organic Tulsi (Holy Basil) Powder',
  'Organic Amla (Gooseberry) Powder',
  'Organic Wheatgrass Powder',
];

export default function SampleKitModal() {
  const { sampleModalOpen, setSampleModalOpen } = useQuote();
  const [productNames, setProductNames] = useState(DEFAULT_BOTANICALS);
  const [selected, setSelected] = useState([
    'Organic Moringa Leaf Powder',
    'Organic Ashwagandha Powder',
    'Organic Safed Musli Powder',
  ]);
  const [form, setForm] = useState({
    companyName: '',
    contactName: '',
    email: '',
    phone: '',
    country: 'United States',
    shippingAddress: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [sampleCode, setSampleCode] = useState('');
  const [paidOrder, setPaidOrder] = useState(null);

  useEffect(() => {
    if (!sampleModalOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setSampleModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    apiRequest('/api/products')
      .then((res) => {
        if (res?.products?.length) {
          setProductNames(res.products.map((p) => p.name));
        }
      })
      .catch(() => {});
    return () => window.removeEventListener('keydown', onKey);
  }, [sampleModalOpen, setSampleModalOpen]);

  const toggleProduct = (name) => {
    setSelected((prev) => {
      if (prev.includes(name)) return prev.filter((p) => p !== name);
      if (prev.length >= 5) return prev;
      return [...prev, name];
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selected.length === 0) {
      setError('Please select at least 1 botanical sample (up to 5).');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest('/api/sample-kit', {
        method: 'POST',
        body: {
          ...form,
          selectedProducts: selected,
          courierMethod: 'DHL Express Air (3-5 Days)',
        },
      });
      setSampleCode(res.sampleCode);
      setPaidOrder(null);
      trackEvent('generate_lead', { method: 'sample_kit', value: selected.length });
    } catch (err) {
      setError(err.message || 'Failed to place sample kit request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInstantCheckout = async () => {
    setPaying(true);
    setError('');
    try {
      trackEvent('begin_checkout', { method: 'sample_kit', currency: 'USD', value: 99 });
      const res = await apiRequest('/api/sample-kit/checkout', {
        method: 'POST',
        body: { sampleCode, email: form.email },
      });
      if (res.mode === 'stripe' && res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      setPaidOrder(res.sampleOrder);
    } catch (err) {
      setError(err.message || 'Checkout initialization failed');
    } finally {
      setPaying(false);
    }
  };

  if (!sampleModalOpen) return null;

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 p-4 backdrop-blur-sm"
        onClick={() => setSampleModalOpen(false)}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="sample-kit-heading"
          className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-cream p-6 shadow-elevated sm:p-8"
        >
          <button
            type="button"
            onClick={() => setSampleModalOpen(false)}
            aria-label="Close sample kit modal"
            className="absolute right-4 top-4 rounded-full bg-white p-2 text-forest shadow-sm hover:bg-forest hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>

          {sampleCode ? (
            <div role="status" aria-live="polite" className="rounded-3xl bg-white p-8 text-center shadow-soft">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-leaf-light text-leaf">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h3 id="sample-kit-heading" className="mt-4 font-heading text-2xl font-extrabold text-forest">
                R&amp;D Sample Kit Logged!
              </h3>
              <p className="mt-2 text-sm text-charcoal-muted">
                Dispatch Reference:{' '}
                <span className="rounded-lg bg-harvest px-2.5 py-1 font-heading font-extrabold text-forest-dark">
                  {sampleCode}
                </span>
              </p>
              <p className="mt-3 text-xs text-charcoal-muted">
                <strong>What happens next:</strong> our export team will email your DHL Express invoice
                ($99 USD — 100% credited on your first bulk PO) and batch COAs within 4 business hours.
                Samples ship via DHL/FedEx Air Express within 3–5 business days of payment.
              </p>

              {paidOrder ? (
                <div className="mt-4 rounded-2xl border border-leaf/30 bg-leaf-light/60 p-4 text-xs font-bold text-forest">
                  ✓ Payment Verified ($99 USD) • DHL Tracking:{' '}
                  <span className="font-mono text-harvest-dark">{paidOrder.trackingNumber}</span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={paying}
                  onClick={handleInstantCheckout}
                  className="mt-4 w-full rounded-full bg-harvest py-3 text-xs font-extrabold text-forest-dark shadow-soft hover:bg-harvest-dark hover:text-white disabled:opacity-60"
                >
                  {paying ? 'Processing Checkout...' : 'Pay $99 Now & Generate DHL Tracking'}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setSampleCode('');
                  setPaidOrder(null);
                  setSampleModalOpen(false);
                }}
                className="mt-3 w-full rounded-full bg-forest px-6 py-3 text-xs font-bold text-white"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-forest text-harvest">
                  <Package className="h-5 w-5" />
                </span>
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-leaf-light px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-leaf">
                    <Plane className="h-3 w-3" />
                    DHL Express Worldwide • $99 Flat Fee
                  </span>
                  <h2 id="sample-kit-heading" className="mt-1 font-heading text-2xl font-extrabold text-forest">
                    Order 5-SKU Organic R&amp;D Sample Box
                  </h2>
                  <p className="text-xs text-charcoal-muted">
                    Includes 250g vacuum-sealed foil pouches + full HPLC/ICP-MS COAs. 100% fee
                    credited toward your first container or bulk order.
                  </p>
                </div>
              </div>

              {error && (
                <div role="alert" aria-live="assertive" className="rounded-2xl bg-red-50 p-3 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between text-xs font-bold text-forest">
                  <span>1. Choose up to 5 Botanical Samples ({selected.length}/5 selected)</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {productNames.map((name) => {
                    const active = selected.includes(name);
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => toggleProduct(name)}
                        className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                          active
                            ? 'bg-forest text-white shadow-sm'
                            : 'border border-forest/15 bg-white text-charcoal hover:border-leaf'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="sk-company" className="sr-only">Company Name</label>
                  <input
                    id="sk-company"
                    required
                    placeholder="Company Name *"
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
                  />
                </div>
                <div>
                  <label htmlFor="sk-contact" className="sr-only">R&amp;D / Buyer Name</label>
                  <input
                    id="sk-contact"
                    required
                    placeholder="R&D / Buyer Name *"
                    value={form.contactName}
                    onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                    className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
                  />
                </div>
                <div>
                  <label htmlFor="sk-email" className="sr-only">Business Email</label>
                  <input
                    id="sk-email"
                    required
                    type="email"
                    placeholder="Business Email *"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
                  />
                </div>
                <div>
                  <label htmlFor="sk-phone" className="sr-only">Phone / WhatsApp</label>
                  <input
                    id="sk-phone"
                    required
                    placeholder="Phone / WhatsApp *"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="sk-country" className="sr-only">Destination Country</label>
                  <input
                    id="sk-country"
                    required
                    placeholder="Destination Country (e.g. USA, Germany, UAE) *"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="sk-address" className="sr-only">Full Courier Delivery Street Address &amp; Postal Code</label>
                  <textarea
                    id="sk-address"
                    required
                    rows={2}
                    placeholder="Full Courier Delivery Street Address & Postal Code *"
                    value={form.shippingAddress}
                    onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
                    className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-harvest py-3.5 font-heading text-sm font-extrabold text-forest-dark shadow-soft transition hover:bg-harvest-dark hover:text-white disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Logging Sample Request...' : 'Request 5-SKU Sample Kit ($99 DHL)'}
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
