'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, HelpCircle } from 'lucide-react';

const FAQS = [
  {
    q: 'Are your Moringa, Ashwagandha & Turmeric powders USDA and EU Organic compliant?',
    a: 'Yes. We source from NPOP, USDA NOP, and EU Organic audited contract farms in India and support Transaction Certificates (TC via TRACES) alongside Phytosanitary, Certificate of Origin, and EtO-free steam sterilization declarations.',
  },
  {
    q: 'How do you verify Ashwagandha root purity and heavy-metal safety?',
    a: 'Every batch of Organic Ashwagandha Root Powder is strictly 100% peeled Nagori root (zero leaf adulteration), verified via HPLC for >2.5% Withanolides, and screened by NABL/ISO-17025 labs via ICP-MS for Lead, Cadmium, Arsenic, and Mercury.',
  },
  {
    q: 'What is your Minimum Order Quantity (MOQ) and can we order Air-Freight samples?',
    a: 'Bulk MOQ starts at 10 kg for most powders (25–100 kg for extracts and capsules). International R&D teams can request 500g evaluation sample kits with full batch COAs dispatched globally via DHL/FedEx Air Express within 3–5 business days.',
  },
  {
    q: 'What shelf life and packaging formats do you offer for global export?',
    a: 'Our botanicals carry 18 to 24 months ambient shelf life at <5% moisture. We ship in 25kg bulk opaque LDPE-lined kraft bags/cartons (optional nitrogen flush), 5kg foil bags, or custom 500g/1kg OEM private-label pouches.',
  },
  {
    q: 'Which Incoterms and ports do you ship from?',
    a: 'We support Ex-Works India, FOB Nhava Sheva (Sea) / Mumbai Airport (Air), and CIF destination port deliveries across the USA, EU, UK, UAE, Australia, and Southeast Asia.',
  },
];

export default function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState(0);
  const reduce = useReducedMotion();

  return (
    <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-light px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-leaf">
          <HelpCircle className="h-3.5 w-3.5" />
          International Export FAQ
        </span>
        <h2 className="mt-3 font-heading text-3xl font-extrabold text-forest sm:text-4xl">
          Frequently Asked Buyer &amp; Compliance Questions
        </h2>
      </div>

      <div className="mt-10 space-y-3">
        {FAQS.map((item, idx) => {
          const isOpen = idx === openIdx;
          return (
            <div
              key={item.q}
              className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${
                isOpen ? 'border-harvest/60 shadow-soft' : 'border-forest/10'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-heading text-sm font-extrabold text-forest sm:text-base"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-harvest transition-transform duration-300 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={reduce ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="border-t border-forest/10 bg-cream/40 px-6 py-4 text-sm leading-relaxed text-charcoal-muted">
                      {item.a}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
