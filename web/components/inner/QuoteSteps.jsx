'use client';

import { CheckCircle2, FileText, Handshake, Ship } from 'lucide-react';

const STEPS = [
  { icon: FileText, title: '1. Configure & Estimate', text: 'Pick SKUs, quantity, currency and incoterm.' },
  { icon: Handshake, title: '2. Proforma & Terms', text: 'Receive a Proforma PDF and confirm payment terms.' },
  { icon: Ship, title: '3. Production & Dispatch', text: 'Batch COA, packing and sea / air shipment.' },
];

const TERMS = [
  ['Incoterms', 'FOB Nhava Sheva (CIF / DAP on request)'],
  ['Payment', 'Confirmed on the proforma invoice'],
  ['Lead time', 'Quoted per order on the proforma'],
  ['Export GST', '0% under LUT'],
  ['MOQ', '10 kg to 20ft FCL'],
];

export default function QuoteSteps() {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8" aria-label="How export quoting works">
      <div className="grid gap-6 lg:grid-cols-3">
        <ol className="grid gap-3 sm:grid-cols-3 lg:col-span-2">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-2xl border border-forest/10 bg-white p-5 shadow-soft">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-harvest">
                <Icon className="h-5 w-5" />
              </span>
              <div className="mt-3 font-heading text-sm font-extrabold text-forest">{title}</div>
              <p className="mt-1 text-xs text-charcoal-muted">{text}</p>
            </li>
          ))}
        </ol>
        <aside className="rounded-2xl border border-leaf/25 bg-leaf-light/60 p-5" aria-label="Trade terms">
          <div className="font-heading text-sm font-extrabold text-forest">Standard trade terms</div>
          <dl className="mt-3 space-y-2 text-xs">
            {TERMS.map(([k, v]) => (
              <div key={k} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf" />
                <div>
                  <dt className="inline font-bold text-forest">{k}: </dt>
                  <dd className="inline text-charcoal-muted">{v}</dd>
                </div>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </section>
  );
}
