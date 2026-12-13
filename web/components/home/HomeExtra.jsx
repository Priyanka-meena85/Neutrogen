'use client';

import { useState } from 'react';
import { Link } from '@/components/router-compat';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Beaker,
  ChevronDown,
  Dumbbell,
  Leaf,
  Microscope,
  Package,
  Pill,
  ShieldCheck,
  Sprout,
  Truck,
  Utensils,
  Wine,
} from 'lucide-react';
import { useQuote } from '@/context/QuoteContext';

const Eyebrow = ({ children }) => (
  <span className="inline-block rounded-full bg-harvest-light px-4 py-1 text-xs font-bold uppercase tracking-wider text-harvest-dark">{children}</span>
);

const INDUSTRIES = [
  { icon: Pill, title: 'Nutraceuticals', text: 'Capsule, tablet and softgel makers' },
  { icon: Dumbbell, title: 'Sports & wellness', text: 'Greens, protein and adaptogen blends' },
  { icon: Wine, title: 'Functional beverages', text: 'Teas, shots and smoothie powders' },
  { icon: Utensils, title: 'Food & spice brands', text: 'Clean-label seasonings and mixes' },
  { icon: Leaf, title: 'Ayurveda & herbal', text: 'Classical botanicals, standardized' },
  { icon: Beaker, title: 'Cosmetics & personal care', text: 'Botanical actives and powders' },
];

