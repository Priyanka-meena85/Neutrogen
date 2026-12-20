'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Container,
  Globe2,
  MessageCircle,
  Package,
  Plus,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useQuote } from '@/context/QuoteContext';

const VOLUME_PRESETS = [
  { label: '25 kg Trial', qty: 25 },
  { label: '250 kg', qty: 250 },
  { label: '500 kg', qty: 500 },
  { label: '1,000 kg (1 MT)', qty: 1000 },
  { label: '5,000 kg (5 MT)', qty: 5000 },
];

const PACKAGING_OPTIONS = [
  { label: '200g', mult: 1.18, note: 'NutraGen Retail Pouch' },
  { label: '500g', mult: 1.12, note: 'Trial Foil' },
  { label: '1kg', mult: 1.06, note: 'Supplement Pouch' },
  { label: '5kg', mult: 1.02, note: 'Factory Drum' },
  { label: '25kg Bulk', mult: 1.0, note: 'Export Kraft Liner' },
];

const INCOTERMS = ['FOB Nhava Sheva', 'CIF Air / Sea', 'Ex-Works India'];

export default function QuoteCalculator({ products: allProducts, compactHeader = false }) {
  // Products whose specs/prices are still placeholders are quoted manually by the export desk.
  const products = useMemo(() => (allProducts || []).filter((p) => !p.needsReview), [allProducts]);
  const { addToBasket, formatPrice, currency, siteConfig } = useQuote();
  const [selectedId, setSelectedId] = useState('');
  const [quantityKg, setQuantityKg] = useState(250);
  const [packaging, setPackaging] = useState('25kg Bulk');
  const [destination, setDestination] = useState('Export');
  const [incoterm, setIncoterm] = useState('FOB Nhava Sheva');

  useEffect(() => {
    if (products.length > 0 && !selectedId) {
      setSelectedId(products[0]._id);
    }
  }, [products, selectedId]);

  const product = products.find((p) => p._id === selectedId) || products[0];
  if (!product) return null;

  const packMult = PACKAGING_OPTIONS.find((p) => p.label === packaging)?.mult || 1.0;
  const tierDiscount =
    quantityKg >= 1000 ? 0.88 : quantityKg >= 500 ? 0.92 : quantityKg >= 100 ? 0.96 : 1.0;

  const unitPrice = Math.round(product.pricePerKg * packMult * tierDiscount);
  const listUnitPrice = Math.round(product.pricePerKg * packMult);
  const volumeSavings = Math.max(0, (listUnitPrice - unitPrice) * quantityKg);
  const subtotal = unitPrice * quantityKg;
  const gst = destination === 'Export' ? 0 : Math.round(subtotal * 0.05);
  const shipping =
    destination === 'Export'
      ? Math.max(12500, Math.round(quantityKg * 55))
      : Math.max(1200, Math.round(quantityKg * 14));
  const total = subtotal + gst + shipping;

  const freshKg = Math.round(quantityKg * (product.freshEquivalentFactor || 8));
  const fcl20Pct = Math.min(100, Math.round((quantityKg / 12000) * 100));
  const timeline =
    destination === 'Export'
      ? `10–14 Business Days (${incoterm})`
      : '3–5 Business Days Pan-India';

  const cleanWa = String(siteConfig.whatsappNumber || '919694698030').replace(/\D/g, '');
  const waEstimateUrl = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    `Hello NutraGen Export Desk, I configured an estimate for ${quantityKg} kg of ${product.name} (${packaging}, ${destination} / ${incoterm}) — Approx. Total ${formatPrice(total, 0)}. Please share formal PI.`
  )}`;

  return (
    <section
      id="bulk-quote"
      className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${compactHeader ? 'py-8' : 'py-16'}`}
    >
      <div className="overflow-hidden rounded-3xl border border-forest/15 bg-white shadow-elevated">
        <div className="grid lg:grid-cols-12">
          <div className="p-6 sm:p-10 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-harvest-light px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-harvest-dark">
              <Calculator className="h-3.5 w-3.5" />
              Global Export &amp; Bulk Pricing ({currency})
            </span>
            {compactHeader ? (
              <p className="mt-3 text-sm font-medium text-charcoal-muted">
                Configure botanical SKU, packaging format, and metric-ton volume below for live{' '}
                <strong className="text-forest">FOB/CIF landed pricing</strong> &amp; 20ft FCL load.
              </p>
            ) : (
              <>
                <h2 className="mt-3 font-heading text-3xl font-extrabold text-forest">
                  International Bulk Quote &amp; Container Estimator
                </h2>
                <p className="mt-2 text-sm text-charcoal-muted">
                  Select your organic botanical, order volume, packaging, and Incoterms to preview
                  live multi-currency FOB/CIF estimates, 20ft FCL utilization, and fresh-crop equivalent.
                </p>
              </>
            )}

            <div className="mt-7 space-y-6">
              <div>
                <label
                  htmlFor="calc-product"
                  className="block text-xs font-bold uppercase tracking-wider text-forest"
                >
                  1. Select Organic Botanical / Superfood
                </label>
                <select
                  id="calc-product"
                  value={product._id}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="mt-2 w-full rounded-2xl border border-forest/20 bg-cream/60 px-4 py-3 text-sm font-semibold text-forest outline-none focus:border-leaf"
                >
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.hsCode || 'HS 1211'}) — {formatPrice(p.pricePerKg)}/kg
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="calc-qty"
                    className="text-xs font-bold uppercase tracking-wider text-forest"
                  >
                    2. Order Volume ({(quantityKg / 1000).toFixed(2)} Metric Tons)
                  </label>
                  <span className="rounded-full bg-forest px-3.5 py-1 text-xs font-extrabold text-white">
                    {quantityKg} kg{' '}
                    {tierDiscount < 1 && (
                      <span className="ml-1 text-harvest">
                        ({Math.round((1 - tierDiscount) * 100)}% Volume Tier Off)
                      </span>
                    )}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {VOLUME_PRESETS.map((preset) => (
                    <button
                      key={preset.qty}
                      type="button"
                      onClick={() => setQuantityKg(preset.qty)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        quantityKg === preset.qty
                          ? 'bg-harvest text-forest-dark'
                          : 'border border-forest/15 bg-cream/60 text-forest hover:border-leaf'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <input
                  id="calc-qty"
                  type="range"
                  min={25}
                  max={5000}
                  step={25}
                  value={quantityKg}
                  onChange={(e) => setQuantityKg(Number(e.target.value))}
                  className="nz-slider mt-3 w-full"
                />
                <div className="mt-1 flex justify-between text-[11px] font-medium text-charcoal-muted">
                  <span>25 kg Trial</span>
                  <span>500 kg (8% Off)</span>
                  <span>1,000 kg+ (12% Off)</span>
                  <span>5,000 kg (5 MT)</span>
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-forest">
                  3. Export / OEM Packaging
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                  {PACKAGING_OPTIONS.map((pack) => (
                    <button
                      key={pack.label}
                      type="button"
                      onClick={() => setPackaging(pack.label)}
                      className={`rounded-2xl border p-3 text-left transition ${
                        packaging === pack.label
                          ? 'border-forest bg-forest text-white shadow-soft'
                          : 'border-forest/15 bg-cream/50 text-charcoal hover:border-leaf'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-heading text-xs font-extrabold">
                        <Package className="h-3.5 w-3.5 text-harvest" />
                        {pack.label}
                      </div>
                      <div
                        className={`mt-1 text-[10px] ${
                          packaging === pack.label ? 'text-cream/80' : 'text-charcoal-muted'
                        }`}
                      >
                        {pack.note}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-forest">
                    4. Destination Market
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {['Export', 'India'].map((dest) => (
                      <button
                        key={dest}
                        type="button"
                        onClick={() => setDestination(dest)}
                        className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-bold transition ${
                          destination === dest
                            ? 'border-forest bg-forest text-white shadow-soft'
                            : 'border-forest/15 bg-cream/50 text-charcoal hover:border-leaf'
                        }`}
                      >
                        <Globe2 className="h-3.5 w-3.5" />
                        {dest === 'Export' ? 'Global Export (0%)' : 'India (5% GST)'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-forest">
                    5. Preferred Incoterm
                  </label>
                  <select
                    value={incoterm}
                    onChange={(e) => setIncoterm(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-forest/20 bg-cream/60 px-3.5 py-2.5 text-xs font-bold text-forest outline-none"
                  >
                    {INCOTERMS.map((term) => (
                      <option key={term} value={term}>
                        {term}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between bg-gradient-to-br from-forest to-forest-dark p-6 text-white sm:p-10 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-cream/70">
                    Live Estimate ({currency})
                  </span>
                  <h3 className="font-heading text-xl font-extrabold text-white">
                    {product.name}
                  </h3>
                </div>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-harvest">
                  {formatPrice(unitPrice)}/kg
                </span>
              </div>

              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between text-cream/85">
                  <span>Product Subtotal ({quantityKg} kg)</span>
                  <span className="font-bold text-white">{formatPrice(subtotal, 0)}</span>
                </div>
                {volumeSavings > 0 && (
                  <div className="flex justify-between text-leaf">
                    <span>Volume Tier Savings ({Math.round((1 - tierDiscount) * 100)}% Off)</span>
                    <span className="font-extrabold">-{formatPrice(volumeSavings, 0)}</span>
                  </div>
                )}
                <div className="flex justify-between text-cream/85">
                  <span>{destination === 'Export' ? 'Export Duty / GST (0% LUT)' : 'GST (5%)'}</span>
                  <span className="font-bold text-white">{formatPrice(gst, 0)}</span>
                </div>
                <div className="flex justify-between text-cream/85">
                  <span>Est. Freight &amp; Export Handling</span>
                  <span className="font-bold text-white">{formatPrice(shipping, 0)}</span>
                </div>
                <div className="border-t border-white/15 pt-3">
                  <div className="flex items-baseline justify-between">
                    <span className="font-heading text-base font-bold">Total Estimated</span>
                    <span className="font-heading text-3xl font-extrabold text-harvest">
                      {formatPrice(total, 0)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-white/15 bg-white/10 p-4">
                <div className="flex items-center justify-between text-xs font-bold text-cream">
                  <span className="inline-flex items-center gap-1.5">
                    <Container className="h-4 w-4 text-harvest" />
                    20ft FCL Container Load
                  </span>
                  <span className="text-harvest">{fcl20Pct}% Full</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-harvest transition-all"
                    style={{ width: `${Math.max(4, fcl20Pct)}%` }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-cream/80">
                  Concentrates ~{freshKg.toLocaleString()} kg fresh organic crop into {quantityKg}{' '}
                  kg dry powder for ~85% lower ocean freight emissions.
                </p>
              </div>

              <div className="mt-4 rounded-2xl border border-leaf/40 bg-leaf/15 p-3.5 text-xs text-cream">
                <div className="flex items-center gap-1.5 font-bold text-leaf">
                  <Sparkles className="h-4 w-4" />
                  ACTIVE PROFILE: {product.activeCompounds || '100% Pure Organic'}
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-3 text-xs font-semibold text-cream">
                <Truck className="h-4 w-4 shrink-0 text-harvest" />
                <span>Dispatch: {timeline}</span>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={() => addToBasket(product, quantityKg)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-harvest py-3.5 font-heading text-sm font-extrabold text-forest-dark shadow-elevated transition hover:bg-harvest-dark hover:text-white"
              >
                <Plus className="h-4 w-4" />
                Add to Export Quote Basket ({quantityKg} kg)
              </button>
              <a
                href={waEstimateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
              >
                <MessageCircle className="h-4 w-4 text-[#25D366]" />
                Send Estimate Directly on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
