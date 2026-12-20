'use client';

import { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { apiRequest } from '@/lib/client/api';
import { trackEvent } from '@/lib/client/consent';
import { useQuote } from '@/context/QuoteContext';

export default function EnquiryForm({ products = [] }) {
  const { siteConfig } = useQuote();
  const [form, setForm] = useState({
    name: '',
    companyName: '',
    phone: '',
    email: '',
    productInterest: 'Moringa Capsules (60 Caps / Bulk OEM)',
    quantity: '100 kg',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successId, setSuccessId] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest('/api/enquiry', {
        method: 'POST',
        body: form,
      });
      setSuccessId(res.enquiryCode);
      trackEvent('generate_lead', { method: 'enquiry_form', product_interest: form.productInterest });
      setForm({
        name: '',
        companyName: '',
        phone: '',
        email: '',
        productInterest: products[0]?.name || 'Onion Flakes',
        quantity: '100 kg',
        message: '',
      });
    } catch (err) {
      setError(err.message || 'Unable to submit enquiry');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="grid gap-10 rounded-3xl border border-forest/10 bg-white p-6 shadow-elevated sm:p-10 lg:grid-cols-12">
        {/* Left Info */}
        <div className="flex flex-col justify-between rounded-3xl bg-forest p-7 text-white lg:col-span-5">
          <div>
            <span className="inline-block rounded-full bg-harvest px-3.5 py-1 text-xs font-bold text-forest-dark">
              Direct B2B Trade Desk
            </span>
            <h2 className="mt-4 font-heading text-3xl font-extrabold leading-tight">
              Request Samples or Custom Bulk Contracts
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-cream/80">
              Speak directly with NutraGen Agro Tech’s procurement &amp; export
              specialists for annual rate locks, custom mesh sizing, or private-label orders.
            </p>

            <div className="mt-8 space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-harvest" />
                <span>{siteConfig.contactPhone}</span>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-harvest" />
                <span>{siteConfig.contactEmail}</span>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-harvest" />
                <div>
                  <strong className="block text-xs text-harvest">Manufacturing Unit (Pali):</strong>
                  <span>{siteConfig.manufacturingAddress}</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
                <div>
                  <strong className="block text-xs text-leaf">Corporate Office (Ahmedabad):</strong>
                  <span>{siteConfig.corporateAddress || siteConfig.officeAddress}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-white/15 bg-white/10 p-4 text-xs text-cream/90">
            <strong>Response Guarantee:</strong> All verified B2B enquiries receive a formal rate
            sheet and batch COA within 4 business hours.
          </div>
        </div>

        {/* Right Form */}
        <div className="lg:col-span-7">
          {successId ? (
            <div role="status" aria-live="polite" className="flex h-full flex-col items-center justify-center rounded-3xl bg-cream/60 p-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-leaf-light text-leaf">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h3 className="mt-4 font-heading text-2xl font-extrabold text-forest">
                Enquiry Received!
              </h3>
              <p className="mt-2 text-sm text-charcoal-muted">
                Your Reference Enquiry ID is{' '}
                <span className="rounded-lg bg-harvest px-2.5 py-1 font-heading font-extrabold text-forest-dark">
                  {successId}
                </span>
              </p>
              <p className="mt-3 max-w-md text-xs text-charcoal-muted">
                <strong>What happens next:</strong> our B2B export &amp; domestic sales desk will email a
                formal rate sheet and batch COA to your business email within 4 business hours.
              </p>
              <button
                type="button"
                onClick={() => setSuccessId('')}
                className="mt-6 rounded-full bg-forest px-6 py-3 text-xs font-bold text-white"
              >
                Submit Another Enquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h3 className="font-heading text-xl font-extrabold text-forest">
                Send a Business Enquiry
              </h3>
              {error && (
                <div role="alert" aria-live="assertive" className="rounded-2xl bg-red-50 p-3.5 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="enq-name" className="text-xs font-bold text-forest">Full Name *</label>
                  <input
                    id="enq-name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Rajesh Sharma"
                    className="mt-1.5 w-full rounded-2xl border border-forest/15 bg-cream/50 px-4 py-3 text-sm outline-none focus:border-leaf"
                  />
                </div>
                <div>
                  <label htmlFor="enq-company" className="text-xs font-bold text-forest">Company Name *</label>
                  <input
                    id="enq-company"
                    required
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    placeholder="e.g. SpiceCraft Foods Pvt. Ltd."
                    className="mt-1.5 w-full rounded-2xl border border-forest/15 bg-cream/50 px-4 py-3 text-sm outline-none focus:border-leaf"
                  />
                </div>
                <div>
                  <label htmlFor="enq-phone" className="text-xs font-bold text-forest">Phone / WhatsApp *</label>
                  <input
                    id="enq-phone"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98XXX XXXXX"
                    className="mt-1.5 w-full rounded-2xl border border-forest/15 bg-cream/50 px-4 py-3 text-sm outline-none focus:border-leaf"
                  />
                </div>
                <div>
                  <label htmlFor="enq-email" className="text-xs font-bold text-forest">Business Email *</label>
                  <input
                    id="enq-email"
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="procurement@company.com"
                    className="mt-1.5 w-full rounded-2xl border border-forest/15 bg-cream/50 px-4 py-3 text-sm outline-none focus:border-leaf"
                  />
                </div>
                <div>
                  <label htmlFor="enq-product" className="text-xs font-bold text-forest">Product Interest *</label>
                  <select
                    id="enq-product"
                    value={form.productInterest}
                    onChange={(e) => setForm({ ...form, productInterest: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-forest/15 bg-cream/50 px-4 py-3 text-sm font-semibold text-forest outline-none focus:border-leaf"
                  >
                    {(products.length > 0
                      ? products.map((p) => p.name)
                      : [
                          'Moringa Capsules (60 Caps / Bulk OEM)',
                          'Organic Moringa Leaf Powder',
                          'Organic Ashwagandha Powder',
                          'Organic Safed Musli Powder',
                          'Organic Lakadong Turmeric Powder',
                          'Organic Tulsi (Holy Basil) Powder',
                          'Organic Amla (Gooseberry) Powder',
                          'Organic Wheatgrass Powder',
                          'Organic Beetroot Powder',
                          'Organic Ginger Root Powder',
                          'Organic Spinach Leaf Powder',
                          'Organic Onion Flakes',
                        ]
                    ).map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                    <option value="Multiple SKUs / Sample Kit">Multiple SKUs / Sample Kit</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="enq-quantity" className="text-xs font-bold text-forest">Required Quantity *</label>
                  <input
                    id="enq-quantity"
                    required
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    placeholder="e.g. 500 kg / month"
                    className="mt-1.5 w-full rounded-2xl border border-forest/15 bg-cream/50 px-4 py-3 text-sm outline-none focus:border-leaf"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="enq-message" className="text-xs font-bold text-forest">Requirements / Message</label>
                <textarea
                  id="enq-message"
                  rows={3}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Share mesh size, packaging preference (500g / 25kg), destination port, or sample request..."
                  className="mt-1.5 w-full rounded-2xl border border-forest/15 bg-cream/50 px-4 py-3 text-sm outline-none focus:border-leaf"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-harvest py-4 font-heading text-sm font-extrabold text-forest-dark shadow-soft transition hover:bg-harvest-dark hover:text-white disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Submitting Enquiry...' : 'Send Enquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
