'use client';

import { useState } from 'react';
import { Check, Copy, FileText } from 'lucide-react';

export default function SupplementFactsWidget({ product }) {
  const [servingMode, setServingMode] = useState(
    product.form === 'Capsules' ? 'capsule' : 'scoop'
  );
  const [copied, setCopied] = useState(false);

  const servingLabel =
    servingMode === 'capsule'
      ? '2 Veg Capsules (1,000 mg)'
      : servingMode === 'scoop'
      ? '1 Level Teaspoon (3 g)'
      : '100 g Reference';

  const factor = servingMode === 'capsule' ? 0.01 : servingMode === 'scoop' ? 0.03 : 1;
  const calories = Math.max(3, Math.round(310 * factor));
  const protein = (26 * factor).toFixed(1);
  const fiber = (19 * factor).toFixed(1);
  const carbs = (42 * factor).toFixed(1);

  const handleCopy = async () => {
    const summary = `SUPPLEMENT FACTS — ${product.name} (${product.botanicalName || 'Botanical'})
Serving Size: ${servingLabel}
Calories: ${calories} kcal | Protein: ${protein}g | Dietary Fiber: ${fiber}g | Total Carbs: ${carbs}g
Active Botanical Profile: ${product.activeCompounds || '100% Pure Organic Whole Plant'}
Other Ingredients: ${product.form === 'Capsules' ? 'Vegetarian HPMC Capsule Shell only. Zero binders.' : 'None (100% Pure Single-Ingredient Botanical).'}`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-leaf">
            <FileText className="h-3.5 w-3.5" />
            FDA / EU Label Designer Preview
          </span>
          <h2 className="mt-1 font-heading text-xl font-extrabold text-forest">
            Supplement Facts &amp; Nutrition Panel
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'capsule', label: '1,000mg (2 Caps)' },
            { id: 'scoop', label: '3g Scoop' },
            { id: '100g', label: 'Per 100g' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setServingMode(opt.id)}
              className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                servingMode === opt.id
                  ? 'bg-forest text-white'
                  : 'bg-cream text-forest hover:bg-forest/10'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Authentic FDA-Style Box */}
      <div className="mt-5 max-w-md rounded-2xl border-2 border-charcoal bg-white p-4 font-sans text-xs text-charcoal">
        <div className="border-b-8 border-charcoal pb-1 font-heading text-2xl font-black tracking-tight">
          Supplement Facts
        </div>
        <div className="border-b-4 border-charcoal py-1.5 font-semibold">
          Serving Size: <span className="font-extrabold">{servingLabel}</span>
        </div>
        <div className="flex justify-between border-b border-charcoal py-1 font-bold">
          <span>Amount Per Serving</span>
          <span>% Daily Value*</span>
        </div>
        <div className="flex justify-between border-b border-charcoal/30 py-1">
          <span>
            <strong>Calories</strong> {calories}
          </span>
          <span>—</span>
        </div>
        <div className="flex justify-between border-b border-charcoal/30 py-1">
          <span>
            <strong>Total Carbohydrate</strong> {carbs} g
          </span>
          <span>{Math.max(1, Math.round((Number(carbs) / 275) * 100))}%</span>
        </div>
        <div className="flex justify-between border-b border-charcoal/30 py-1 pl-3">
          <span>Dietary Fiber {fiber} g</span>
          <span>{Math.max(1, Math.round((Number(fiber) / 28) * 100))}%</span>
        </div>
        <div className="flex justify-between border-b-4 border-charcoal py-1">
          <span>
            <strong>Plant Protein</strong> {protein} g
          </span>
          <span>{Math.max(1, Math.round((Number(protein) / 50) * 100))}%</span>
        </div>
        <div className="border-b border-charcoal py-1.5">
          <div className="font-extrabold text-forest">{product.name}</div>
          <div className="text-[11px] italic text-charcoal-muted">
            ({product.botanicalName || 'Certified Organic'}) — {product.activeCompounds}
          </div>
        </div>
        <p className="mt-2 text-[10px] leading-snug text-charcoal-muted">
          * Percent Daily Values are based on a 2,000 calorie diet.{' '}
          {product.form === 'Capsules'
            ? 'Other Ingredients: Vegetarian HPMC Capsule Shell.'
            : 'Single-ingredient 100% pure organic botanical. Zero fillers or carriers.'}
        </p>
      </div>

      <button
        type="button"
        onClick={handleCopy}
        className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-cream px-4 py-2 text-xs font-bold text-forest hover:bg-forest hover:text-white"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-leaf" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? 'Copied Label Spec!' : 'Copy Label Spec for Packaging Designer'}
      </button>
    </div>
  );
}
