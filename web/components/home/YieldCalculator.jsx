'use client';

import { useState } from 'react';
import { Droplets, Scale, Utensils } from 'lucide-react';

const YIELD_PRESETS = [
  { name: 'Moringa Powder', ratio: 8, waterPer100g: 420, servingsPer100g: 33, bioActive: '27g Plant Protein / 100g' },
  { name: 'Ashwagandha', ratio: 5, waterPer100g: 350, servingsPer100g: 35, bioActive: '> 2.5% Withanolides (HPLC)' },
  { name: 'Safed Musli', ratio: 5, waterPer100g: 340, servingsPer100g: 33, bioActive: '38%–42% Natural Saponins' },
  { name: 'Turmeric 5%+', ratio: 6, waterPer100g: 360, servingsPer100g: 30, bioActive: '5.5% Natural Curcumin' },
  { name: 'Beetroot Powder', ratio: 8, waterPer100g: 400, servingsPer100g: 20, bioActive: 'High Dietary Nitrates' },
];

export default function YieldCalculator() {
  const [grams, setGrams] = useState(100);
  const [idx, setIdx] = useState(0);
  const preset = YIELD_PRESETS[idx];
  const fresh = Math.round(grams * preset.ratio);
  const water = Math.round((grams / 100) * preset.waterPer100g);
  const servings = Math.max(0, Math.round((grams / 100) * preset.servingsPer100g));

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <span className="inline-block rounded-full bg-harvest-light px-4 py-1 text-xs font-bold uppercase tracking-wider text-harvest-dark">Free botanical tool</span>
          <h2 className="mt-3 font-heading text-3xl font-extrabold text-forest sm:text-4xl">See how much crop goes into every kilo</h2>
          <p className="mt-3 text-base leading-relaxed text-charcoal-muted">
            Concentrated, shade-dried powders carry the nutrition of many times their weight in fresh crop. Slide the dose to see the fresh-crop equivalent, liquid mix and number of servings — handy when you are planning your first formulation.
          </p>
        </div>

        <div className="gold-frame rounded-3xl bg-white p-5 shadow-elevated sm:p-7">
          <div className="flex flex-wrap gap-1.5">
            {YIELD_PRESETS.map((item, i) => (
              <button
                key={item.name}
                type="button"
                onClick={() => setIdx(i)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${i === idx ? 'bg-forest text-white' : 'bg-cream text-charcoal-muted hover:bg-forest/10'}`}
              >
                {item.name}
              </button>
            ))}
          </div>
          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-charcoal-muted">
              <span>Organic powder dose</span>
              <span className="font-bold text-forest">{grams} g</span>
            </div>
            <input type="range" min={0} max={100} step={5} value={grams} onChange={(e) => setGrams(Number(e.target.value))} aria-label="Organic powder weight in grams" className="nz-slider w-full" />
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3">
            {[
              { icon: Scale, label: 'Fresh equiv.', value: `~${fresh} g` },
              { icon: Droplets, label: 'Liquid mix', value: `${water} ml` },
              { icon: Utensils, label: '3 g servings', value: servings },
            ].map((m) => (
              <div key={m.label} className="rounded-2xl bg-cream p-3">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-charcoal-muted">
                  <m.icon className="h-3.5 w-3.5 text-harvest-dark" /> {m.label}
                </div>
                <div className="mt-1 font-heading text-lg font-extrabold text-forest">{m.value}</div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-xs font-semibold text-forest/85">
            {grams} g {preset.name} = ~{fresh} g fresh crop • <span className="text-leaf">{preset.bioActive}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
