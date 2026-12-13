'use client';

import { useEffect, useState } from 'react';
import { Activity, Droplets, Gauge, Thermometer, Timer } from 'lucide-react';
import { BarList, ChartCard, KpiCard, RingGauge } from '../charts';

const STAGE_KPIS = [
  { label: 'Shade-Dry Temp', value: '< 42°C', sub: 'Protects chlorophyll & withanolides', icon: Thermometer, color: '#C9A227' },
  { label: 'Final Moisture', value: '< 5%', sub: 'Ambient 18-24 mo shelf life', icon: Droplets, color: '#4F9C7C' },
  { label: 'Process Stages', value: '8', sub: 'Farm to port, fully documented', icon: Timer, color: '#2A8F65' },
  { label: 'Sterilization', value: 'EtO-Free', sub: 'Steam only, no chemical residue', icon: Gauge, color: '#8A6F1D' },
];

const QC_ROWS = [
  { p: 'Moisture content', m: 'Gravimetric / halogen', s: '< 5.0%', st: 'Every batch' },
  { p: 'Withanolides (Ashwagandha)', m: 'HPLC', s: '> 2.5%', st: 'Every batch' },
  { p: 'Heavy metals (Pb, Cd, As, Hg)', m: 'ICP-MS (NABL / ISO-17025 lab)', s: 'Within EU / USP limits', st: 'Every batch' },
  { p: 'Aflatoxins', m: 'Third-party lab', s: 'Within export limits', st: 'Every batch' },
  { p: 'Total plate count / pathogens', m: 'Microbiology panel', s: 'Pass after steam sterilization', st: 'Every batch' },
  { p: 'Particle size (mesh)', m: 'Sieve analysis', s: 'Per product TDS', st: 'Every batch' },
];

const STAGES = ['Sourcing', 'Washing', 'Shade drying', 'Cryo-milling', 'Sterilizing', 'QC & COA', 'Packing', 'Dispatch'];

/** Rotating batch tracker: an illustrative walk-through, clearly labelled as a sample. */
function LiveBatch() {
  const [idx, setIdx] = useState(2);
  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % STAGES.length), 2800);
    return () => clearInterval(t);
  }, []);
  const pct = Math.round(((idx + 1) / STAGES.length) * 100);
  return (
    <ChartCard title="Sample Batch Tracker" subtitle="Illustrative walk-through of a batch moving through the plant">
      <div className="flex items-center gap-5">
        <RingGauge value={pct} label="complete" color="#C9A227" />
        <ol className="grid flex-1 grid-cols-2 gap-1.5 text-xs">
          {STAGES.map((s, i) => (
            <li
              key={s}
              className={`flex items-center gap-2 rounded-lg px-2 py-1 font-semibold transition ${
                i < idx ? 'bg-leaf-light text-leaf' : i === idx ? 'bg-harvest text-forest-dark' : 'bg-forest/5 text-charcoal-muted'
              }`}
            >
              <span className="text-[10px]">{i < idx ? '✓' : i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
      </div>
    </ChartCard>
  );
}

export default function ProcessInsights() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8" aria-labelledby="process-kpis">
      <h2 id="process-kpis" className="font-heading text-2xl font-extrabold text-forest sm:text-3xl">
        Process control at a glance
      </h2>
      <p className="mt-1 text-sm text-charcoal-muted">The numbers behind every export batch.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STAGE_KPIS.map((k) => (
          <KpiCard key={k.label} {...k} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <ChartCard title="QC Parameters Tested Per Batch" subtitle="Specifications are indicative; the batch COA is the binding document">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-forest/10 text-charcoal-muted">
                    <th className="py-2 pr-3">Parameter</th>
                    <th className="py-2 pr-3">Method</th>
                    <th className="py-2 pr-3">Specification</th>
                    <th className="py-2">Frequency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-forest/5">
                  {QC_ROWS.map((r) => (
                    <tr key={r.p}>
                      <td className="py-2.5 pr-3 font-bold text-forest">{r.p}</td>
                      <td className="py-2.5 pr-3 text-charcoal-muted">{r.m}</td>
                      <td className="py-2.5 pr-3 font-semibold text-charcoal">{r.s}</td>
                      <td className="py-2.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-leaf-light px-2 py-0.5 font-bold text-leaf">
                          <Activity className="h-3 w-3" />
                          {r.st}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ChartCard>
        </div>
        <div className="space-y-6 lg:col-span-2">
          <LiveBatch />
          <ChartCard title="Typical Fresh-to-Powder Yield" subtitle="Approx. kg of fresh input per 1 kg of powder">
            <BarList
              valueFormat={(v) => `${v} : 1`}
              items={[
                { label: 'Moringa leaf', value: 8 },
                { label: 'Beetroot', value: 10 },
                { label: 'Amla', value: 7 },
                { label: 'Ashwagandha root', value: 4 },
              ]}
            />
          </ChartCard>
        </div>
      </div>
    </section>
  );
}
