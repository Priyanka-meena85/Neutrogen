'use client';

import { useEffect, useState } from 'react';
import { Globe2, Plane, Ship } from 'lucide-react';
import { apiRequest } from '@/lib/client/api';
import { useQuote } from '@/context/QuoteContext';

export default function DutyEstimator() {
  const { formatPrice } = useQuote();
  const [profiles, setProfiles] = useState(null);
  const [countryKey, setCountryKey] = useState('USA');
  const [hsGroup, setHsGroup] = useState('botanical');
  const [cargoValueInr, setCargoValueInr] = useState(500000);

  useEffect(() => {
    apiRequest('/api/duty-rates')
      .then((res) => setProfiles(res.profiles))
      .catch(() => {});
  }, []);

  if (!profiles) return null;
  const active = profiles[countryKey] || profiles.USA;

  const dutyPct =
    hsGroup === 'botanical'
      ? active.botanicalDutyPct
      : hsGroup === 'spice'
      ? active.spiceDutyPct
      : active.vegetableDutyPct;

  const estDutyInr = Math.round((cargoValueInr * dutyPct) / 100);
  const estLandedInr = cargoValueInr + estDutyInr;

  return (
    <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-soft sm:p-10">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-harvest-light px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-harvest-dark">
            <Globe2 className="h-3.5 w-3.5" />
            Destination Customs &amp; Landed Duty Estimator
          </span>
          <h2 className="mt-3 font-heading text-2xl font-extrabold text-forest sm:text-3xl">
            Country-Specific Import Duty &amp; Transit Break-Even
          </h2>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-forest">
              Destination Market
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {Object.keys(profiles).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCountryKey(key)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    countryKey === key
                      ? 'bg-forest text-white shadow-soft'
                      : 'border border-forest/15 bg-cream/60 text-forest hover:bg-forest/10'
                  }`}
                >
                  {profiles[key].country}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-forest">HS Product Category</label>
              <select
                value={hsGroup}
                onChange={(e) => setHsGroup(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-forest/15 bg-cream/50 px-3.5 py-2.5 text-xs font-bold text-forest"
              >
                <option value="botanical">Botanicals (Moringa / Ashwagandha — HS 1211.90)</option>
                <option value="spice">Organic Spices (Turmeric / Ginger — HS 0910)</option>
                <option value="vegetable">Dehydrated Vegetables (Onion / Garlic — HS 0712)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-forest">
                FOB Cargo Value (INR Base: ₹{Number(cargoValueInr).toLocaleString('en-IN')})
              </label>
              <input
                type="range"
                min={100000}
                max={5000000}
                step={50000}
                value={cargoValueInr}
                onChange={(e) => setCargoValueInr(Number(e.target.value))}
                className="nz-slider mt-3 w-full"
              />
            </div>
          </div>

          <p className="rounded-2xl bg-cream/70 p-4 text-xs leading-relaxed text-charcoal-muted">
            <strong>Regulatory Note:</strong> {active.note}
          </p>
        </div>

        <div className="space-y-3 rounded-3xl bg-forest p-6 text-white lg:col-span-5">
          <div className="text-xs font-bold uppercase tracking-wider text-harvest">
            {active.port}
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-2xl bg-white/10 p-3.5">
              <div className="text-[11px] text-cream/75">Est. Import Duty</div>
              <div className="mt-1 font-heading text-2xl font-extrabold text-harvest">
                {dutyPct}%
              </div>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <div className="text-[11px] text-cream/75">Landed Cargo + Duty</div>
              <div className="mt-1 font-heading text-xl font-extrabold text-white">
                {formatPrice(estLandedInr, 0)}
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-white/10 px-3.5 py-2.5">
              <span className="inline-flex items-center gap-1.5">
                <Ship className="h-4 w-4 text-leaf" />
                Ocean FCL Best (&gt; 1,000 kg)
              </span>
              <strong>{active.seaTransitDays}</strong>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white/10 px-3.5 py-2.5">
              <span className="inline-flex items-center gap-1.5">
                <Plane className="h-4 w-4 text-harvest" />
                Air Cargo / DHL (&lt; 300 kg)
              </span>
              <strong>{active.airTransitDays}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
