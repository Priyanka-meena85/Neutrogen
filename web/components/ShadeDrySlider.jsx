'use client';

import { useState } from 'react';
import { MoveHorizontal, Sun, ThermometerSnowflake } from 'lucide-react';

export default function ShadeDrySlider() {
  const [splitPct, setSplitPct] = useState(55);

  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-elevated sm:p-10">
        <div className="text-center">
          <span className="inline-block rounded-full bg-leaf-light px-4 py-1 text-xs font-bold uppercase tracking-wider text-leaf">
            Visual Potency Proof
          </span>
          <h2 className="mt-3 font-heading text-2xl font-extrabold text-forest sm:text-3xl">
            NutraGen Shade-Dried (&lt;42°C) vs. Sun-Dried Powder
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-charcoal-muted">
            Drag the comparison slider below to inspect how enclosed low-temperature dehydration
            locks in vibrant emerald chlorophyll compared to UV-scorched open sun drying.
          </p>
        </div>

        <div className="relative mx-auto mt-8 h-72 max-w-4xl overflow-hidden rounded-3xl border border-forest/15 shadow-soft sm:h-80">
          {/* Right Side: Sun-Dried Brown Scorched */}
          <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-br from-[#6B4E2B] via-[#593E1E] to-[#3B2813] p-6 text-right text-cream">
            <div className="ml-auto max-w-xs rounded-2xl bg-black/35 p-4 backdrop-blur-sm">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#E6CE7A]">
                <Sun className="h-4 w-4" />
                Conventional Open Sun-Drying (65°C+ UV)
              </div>
              <ul className="mt-2 space-y-1 text-xs text-cream/85">
                <li>• Dull olive-brown UV-bleached color</li>
                <li>• Up to 55% chlorophyll &amp; Vitamin C loss</li>
                <li>• High dust &amp; microbial exposure</li>
              </ul>
            </div>
            <div className="ml-auto text-xs font-bold uppercase tracking-wider text-cream/70">
              Conventional Spot Market Grade
            </div>
          </div>

          {/* Left Side Clipped: NutraGen Shade-Dried Emerald */}
          <div
            style={{ width: `${splitPct}%` }}
            className="absolute inset-y-0 left-0 overflow-hidden bg-gradient-to-br from-[#197843] via-[#0B3D2E] to-[#2A8F65]"
          >
            <div className="flex h-full w-[min(90vw,56rem)] flex-col justify-between p-6 text-left text-white">
              <div className="max-w-xs rounded-2xl bg-black/25 p-4 backdrop-blur-sm">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#7CF5AE]">
                  <ThermometerSnowflake className="h-4 w-4" />
                  NutraGen Enclosed Shade-Drying (&lt;42°C)
                </div>
                <ul className="mt-2 space-y-1 text-xs text-cream/95">
                  <li>✓ Vivid emerald-green chlorophyll retention (96%)</li>
                  <li>✓ Zero UV scorching, &lt;4.8% residual moisture</li>
                  <li>✓ EtO-Free superheated steam sterilized</li>
                </ul>
              </div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-harvest">
                NutraGen Agro Export Grade
              </div>
            </div>
          </div>

          {/* Vertical Handle */}
          <div
            style={{ left: `${splitPct}%` }}
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-lg"
          >
            <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-harvest text-forest-dark shadow-elevated">
              <MoveHorizontal className="h-5 w-5" />
            </div>
          </div>

          {/* Interactive Range Overlay */}
          <input
            type="range"
            min={10}
            max={90}
            value={splitPct}
            onChange={(e) => setSplitPct(Number(e.target.value))}
            aria-label="Compare shade-dried vs sun-dried powder quality"
            className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
          />
        </div>
      </div>
    </section>
  );
}
