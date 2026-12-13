'use client';

import { motion } from 'framer-motion';
import {
  Award,
  Clock,
  FlaskConical,
  Layers,
  Package,
  ShieldCheck,
} from 'lucide-react';

const REASONS = [
  {
    title: 'USDA & EU Organic Ready',
    desc: 'Cultivated on regenerative NPOP-certified Indian farms with Transaction Certificates (TC) and full crop traceability.',
    icon: Award,
    accent: 'bg-leaf-light text-leaf',
  },
  {
    title: 'Standardized Potency',
    desc: 'HPLC-verified bio-actives—2.5%+ Withanolides in Ashwagandha, 5%+ Curcumin in Lakadong Turmeric, and rich Moringa chlorophyll.',
    icon: Layers,
    accent: 'bg-harvest-light text-harvest-dark',
  },
  {
    title: 'EtO-Free Steam Sterilized',
    desc: 'Validated superheated steam treatment meets strict EU & US FDA microbial limits without Ethylene Oxide or irradiation.',
    icon: ShieldCheck,
    accent: 'bg-forest/10 text-forest',
  },
  {
    title: '24-Month Ambient Stability',
    desc: 'Sub-5% residual moisture inside nitrogen-flushed multi-layer barrier packs protects potency without refrigeration.',
    icon: Clock,
    accent: 'bg-leaf-light text-leaf',
  },
  {
    title: 'ICP-MS Heavy Metal Screened',
    desc: 'Every export batch passes third-party NABL/ISO-17025 testing for Lead, Cadmium, Arsenic, Mercury, and aflatoxins.',
    icon: FlaskConical,
    accent: 'bg-harvest-light text-harvest-dark',
  },
  {
    title: 'Export & OEM Flexible',
    desc: 'Available in 25kg bulk kraft liners, 20ft/40ft FCL pallets, or retail-ready 500g/1kg private-label stand-up pouches.',
    icon: Package,
    accent: 'bg-forest/10 text-forest',
  },
];

export default function WhyNeutrazine() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-block rounded-full bg-leaf-light px-4 py-1 text-xs font-bold uppercase tracking-wider text-leaf">
          Built for Global Compliance
        </span>
        <h2 className="mt-3 font-heading text-3xl font-extrabold text-forest sm:text-4xl">
          Why International Brands Source Organic Botanicals From NutraGen
        </h2>
        <p className="mt-3 text-base text-charcoal-muted">
          Six quality &amp; export pillars engineered for supplement formulators, functional drink
          makers, and clean-label food importers.
        </p>
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {REASONS.map((card, i) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: i * 0.05 }}
            className="group rounded-3xl border border-forest/10 bg-white p-6 shadow-soft transition duration-300 hover:-translate-y-1.5 hover:shadow-elevated"
          >
            <div className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${card.accent}`}>
              <card.icon className="h-6 w-6" />
            </div>
            <h3 className="mt-5 font-heading text-xl font-bold text-forest">{card.title}</h3>
            <p className="mt-2.5 text-sm leading-relaxed text-charcoal-muted">{card.desc}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
