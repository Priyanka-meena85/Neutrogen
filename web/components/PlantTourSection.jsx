'use client';

import { useState } from 'react';
import { Calendar, CheckCircle2, ExternalLink, Factory, MapPin, Phone, Video } from 'lucide-react';
import { apiRequest } from '@/lib/client/api';
import { trackEvent } from '@/lib/client/consent';
import { useQuote } from '@/context/QuoteContext';

export default function PlantTourSection() {
  const { siteConfig } = useQuote();
  const [form, setForm] = useState({
    companyName: '',
    contactName: '',
    email: '',
    phone: '',
    facility: 'Raipuria Pali Manufacturing Unit (WhatsApp Video)',
    preferredDate: '',
    preferredSlot: '11:00 AM – 12:00 PM IST',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [tourCode, setTourCode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest('/api/plant-tour', {
        method: 'POST',
        body: form,
      });
      setTourCode(res.tourCode);
      trackEvent('generate_lead', { method: 'plant_tour' });
    } catch (err) {
      setError(err.message || 'Failed to schedule plant tour');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Two Locations Cards */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-soft">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-harvest">
              <Factory className="h-4 w-4" />
              Manufacturing &amp; Dehydration Plant
            </div>
            <h3 className="mt-2 font-heading text-lg font-extrabold text-forest">
              Raipuria, Pali — Rajasthan
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-charcoal-muted">
              {siteConfig.manufacturingAddress}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href="https://maps.google.com/?q=Raipuria+Pali+Rajasthan+India"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-leaf-light px-3.5 py-1.5 text-xs font-bold text-forest hover:bg-forest hover:text-white"
              >
                Open in Google Maps
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={`tel:${siteConfig.contactPhone}`}
                className="inline-flex items-center gap-1 rounded-full border border-forest/15 px-3.5 py-1.5 text-xs font-bold text-forest"
              >
                <Phone className="h-3 w-3 text-harvest" />
                {siteConfig.contactPhone}
              </a>
            </div>
          </div>

          <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-soft">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-leaf">
              <MapPin className="h-4 w-4" />
              Corporate &amp; Export Office
            </div>
            <h3 className="mt-2 font-heading text-lg font-extrabold text-forest">
              Isanpur (Near Narol Circle) — Ahmedabad, Gujarat
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-charcoal-muted">
              {siteConfig.corporateAddress || siteConfig.officeAddress}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href="https://maps.google.com/?q=Isanpur+Narol+Circle+Ahmedabad+Gujarat+India"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-cream px-3.5 py-1.5 text-xs font-bold text-forest hover:bg-forest hover:text-white"
              >
                Open in Google Maps
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Live 15-Min Video Plant Tour Form */}
        <div className="rounded-3xl border border-forest/15 bg-gradient-to-br from-forest to-forest-dark p-6 text-white shadow-elevated sm:p-8 lg:col-span-7">
          {tourCode ? (
            <div className="flex h-full flex-col items-center justify-center rounded-2xl bg-white/10 p-8 text-center">
              <CheckCircle2 className="h-12 w-12 text-harvest" />
              <h3 className="mt-3 font-heading text-2xl font-extrabold">
                Video Factory Audit Scheduled!
              </h3>
              <p className="mt-2 text-sm text-cream/85">
                Booking Reference:{' '}
                <span className="rounded-lg bg-harvest px-2.5 py-1 font-extrabold text-forest-dark">
                  {tourCode}
                </span>
              </p>
              <p className="mt-2 text-xs text-cream/75">
                Our QA lead will connect via WhatsApp Video / Zoom on {form.preferredDate} ({form.preferredSlot}).
              </p>
              <button
                type="button"
                onClick={() => setTourCode('')}
                className="mt-5 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-forest"
              >
                Book Another Slot
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-harvest">
                <Video className="h-4 w-4" />
                Live Buyer Verification
              </div>
              <h2 className="font-heading text-2xl font-extrabold sm:text-3xl">
                Book a 15-Min Live Video Plant Tour
              </h2>
              <p className="text-xs text-cream/80">
                Inspect our Raipuria dehydration chambers, stainless-steel cryo-mills, and sterile
                packing lines live over WhatsApp Video or Zoom before placing a container PO.
              </p>

              {error && (
                <div className="rounded-xl bg-red-500/20 p-3 text-xs font-semibold text-white">
                  {error}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  placeholder="Company / Importer Name *"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="rounded-xl bg-white px-3.5 py-2.5 text-xs text-charcoal outline-none"
                />
                <input
                  required
                  placeholder="Your Name *"
                  value={form.contactName}
                  onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                  className="rounded-xl bg-white px-3.5 py-2.5 text-xs text-charcoal outline-none"
                />
                <input
                  required
                  type="email"
                  placeholder="Business Email *"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="rounded-xl bg-white px-3.5 py-2.5 text-xs text-charcoal outline-none"
                />
                <input
                  required
                  placeholder="WhatsApp / Phone *"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="rounded-xl bg-white px-3.5 py-2.5 text-xs text-charcoal outline-none"
                />
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-cream/80">
                    Preferred Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={form.preferredDate}
                    onChange={(e) => setForm({ ...form, preferredDate: e.target.value })}
                    className="w-full rounded-xl bg-white px-3.5 py-2.5 text-xs font-semibold text-charcoal outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-cream/80">
                    Time Window (IST / Global) *
                  </label>
                  <select
                    value={form.preferredSlot}
                    onChange={(e) => setForm({ ...form, preferredSlot: e.target.value })}
                    className="w-full rounded-xl bg-white px-3.5 py-2.5 text-xs font-semibold text-forest outline-none"
                  >
                    <option value="11:00 AM – 12:00 PM IST">11:00 AM – 12:00 PM IST (GCC / Asia)</option>
                    <option value="02:30 PM – 04:00 PM IST">02:30 PM – 04:00 PM IST (EU / UK Morning)</option>
                    <option value="06:30 PM – 08:00 PM IST">06:30 PM – 08:00 PM IST (US East Morning)</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full bg-harvest px-6 py-3 font-heading text-xs font-extrabold text-forest-dark shadow-soft hover:bg-harvest-dark hover:text-white disabled:opacity-60"
              >
                <Calendar className="h-4 w-4" />
                {submitting ? 'Scheduling...' : 'Schedule Live Video Audit'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
