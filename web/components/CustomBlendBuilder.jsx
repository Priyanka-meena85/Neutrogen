'use client';

import { useState } from 'react';
import { CheckCircle2, FlaskConical, Plus, Send, Trash2 } from 'lucide-react';
import { apiRequest } from '@/lib/client/api';
import { trackEvent } from '@/lib/client/consent';

const BOTANICAL_OPTIONS = [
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
];

const BLEND_PRESETS = [
  {
    name: 'Daily Immunity & Greens',
    components: [
      { productName: 'Organic Moringa Leaf Powder', percentage: 45 },
      { productName: 'Organic Wheatgrass Powder', percentage: 30 },
      { productName: 'Organic Amla (Gooseberry) Powder', percentage: 25 },
    ],
  },
  {
    name: 'Men’s Vitality & Stamina',
    components: [
      { productName: 'Organic Ashwagandha Powder', percentage: 50 },
      { productName: 'Organic Safed Musli Powder', percentage: 35 },
      { productName: 'Organic Ginger Root Powder', percentage: 15 },
    ],
  },
  {
    name: 'Anti-Inflammatory Golden Blend',
    components: [
      { productName: 'Organic Lakadong Turmeric Powder', percentage: 60 },
      { productName: 'Organic Ginger Root Powder', percentage: 25 },
      { productName: 'Organic Tulsi (Holy Basil) Powder', percentage: 15 },
    ],
  },
];