export function HomeIndustries() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <Eyebrow>Who we supply</Eyebrow>
        <h2 className="mt-3 font-heading text-3xl font-extrabold text-forest sm:text-4xl">Ingredients for every formulation</h2>
        <p className="mt-3 text-base text-charcoal-muted">Built for brands, contract manufacturers and distributors across these industries.</p>
      </div>
      <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
        {INDUSTRIES.map((i) => (
          <li key={i.title} className="group rounded-3xl border border-forest/10 bg-white p-5 text-center shadow-soft transition duration-300 hover:-translate-y-1.5 hover:border-harvest/60 hover:shadow-elevated">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-harvest transition group-hover:scale-110 group-hover:rotate-3">
              <i.icon className="h-5 w-5" />
            </span>
            <h3 className="mt-3 font-heading text-sm font-extrabold text-forest">{i.title}</h3>
            <p className="mt-1 text-xs leading-snug text-charcoal-muted">{i.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

const WHY = [
  { icon: Sprout, title: 'Farm-traceable sourcing', text: 'Contract farms in Rajasthan and across India, audited for organic practice, with lot-level traceability.' },
  { icon: Microscope, title: 'Tested, batch by batch', text: 'HPLC and ICP-MS analysis, microbiology and heavy-metal screening before anything ships.' },
  { icon: ShieldCheck, title: 'Clean processing', text: 'Shade-dried and EtO-free steam sterilised — no irradiation, no chemical fumigation.' },
  { icon: Package, title: 'Your spec, your packing', text: 'Custom mesh sizes, bulk or retail packs, and private-label artwork from small trial lots.' },
  { icon: Truck, title: 'Export-ready paperwork', text: 'Phytosanitary, certificate of origin, TRACES documentation and clear Incoterms.' },
];

export function HomeWhy() {
  return (
    <section className="bg-forest-dark py-16 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-harvest/50 px-4 py-1 text-xs font-bold uppercase tracking-wider text-[#F1D98A]">Why NutraGen Agro</span>
          <h2 className="mt-3 font-heading text-3xl font-extrabold sm:text-4xl">New brand. Serious standards.</h2>
          <p className="mt-3 text-base text-cream/80">We may be new, but every decision is made to earn a long-term buyer relationship.</p>
        </div>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WHY.map((w, i) => (
            <li key={w.title} className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-6 transition duration-300 hover:-translate-y-1 hover:border-harvest/50 hover:bg-white/10">
              <span aria-hidden="true" className="absolute right-4 top-3 font-heading text-5xl font-extrabold text-white/5">0{i + 1}</span>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#F1D98A] ring-1 ring-white/20">
                <w.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-heading text-base font-extrabold">{w.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-cream/75">{w.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const FAQS = [
  ['What is your minimum order quantity?', 'MOQs start from 10 kg for most powders so you can trial a product, and rise for extracts and capsules. Each product page lists its exact MOQ.'],
  ['Can I get samples before ordering?', 'Yes. Request a launch sample kit and we will send selected SKUs with batch COA, TDS and MSDS for your lab.'],
  ['Which documents come with a shipment?', 'Commercial invoice, packing list, certificate of origin, phytosanitary certificate and batch COA. Organic transaction certificates are available for organic-certified lots.'],
  ['Do you offer private label or custom blends?', 'Yes. We handle custom mesh sizes, blends, OEM packing and private-label artwork. Tell us your brief and target volume.'],
  ['Which countries do you ship to?', 'We export worldwide by sea and air from Nhava Sheva and Mumbai, with FOB and CIF terms. The export desk will confirm lead times for your destination.'],
  ['How quickly will you reply?', 'The export desk answers enquiries within 4 business hours.'],
];

export function HomeFaq() {
  const [open, setOpen] = useState(0);
  const reduce = useReducedMotion();
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <Eyebrow>Buyer FAQ</Eyebrow>
        <h2 className="mt-3 font-heading text-3xl font-extrabold text-forest sm:text-4xl">Questions importers ask first</h2>
      </div>
      <div className="mt-8 space-y-3">
        {FAQS.map(([q, a], i) => {
          const isOpen = open === i;
          return (
            <div key={q} className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${isOpen ? 'border-harvest/60 shadow-soft' : 'border-forest/10'}`}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? -1 : i)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-heading text-sm font-extrabold text-forest sm:text-base"
              >
                {q}
                <ChevronDown className={`h-5 w-5 shrink-0 text-harvest transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={reduce ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <p className="px-5 pb-5 text-sm leading-relaxed text-charcoal-muted">{a}</p>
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

/** Final full-width call to action with animated glow, drifting orbs and a shine sweep. */
export function HomeClosingCta() {
  const { setSampleModalOpen } = useQuote();
  return (
    <section className="px-4 pb-16 pt-4 sm:px-6 lg:px-8">
      <div className="bg-emerald-rich gold-frame nz-glow relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] px-6 py-16 text-center text-white sm:px-12">
        <span aria-hidden="true" className="nz-drift pointer-events-none absolute -left-16 top-4 h-64 w-64 rounded-full bg-leaf/30 blur-3xl" />
        <span aria-hidden="true" style={{ animationDelay: '-6s' }} className="nz-drift pointer-events-none absolute -right-16 bottom-0 h-72 w-72 rounded-full bg-harvest/25 blur-3xl" />
        <div className="relative mx-auto max-w-2xl">
          <Leaf className="nz-float mx-auto h-9 w-9 text-[#F1D98A]" />
          <h2 className="mt-4 font-heading text-3xl font-extrabold sm:text-5xl">
            Ready to source <span className="text-gold-gradient">cleaner ingredients</span>?
          </h2>
          <p className="mt-4 text-base text-cream/85">Tell us what you are building. We will reply with specs, pricing and a sample plan within 4 business hours.</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setSampleModalOpen(true)}
              className="bg-gold-gradient nz-shine nz-pulse-ring relative inline-flex items-center gap-2 overflow-hidden rounded-full px-9 py-4 font-heading text-base font-extrabold text-forest-dark shadow-elevated transition hover:-translate-y-0.5"
            >
              Request sample kit <ArrowRight className="h-5 w-5" />
            </button>
            <Link to="/bulk-quote" className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-8 py-4 font-heading text-base font-extrabold text-white transition hover:bg-white/15">
              Get a bulk quote
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
