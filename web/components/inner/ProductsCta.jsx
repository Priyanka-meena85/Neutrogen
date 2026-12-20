'use client';

import { Link } from '@/components/router-compat';
import { FlaskConical, GitCompare, Package } from 'lucide-react';
import { useQuote } from '@/context/QuoteContext';

const CHIPS = ['USDA NOP support', 'EU Organic / TRACES', 'NPOP farms', 'EtO-Free', 'Batch COA'];

/** Certification chips + compare/sample CTAs shown above the catalogue. */
export default function ProductsCta() {
  const { setSampleModalOpen } = useQuote();
  return (
    <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 rounded-2xl border border-forest/10 bg-white p-5 shadow-soft lg:flex-row lg:items-center lg:justify-between">
        <ul className="flex flex-wrap gap-2" aria-label="Certifications">
          {CHIPS.map((c) => (
            <li key={c} className="rounded-full bg-leaf-light px-3 py-1 text-[11px] font-bold text-leaf">{c}</li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2 text-xs font-extrabold">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-forest/5 px-3 py-2 text-forest">
            <GitCompare className="h-4 w-4 text-harvest" />
            Compare up to 3 SKUs side by side
          </span>
          <button type="button" onClick={() => setSampleModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-full bg-harvest px-4 py-2 text-forest-dark shadow-soft hover:bg-harvest-dark hover:text-white">
            <FlaskConical className="h-4 w-4" />
            $99 Sample Box
          </button>
          <Link to="/bulk-quote" className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-white shadow-soft hover:bg-forest-light">
            <Package className="h-4 w-4" />
            Bulk Quote
          </Link>
        </div>
      </div>
    </section>
  );
}
