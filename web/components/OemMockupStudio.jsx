'use client';

import { useState } from 'react';
import { CheckCircle2, ImagePlus, Palette, Send, Sparkles } from 'lucide-react';
import { apiRequest } from '@/lib/client/api';
import { trackEvent } from '@/lib/client/consent';

const FINISH_STYLES = [
  { id: 'cream', label: 'Matte Cream & Forest', bg: 'bg-[#FFF8EC]', text: 'text-[#0B3D2E]', border: 'border-[#2A8F65]' },
  { id: 'kraft', label: 'Natural Eco Kraft', bg: 'bg-[#D9C29C]', text: 'text-[#2B1D0E]', border: 'border-[#5A3E1B]' },
  { id: 'dark', label: 'Luxury Emerald Foil', bg: 'bg-[#0B3D2E]', text: 'text-[#FFF8EC]', border: 'border-[#C9A227]' },
];

export default function OemMockupStudio() {
  const [packType, setPackType] = useState('pouch');
  const [finishIdx, setFinishIdx] = useState(0);
  const [brandName, setBrandName] = useState('YOUR BRAND');
  const [productTitle, setProductTitle] = useState('ORGANIC MORINGA POWDER');
  const [logoPreview, setLogoPreview] = useState('');
  const [moqUnits, setMoqUnits] = useState(1000);

  const [contact, setContact] = useState({
    contactName: '',
    email: '',
    phone: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedCode, setSubmittedCode] = useState('');
  const [error, setError] = useState('');

  const finish = FINISH_STYLES[finishIdx];

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setLogoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmitOem = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest('/api/custom-blend', {
        method: 'POST',
        body: {
          companyName: brandName,
          contactName: contact.contactName,
          email: contact.email,
          phone: contact.phone,
          components: [
            { productName: productTitle, percentage: 70 },
            { productName: 'Organic Ashwagandha Powder', percentage: 30 },
          ],
          format: packType === 'bottle' ? 'Vegan Capsules (HPMC)' : 'Fine Powder Blend (100 Mesh)',
          packaging: packType === 'bottle' ? '250g Retail Jar' : '500g OEM Pouch',
          quantityKg: Math.max(50, Math.round(moqUnits * 0.2)),
          notes: `White-Label Mockup Studio: ${brandName} | ${productTitle} | Finish: ${finish.label} | Units: ${moqUnits}`,
        },
      });
      setSubmittedCode(res.blendCode);
      trackEvent('generate_lead', { method: 'oem_mockup_studio' });
    } catch (err) {
      setError(err.message || 'Failed to submit OEM mockup inquiry');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-elevated sm:p-10">
      <div className="grid items-center gap-8 lg:grid-cols-12">
        {/* Live Interactive Packaging Preview */}
        <div className="flex flex-col items-center justify-center rounded-3xl bg-cream/70 p-8 lg:col-span-5">
          <div className="mb-4 flex gap-2">
            <button
              type="button"
              onClick={() => setPackType('pouch')}
              className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                packType === 'pouch' ? 'bg-forest text-white' : 'bg-white text-forest'
              }`}
            >
              200g Stand-Up Pouch
            </button>
            <button
              type="button"
              onClick={() => setPackType('bottle')}
              className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                packType === 'bottle' ? 'bg-forest text-white' : 'bg-white text-forest'
              }`}
            >
              60-Caps Green Bottle
            </button>
          </div>

          {/* Packaging Shell */}
          <div
            className={`relative flex flex-col items-center justify-between border-4 p-6 text-center shadow-elevated transition-all ${
              packType === 'bottle' ? 'h-80 w-48 rounded-[2.2rem]' : 'h-80 w-56 rounded-2xl'
            } ${finish.bg} ${finish.text} ${finish.border}`}
          >
            {/* Cap / Zip Seal */}
            <div
              className={`w-full ${
                packType === 'bottle'
                  ? '-mt-6 h-8 w-28 rounded-t-xl bg-forest'
                  : 'h-3 rounded-full border-b border-dashed border-current opacity-50'
              }`}
            />

            <div className="my-auto flex flex-col items-center">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt="Uploaded custom brand logo"
                  className="mb-2 h-14 w-14 rounded-full object-contain bg-white p-1 shadow-sm"
                />
              ) : (
                <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-full border-2 border-current text-xs font-black">
                  LOGO
                </span>
              )}
              <div className="font-heading text-xs font-extrabold tracking-widest uppercase">
                {brandName || 'YOUR BRAND'}
              </div>
              <div className="mt-2 font-heading text-sm font-black leading-tight">
                {productTitle || 'ORGANIC MORINGA'}
              </div>
              <span className="mt-2 rounded-full bg-harvest px-2.5 py-0.5 text-[9px] font-extrabold text-forest-dark">
                100% ORGANIC • LAB TESTED
              </span>
            </div>

            <div className="text-[10px] font-bold opacity-80">
              {packType === 'bottle' ? '60 VEG CAPSULES' : 'NET WT. 200g'}
            </div>
          </div>
        </div>

        {/* Studio Controls + Submit */}
        <div className="space-y-4 lg:col-span-7">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-light px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-leaf">
              <Sparkles className="h-3.5 w-3.5" />
              White-Label &amp; Private-Label Studio
            </span>
            <h2 className="mt-2 font-heading text-2xl font-extrabold text-forest sm:text-3xl">
              Preview Your Brand on NutraGen Bottles &amp; Pouches
            </h2>
            <p className="mt-1 text-sm text-charcoal-muted">
              Upload your brand logo, test packaging finishes, and request an OEM private-label run
              starting from 500 bottles or 1,000 pouches.
            </p>
          </div>

          {submittedCode ? (
            <div className="rounded-3xl bg-cream p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-leaf" />
              <h3 className="mt-3 font-heading text-lg font-extrabold text-forest">
                OEM Packaging Request Logged ({submittedCode})
              </h3>
              <p className="mt-1 text-xs text-charcoal-muted">
                Our Ahmedabad &amp; Pali OEM team will email dieline templates and pricing shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedCode('')}
                className="mt-4 rounded-full bg-forest px-5 py-2 text-xs font-bold text-white"
              >
                Design Another Mockup
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitOem} className="space-y-4">
              {error && (
                <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-forest">Brand Name</label>
                  <input
                    required
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-forest/15 bg-cream/40 px-3.5 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-forest">Product Label Title</label>
                  <select
                    value={productTitle}
                    onChange={(e) => setProductTitle(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-forest/15 bg-cream/40 px-3.5 py-2 text-xs font-bold text-forest"
                  >
                    <option value="ORGANIC MORINGA POWDER">Organic Moringa Leaf Powder</option>
                    <option value="MORINGA VEG CAPSULES">Moringa 500mg Veg Capsules</option>
                    <option value="ORGANIC ASHWAGANDHA POWDER">Organic Ashwagandha Powder</option>
                    <option value="ORGANIC SAFED MUSLI POWDER">Organic Safed Musli Powder</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-forest/20 bg-cream px-4 py-2 text-xs font-bold text-forest hover:bg-forest hover:text-white">
                  <ImagePlus className="h-3.5 w-3.5" />
                  Upload Your Logo
                  <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                </label>

                <div className="flex items-center gap-1.5">
                  <Palette className="h-3.5 w-3.5 text-harvest" />
                  {FINISH_STYLES.map((f, i) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFinishIdx(i)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                        i === finishIdx ? 'bg-forest text-white' : 'bg-cream text-forest'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold text-forest">
                  <span>Private Label Run Quantity</span>
                  <span className="text-harvest">{moqUnits.toLocaleString()} Units</span>
                </div>
                <input
                  type="range"
                  min={500}
                  max={10000}
                  step={500}
                  value={moqUnits}
                  onChange={(e) => setMoqUnits(Number(e.target.value))}
                  className="nz-slider mt-2 w-full"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  required
                  placeholder="Your Name *"
                  value={contact.contactName}
                  onChange={(e) => setContact({ ...contact, contactName: e.target.value })}
                  className="rounded-xl border border-forest/15 px-3 py-2 text-xs"
                />
                <input
                  required
                  type="email"
                  placeholder="Business Email *"
                  value={contact.email}
                  onChange={(e) => setContact({ ...contact, email: e.target.value })}
                  className="rounded-xl border border-forest/15 px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Phone / WhatsApp *"
                  value={contact.phone}
                  onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                  className="rounded-xl border border-forest/15 px-3 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full bg-harvest px-6 py-3 text-xs font-extrabold text-forest-dark shadow-soft hover:bg-harvest-dark hover:text-white"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Submitting OEM Specs...' : 'Request OEM Pricing & Dielines'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
