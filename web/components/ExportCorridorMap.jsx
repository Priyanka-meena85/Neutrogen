'use client';

import { useState } from 'react';
import { Anchor, Globe2, Plane, Ship } from 'lucide-react';

const CORRIDORS = [
  {
    id: 'usa',
    label: 'USA (Newark / LA)',
    x: 215,
    y: 120,
    seaDays: '22–28 Days FCL',
    airDays: '3–5 Days DHL / Air',
    compliance: 'USDA NOP + FDA FSVP',
  },
  {
    id: 'eu',
    label: 'EU (Rotterdam / Hamburg)',
    x: 475,
    y: 95,
    seaDays: '18–24 Days FCL',
    airDays: '2–4 Days Air Cargo',
    compliance: 'EU TRACES TC + EtO-Free',
  },
  {
    id: 'uk',
    label: 'UK (Felixstowe / LHR)',
    x: 440,
    y: 88,
    seaDays: '20–25 Days FCL',
    airDays: '2–4 Days Air Cargo',
    compliance: 'UK Organics + DCTS 0% Tariff',
  },
  {
    id: 'uae',
    label: 'GCC / Dubai (Jebel Ali)',
    x: 565,
    y: 158,
    seaDays: '4–7 Days FCL',
    airDays: '1–2 Days Air Cargo',
    compliance: 'Halal + CEPA Preferential',
  },
  {
    id: 'apac',
    label: 'Singapore / APAC',
    x: 710,
    y: 205,
    seaDays: '8–11 Days FCL',
    airDays: '2–3 Days Air Cargo',
    compliance: 'Phytosanitary + COO',
  },
  {
    id: 'africa',
    label: 'East Africa (Mombasa)',
    x: 500,
    y: 215,
    seaDays: '12–16 Days FCL',
    airDays: '3–5 Days Air Cargo',
    compliance: 'KEBS + Phytosanitary',
  },
];

const HUB = { x: 632, y: 175, label: 'Nhava Sheva / Mumbai Hub, India' };

export default function ExportCorridorMap() {
  const [active, setActive] = useState(CORRIDORS[1]);

  return (
    <div className="rounded-3xl border border-forest/15 bg-gradient-to-br from-[#07291E] to-forest p-6 text-white shadow-elevated sm:p-10">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold text-harvest">
            <Globe2 className="h-3.5 w-3.5" />
            Global Export Logistics Network
          </span>
          <h3 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
            Port-to-Port Sea &amp; Air Corridors From India
          </h3>
        </div>
        <p className="max-w-md text-xs text-cream/80">
          Click any destination corridor below to view typical sea FCL &amp; air freight transit
          days from Nhava Sheva / Mumbai Airport.
        </p>
      </div>

      <div className="mt-8 grid items-center gap-8 lg:grid-cols-12">
        <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#051F16] p-4 lg:col-span-8">
          <svg viewBox="0 0 900 320" className="h-auto w-full" role="img" aria-label="Global Export Corridor Map">
            {/* Subtle continent silhouettes */}
            <g fill="#135943" fillOpacity="0.45">
              <path d="M90,70 L280,65 L310,145 L220,175 L130,150 Z" />
              <path d="M220,185 L310,195 L290,295 L235,285 Z" />
              <path d="M420,60 L540,55 L560,125 L435,125 Z" />
              <path d="M445,140 L565,140 L550,275 L465,260 Z" />
              <path d="M555,95 L790,75 L820,185 L685,220 L585,180 Z" />
              <path d="M720,235 L825,235 L815,295 L730,290 Z" />
            </g>

            {/* Route Arcs */}
            {CORRIDORS.map((c) => {
              const isSelected = c.id === active.id;
              const midX = (HUB.x + c.x) / 2;
              const midY = Math.min(HUB.y, c.y) - 42;
              return (
                <g key={c.id} className="cursor-pointer" onClick={() => setActive(c)}>
                  <path
                    d={`M${HUB.x},${HUB.y} Q${midX},${midY} ${c.x},${c.y}`}
                    fill="none"
                    stroke={isSelected ? '#C9A227' : '#2A8F65'}
                    strokeWidth={isSelected ? 3 : 1.5}
                    strokeDasharray={isSelected ? 'none' : '5 5'}
                    opacity={isSelected ? 1 : 0.6}
                  />
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={isSelected ? 8 : 5.5}
                    fill={isSelected ? '#C9A227' : '#FFF8EC'}
                    stroke="#0B3D2E"
                    strokeWidth="2"
                  />
                  <text
                    x={c.x}
                    y={c.y - 12}
                    textAnchor="middle"
                    fill={isSelected ? '#C9A227' : '#FFF8EC'}
                    fontSize="10"
                    fontWeight="700"
                  >
                    {c.id.toUpperCase()}
                  </text>
                </g>
              );
            })}

            {/* Origin Hub */}
            <circle cx={HUB.x} cy={HUB.y} r="9" fill="#2A8F65" stroke="#FFF8EC" strokeWidth="2.5" />
            <text x={HUB.x} y={HUB.y + 22} textAnchor="middle" fill="#FFF8EC" fontSize="10" fontWeight="700">
              INDIA HUB
            </text>
          </svg>
        </div>

        <div className="space-y-3 lg:col-span-4">
          <div className="flex flex-wrap gap-1.5">
            {CORRIDORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setActive(c)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  c.id === active.id
                    ? 'bg-harvest text-forest-dark'
                    : 'bg-white/10 text-cream hover:bg-white/20'
                }`}
              >
                {c.id.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="rounded-3xl bg-cream p-5 text-charcoal shadow-soft">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-leaf">
              <Anchor className="h-4 w-4 text-harvest" />
              Origin: Nhava Sheva / BOM
            </div>
            <h4 className="mt-1 font-heading text-xl font-extrabold text-forest">
              {active.label}
            </h4>
            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-white p-3">
                <span className="inline-flex items-center gap-1.5 font-semibold text-charcoal-muted">
                  <Ship className="h-4 w-4 text-forest" />
                  Ocean FCL Transit
                </span>
                <strong className="text-forest">{active.seaDays}</strong>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-white p-3">
                <span className="inline-flex items-center gap-1.5 font-semibold text-charcoal-muted">
                  <Plane className="h-4 w-4 text-harvest" />
                  Air Express / Samples
                </span>
                <strong className="text-forest">{active.airDays}</strong>
              </div>
              <div className="rounded-xl bg-leaf-light p-3 font-bold text-forest">
                Clearance: {active.compliance}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
