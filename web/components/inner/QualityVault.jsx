'use client';

import { Award, FileCheck2, FlaskConical, Leaf, ShieldCheck, Sprout } from 'lucide-react';
import { ChartCard } from '../charts';

const CERTS = [
  { icon: Leaf, title: 'USDA NOP', sub: 'Organic standards support' },
  { icon: Sprout, title: 'EU Organic', sub: 'TRACES Transaction Certificates' },
  { icon: ShieldCheck, title: 'NPOP', sub: 'Certified contract farms' },
  { icon: Award, title: 'FSSAI • HACCP • ISO', sub: 'Global food-safety plant' },
  { icon: FileCheck2, title: 'Halal & APEDA', sub: 'Export documentation' },
  { icon: FlaskConical, title: 'NABL / ISO-17025', sub: 'Third-party lab testing' },
];

const LAB = [
  { p: 'Lead (Pb)', t: 'ICP-MS' },
  { p: 'Cadmium (Cd)', t: 'ICP-MS' },
  { p: 'Arsenic (As)', t: 'ICP-MS' },
  { p: 'Mercury (Hg)', t: 'ICP-MS' },
  { p: 'Aflatoxins', t: 'Third-party lab' },
  { p: 'Pesticide residues (MRL)', t: 'Pre-harvest & batch' },
  { p: 'Active markers (e.g. Withanolides)', t: 'HPLC' },
  { p: 'Microbiology', t: 'Plate count panel' },
];

export default function QualityVault() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8" aria-labelledby="cert-wall">
      <h2 id="cert-wall" className="font-heading text-2xl font-extrabold text-forest sm:text-3xl">
        Certification &amp; compliance wall
      </h2>
      <p className="mt-1 text-sm text-charcoal-muted">
        Documentation supported for every shipment. Certificates are issued per lot; request copies with your quote.
      </p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CERTS.map(({ icon: Icon, title, sub }) => (
          <li key={title} className="flex items-center gap-4 rounded-2xl border border-forest/10 bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-elevated">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-forest text-harvest">
              <Icon className="h-6 w-6" />
            </span>
            <div>
              <div className="font-heading text-sm font-extrabold text-forest">{title}</div>
              <div className="text-xs text-charcoal-muted">{sub}</div>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-8">
        <ChartCard title="Lab test panel" subtitle="Tested on every export batch and reported on the COA">
          <div className="grid gap-2 sm:grid-cols-2">
            {LAB.map((l) => (
              <div key={l.p} className="flex items-center justify-between rounded-xl bg-forest/5 px-4 py-2.5 text-xs">
                <span className="font-bold text-forest">{l.p}</span>
                <span className="font-semibold text-charcoal-muted">{l.t}</span>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>
    </section>
  );
}