export default function CustomBlendBuilder() {
  const [components, setComponents] = useState([
    { productName: 'Organic Ashwagandha Powder', percentage: 50 },
    { productName: 'Organic Moringa Leaf Powder', percentage: 30 },
    { productName: 'Organic Safed Musli Powder', percentage: 20 },
  ]);
  const [form, setForm] = useState({
    companyName: '',
    contactName: '',
    email: '',
    phone: '',
    format: 'Fine Powder Blend (100 Mesh)',
    packaging: '500g OEM Pouch',
    quantityKg: 250,
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [blendCode, setBlendCode] = useState('');

  const totalPct = components.reduce((s, c) => s + Number(c.percentage || 0), 0);

  const updateComponent = (idx, field, value) => {
    setComponents((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, [field]: field === 'percentage' ? Number(value) : value } : c))
    );
  };

  const addComponent = () => {
    if (components.length >= 5) return;
    const nextBotanical =
      BOTANICAL_OPTIONS.find((b) => !components.some((c) => c.productName === b)) ||
      BOTANICAL_OPTIONS[0];
    setComponents((prev) => [...prev, { productName: nextBotanical, percentage: 0 }]);
  };

  const removeComponent = (idx) => {
    if (components.length <= 2) return;
    setComponents((prev) => prev.filter((_, i) => i !== idx));
  };

  const autoBalanceTo100 = () => {
    setComponents((prev) => {
      if (prev.length === 0) return prev;
      const sum = prev.reduce((s, c) => s + Number(c.percentage || 0), 0);
      if (sum <= 0) {
        const even = Math.floor(100 / prev.length);
        const rem = 100 - even * prev.length;
        return prev.map((c, i) => ({ ...c, percentage: i === 0 ? even + rem : even }));
      }
      const scaled = prev.map((c) => Math.max(5, Math.round((Number(c.percentage || 0) / sum) * 100)));
      const diff = 100 - scaled.reduce((a, b) => a + b, 0);
      scaled[0] = Math.max(5, scaled[0] + diff);
      return prev.map((c, i) => ({ ...c, percentage: scaled[i] }));
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (Math.round(totalPct) !== 100) {
      setError(`Blend percentages currently total ${totalPct}%. Please adjust to exactly 100%.`);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest('/api/custom-blend', {
        method: 'POST',
        body: {
          ...form,
          quantityKg: Number(form.quantityKg),
          components,
        },
      });
      setBlendCode(res.blendCode);
      trackEvent('generate_lead', { method: 'custom_blend_builder' });
    } catch (err) {
      setError(err.message || 'Failed to submit custom blend');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-elevated sm:p-10">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-light px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-leaf">
            <FlaskConical className="h-3.5 w-3.5" />
            Custom OEM &amp; Private-Label R&amp;D
          </span>
          <h2 className="mt-3 font-heading text-3xl font-extrabold text-forest">
            Custom Botanical Blend Configurator
          </h2>
          <p className="mt-2 text-sm text-charcoal-muted">
            Design your proprietary superfood, adaptogen, or tea formulation. Our lab homogenizes,
            steam-sterilizes, and packs directly under your private-label brand.
          </p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {BLEND_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  setComponents(preset.components);
                  setError('');
                }}
                className="rounded-full border border-forest/15 bg-cream px-3 py-1 text-[11px] font-bold text-forest transition hover:border-leaf hover:bg-leaf-light/60"
              >
                Preset: {preset.name}
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className="text-forest">Botanical Formula Ratios</span>
              <div className="flex items-center gap-2">
                {Math.round(totalPct) !== 100 && (
                  <button
                    type="button"
                    onClick={autoBalanceTo100}
                    className="rounded-full bg-forest px-2.5 py-1 text-[11px] font-bold text-white hover:bg-forest-light"
                  >
                    Auto-Balance 100%
                  </button>
                )}
                <span
                  className={`rounded-full px-3 py-1 ${
                    Math.round(totalPct) === 100
                      ? 'bg-leaf-light text-leaf'
                      : 'bg-harvest-light text-harvest-dark'
                  }`}
                >
                  Total: {totalPct}% {Math.round(totalPct) === 100 ? '✓ Ready' : '(Must equal 100%)'}
                </span>
              </div>
            </div>

            {components.map((comp, idx) => (
              <div
                key={idx}
                className="flex flex-wrap items-center gap-2 rounded-2xl border border-forest/10 bg-cream/50 p-3"
              >
                <select
                  value={comp.productName}
                  onChange={(e) => updateComponent(idx, 'productName', e.target.value)}
                  className="flex-1 rounded-xl border border-forest/15 bg-white px-3 py-2 text-xs font-bold text-forest"
                >
                  {BOTANICAL_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={comp.percentage}
                    onChange={(e) => updateComponent(idx, 'percentage', e.target.value)}
                    className="w-16 rounded-xl border border-forest/15 bg-white px-2.5 py-2 text-center text-xs font-extrabold text-forest"
                  />
                  <span className="text-xs font-bold text-charcoal-muted">%</span>
                </div>
                {components.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeComponent(idx)}
                    className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                    aria-label="Remove botanical"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}

            {components.length < 5 && (
              <button
                type="button"
                onClick={addComponent}
                className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 px-4 py-2 text-xs font-bold text-forest hover:bg-cream"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Botanical Component (Max 5)
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-6">
          {blendCode ? (
            <div className="flex h-full flex-col items-center justify-center rounded-3xl bg-cream/70 p-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-leaf-light text-leaf">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h3 className="mt-4 font-heading text-2xl font-extrabold text-forest">
                Custom OEM Request Received!
              </h3>
              <p className="mt-2 text-sm text-charcoal-muted">
                Formulation Reference:{' '}
                <span className="rounded-lg bg-harvest px-2.5 py-1 font-extrabold text-forest-dark">
                  {blendCode}
                </span>
              </p>
              <p className="mt-3 text-xs text-charcoal-muted">
                Our R&amp;D team will prepare a pilot batch quotation and compatibility COA within 1
                business day.
              </p>
              <button
                type="button"
                onClick={() => setBlendCode('')}
                className="mt-6 rounded-full bg-forest px-6 py-3 text-xs font-bold text-white"
              >
                Build Another Formula
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5 rounded-3xl bg-cream/60 p-6">
              <h3 className="font-heading text-base font-extrabold text-forest">
                OEM Format, Packaging &amp; Contact
              </h3>
              {error && (
                <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={form.format}
                  onChange={(e) => setForm({ ...form, format: e.target.value })}
                  className="rounded-xl border border-forest/15 bg-white px-3 py-2.5 text-xs font-bold text-forest"
                >
                  <option value="Fine Powder Blend (100 Mesh)">Fine Powder Blend (100 Mesh)</option>
                  <option value="Vegan Capsules (HPMC)">Vegan Capsules (HPMC)</option>
                  <option value="Tea-Bag Cut (TBC)">Tea-Bag Cut (TBC)</option>
                  <option value="Gummy / Beverage Premix">Gummy / Beverage Premix</option>
                </select>
                <select
                  value={form.packaging}
                  onChange={(e) => setForm({ ...form, packaging: e.target.value })}
                  className="rounded-xl border border-forest/15 bg-white px-3 py-2.5 text-xs font-bold text-forest"
                >
                  <option value="500g OEM Pouch">500g OEM Pouch</option>
                  <option value="250g Retail Jar">250g Retail Jar</option>
                  <option value="1kg Foil Bag">1kg Foil Bag</option>
                  <option value="25kg Bulk Drum">25kg Bulk Drum</option>
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  type="number"
                  min={50}
                  value={form.quantityKg}
                  onChange={(e) => setForm({ ...form, quantityKg: e.target.value })}
                  placeholder="Batch Volume (kg, min 50)"
                  className="rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs font-bold text-forest"
                />
                <input
                  required
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  placeholder="Brand / Company Name *"
                  className="rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs"
                />
                <input
                  required
                  value={form.contactName}
                  onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                  placeholder="Your Name *"
                  className="rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs"
                />
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Business Email *"
                  className="rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs"
                />
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Phone / WhatsApp *"
                  className="rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs sm:col-span-2"
                />
              </div>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Target flavor profile, sweetener/excipient rules, or label specs..."
                className="w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-xs"
              />
              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-forest py-3.5 font-heading text-xs font-extrabold text-white shadow-soft transition hover:bg-forest-light disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Submitting OEM Formula...' : 'Request Custom OEM Pilot Quote'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
