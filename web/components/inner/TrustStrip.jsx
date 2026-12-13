'use client';

import { Clock, Container, Globe2, ShieldCheck } from 'lucide-react';

const ITEMS = [
  { icon: Globe2, title: 'Sea & Air Lanes', text: 'Nhava Sheva port & Mumbai air cargo to USA, EU, UK, GCC, APAC' },
  { icon: Clock, title: '4-Hour Response', text: 'Export desk replies to every B2B enquiry within 4 business hours' },
  { icon: Container, title: 'MOQ 10 kg → 20ft FCL', text: 'Flexible lots from R&D samples to full container loads' },
  { icon: ShieldCheck, title: 'Batch COA Included', text: 'HPLC / ICP-MS certificates with every export dispatch' },
];

/** Consistent trust strip reused across inner pages. */
export default function TrustStrip() {
  return (
    <section aria-label="Why buyers trust NutraGen" className="border-b border-forest/10 bg-white">
      <ul className="mx-auto grid max-w-7xl gap-px px-4 py-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        {ITEMS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-start gap-3 p-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-leaf-light text-leaf">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <div className="font-heading text-sm font-extrabold text-forest">{title}</div>
              <p className="mt-0.5 text-xs leading-relaxed text-charcoal-muted">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
