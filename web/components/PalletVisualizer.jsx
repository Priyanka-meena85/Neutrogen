'use client';

import { useState } from 'react';
import { Container, Layers, Package } from 'lucide-react';

const CONTAINER_SPECS = {
  '20ft': {
    label: '20ft Standard FCL',
    euroPallets: 10,
    gmaPallets: 8,
    cartonsPerPallet: 40,
    maxNetKg: 10000,
    cbm: '33.2 CBM',
  },
  '40ft': {
    label: '40ft High Cube FCL',
    euroPallets: 21,
    gmaPallets: 20,
    cartonsPerPallet: 48,
    maxNetKg: 24000,
    cbm: '76.4 CBM',
  },
};

export default function PalletVisualizer() {
  const [containerType, setContainerType] = useState('20ft');
  const [palletType, setPalletType] = useState('euro');

  const spec = CONTAINER_SPECS[containerType];
  const palletCount = palletType === 'euro' ? spec.euroPallets : spec.gmaPallets;
  const totalCartons = palletCount * spec.cartonsPerPallet;
  const totalKg = Math.min(spec.maxNetKg, totalCartons * 25);

  return (
    <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-soft sm:p-10">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-light px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-leaf">
            <Container className="h-3.5 w-3.5" />
            Container &amp; ISPM-15 Pallet Planner
          </span>
          <h2 className="mt-3 font-heading text-2xl font-extrabold text-forest sm:text-3xl">
            20ft / 40ft FCL Pallet Packing Visualizer
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {['20ft', '40ft'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setContainerType(c)}
              className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                containerType === c
                  ? 'bg-forest text-white shadow-soft'
                  : 'border border-forest/15 bg-cream/60 text-forest'
              }`}
            >
              {CONTAINER_SPECS[c].label}
            </button>
          ))}
          {['euro', 'gma'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPalletType(p)}
              className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                palletType === p
                  ? 'bg-harvest text-forest-dark shadow-soft'
                  : 'border border-forest/15 bg-cream/60 text-forest'
              }`}
            >
              {p === 'euro' ? 'Euro Pallet (120×80 cm)' : 'US GMA Pallet (48×40 in)'}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid items-center gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-forest/10 bg-cream/60 p-5 lg:col-span-8">
          <div className="mb-3 flex items-center justify-between text-xs font-bold text-forest">
            <span>Floor Plan: {palletCount} Heat-Treated ISPM-15 Pallets</span>
            <span className="text-leaf">{spec.cbm}</span>
          </div>
          <div
            className={`grid gap-2 ${
              containerType === '20ft' ? 'grid-cols-5' : 'grid-cols-7'
            }`}
          >
            {Array.from({ length: palletCount }).map((_, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center justify-center rounded-xl border border-forest/20 bg-white p-2.5 text-center shadow-sm"
              >
                <Package className="h-4 w-4 text-harvest" />
                <span className="mt-1 text-[10px] font-extrabold text-forest">
                  P{idx + 1}
                </span>
                <span className="text-[9px] text-charcoal-muted">
                  {spec.cartonsPerPallet}×25kg
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3 rounded-3xl bg-forest p-6 text-white lg:col-span-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-harvest">
            <Layers className="h-4 w-4" />
            Load Capacity Summary
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-2xl bg-white/10 p-3">
              <div className="text-[11px] text-cream/75">Total Pallets</div>
              <div className="mt-1 font-heading text-xl font-extrabold">{palletCount}</div>
            </div>
            <div className="rounded-2xl bg-white/10 p-3">
              <div className="text-[11px] text-cream/75">25kg Cartons</div>
              <div className="mt-1 font-heading text-xl font-extrabold">{totalCartons}</div>
            </div>
          </div>
          <div className="rounded-2xl bg-leaf/20 p-4">
            <div className="text-[11px] font-bold uppercase text-leaf">Estimated Net Botanical Payload</div>
            <div className="mt-1 font-heading text-2xl font-extrabold text-white">
              {totalKg.toLocaleString()} kg ({(totalKg / 1000).toFixed(1)} MT)
            </div>
          </div>
          <p className="text-[11px] text-cream/80">
            Includes moisture-barrier container desiccant poles and stretch-wrapped 5-ply master cartons.
          </p>
        </div>
      </div>
    </div>
  );
}
