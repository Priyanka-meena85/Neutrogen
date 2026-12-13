'use client';

import { useState } from 'react';
import { BadgePercent, Package, TrendingUp } from 'lucide-react';
import { useQuote } from '@/context/QuoteContext';

const RETAIL_FORMATS = [
  {
    id: 'moringa-caps',
    label: 'Moringa Capsules (60 Veg Caps Bottle)',
    baseWholesaleInr: 225,
    suggestedMrpInr: 499,
  },
  {
    id: 'moringa-200g',
    label: 'Moringa Leaf Powder (200g Pouch)',
    baseWholesaleInr: 145,
    suggestedMrpInr: 349,
  },
  {
    id: 'ashwa-200g',
    label: 'Ashwagandha Powder (200g Pouch)',
    baseWholesaleInr: 175,
    suggestedMrpInr: 399,
  },
  {
    id: 'musli-200g',
    label: 'Safed Musli Powder (200g Pouch)',
    baseWholesaleInr: 340,
    suggestedMrpInr: 749,
  },
];

export default function DistributorMarginCalc() {
  const { formatPrice, currency } = useQuote();
  const [skuIdx, setSkuIdx] = useState(0);
  const [units, setUnits] = useState(500);

  const sku = RETAIL_FORMATS[skuIdx];
  const volumeDiscount = units >= 2000 ? 0.85 : units >= 1000 ? 0.9 : units >= 500 ? 0.94 : 1.0;
  const wholesaleUnitInr = Math.round(sku.baseWholesaleInr * volumeDiscount);
  const profitPerUnitInr = sku.suggestedMrpInr - wholesaleUnitInr;
  const marginPct = Math.round((profitPerUnitInr / sku.suggestedMrpInr) * 100);
  const totalWholesaleInr = wholesaleUnitInr * units;
  const totalProfitInr = profitPerUnitInr * units;

  return (
    <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-soft sm:p-10">
      <div className="grid items-center gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-harvest-light px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-harvest-dark">
              <BadgePercent className="h-3.5 w-3.5" />
              Distributor &amp; Pharmacy Retail Mode ({currency})
            </span>
            <h2 className="mt-3 font-heading text-2xl font-extrabold text-forest sm:text-3xl">
              200g Pouch &amp; 60-Caps Distributor Margin Calculator
            </h2>
            <p className="mt-2 text-sm text-charcoal-muted">
              Evaluating NutraGen Agro finished retail packs for pharmacies, health stores, Amazon,
              or regional distribution? Estimate your wholesale unit cost and net retail profit.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-forest">
              1. Select NutraGen Retail SKU
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {RETAIL_FORMATS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSkuIdx(idx)}
                  className={`flex items-center gap-2 rounded-2xl border p-3 text-left text-xs font-bold transition ${
                    idx === skuIdx
                      ? 'border-forest bg-forest text-white shadow-soft'
                      : 'border-forest/15 bg-cream/50 text-forest hover:border-leaf'
                  }`}
                >
                  <Package className="h-4 w-4 shrink-0 text-harvest" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-bold text-forest">
              <span>2. Carton Quantity ({units} Units)</span>
              <span className="rounded-full bg-leaf-light px-3 py-0.5 text-leaf">
                {volumeDiscount < 1 ? `${Math.round((1 - volumeDiscount) * 100)}% Volume Tier Off` : 'Base Wholesale'}
              </span>
            </div>
            <input
              type="range"
              min={100}
              max={5000}
              step={100}
              value={units}
              onChange={(e) => setUnits(Number(e.target.value))}
              className="nz-slider mt-3 w-full"
            />
            <div className="mt-1 flex justify-between text-[11px] text-charcoal-muted">
              <span>100 Units</span>
              <span>500 Units (6% Off)</span>
              <span>2,000+ Units (15% Off)</span>
              <span>5,000 Units</span>
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-3xl bg-gradient-to-br from-forest to-forest-dark p-6 text-white lg:col-span-5">
          <div className="flex items-center justify-between border-b border-white/15 pb-3">
            <span className="text-xs font-bold uppercase text-cream/80">Distributor Economics</span>
            <span className="rounded-full bg-harvest px-3 py-1 text-xs font-extrabold text-forest-dark">
              {marginPct}% Gross Margin
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl bg-white/10 p-3.5">
              <div className="text-cream/75">Wholesale / Unit</div>
              <div className="mt-1 font-heading text-xl font-extrabold text-white">
                {formatPrice(wholesaleUnitInr)}
              </div>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <div className="text-cream/75">Suggested Retail MRP</div>
              <div className="mt-1 font-heading text-xl font-extrabold text-harvest">
                {formatPrice(sku.suggestedMrpInr)}
              </div>
            </div>
          </div>

          <div className="space-y-2 rounded-2xl bg-white/10 p-4 text-xs">
            <div className="flex justify-between">
              <span className="text-cream/80">Order Investment ({units} units):</span>
              <strong>{formatPrice(totalWholesaleInr, 0)}</strong>
            </div>
            <div className="flex justify-between text-leaf">
              <span className="inline-flex items-center gap-1 font-bold">
                <TrendingUp className="h-3.5 w-3.5" />
                Projected Net Retail Profit:
              </span>
              <strong className="text-sm text-white">{formatPrice(totalProfitInr, 0)}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
