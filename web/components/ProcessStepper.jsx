'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Droplets,
  Factory,
  FlaskConical,
  Layers,
  PackageCheck,
  ShieldCheck,
  Sprout,
  Truck,
} from 'lucide-react';
import SmartImage from './SmartImage';

const PROCESS_STEPS = [
  {
    id: 1,
    title: 'Organic Sourcing',
    short: 'NPOP & USDA Farms',
    icon: Sprout,
    metric: '100% Certified Organic',
    image: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=680&fm=webp&q=72',
    alt: 'NPOP and USDA Organic contract farms growing Moringa and Ashwagandha',
    details:
      'Direct contracts with regenerative organic grower clusters in Tamil Nadu (Moringa), Neemuch (Nagori Ashwagandha), and Meghalaya (Lakadong Turmeric) with zero synthetic pesticides.',
    bullets: ['Pre-harvest soil & MRL testing', 'Single-origin cultivar purity'],
  },
  {
    id: 2,
    title: 'Triple Washing',
    short: 'Ozone & De-Stoning',
    icon: Droplets,
    metric: 'SS-304 Sanitary Line',
    image: 'https://images.unsplash.com/photo-1557844352-761f2565b576?auto=format&fit=crop&w=680&fm=webp&q=72',
    alt: 'Triple stage washing and botanical sorting line',
    details:
      'Leaves and roots pass through air-agitated bubble washers, de-stoners, and ozone-sanitized rinse stages to remove soil, dust, and surface microbes.',
    bullets: ['Zero foreign matter carryover', 'Root-only sorting (leaf-free Ashwagandha)'],
  },
  {
    id: 3,
    title: 'Shade / Low-Temp Drying',
    short: '38°C–58°C Dehydration',
    icon: Factory,
    metric: 'Max Chlorophyll & Actives',
    image: 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=680&fm=webp&q=72',
    alt: 'Low temperature dehydration protecting chlorophyll and Withanolides',
    details:
      'Dehumidified enclosed chambers gently dry Moringa below 42°C and roots below 58°C—preserving emerald color, Vitamin C, Withanolides, and Curcuminoids.',
    bullets: ['Zero UV bleaching or scorching', 'Moisture locked below 5%'],
  },
  {
    id: 4,
    title: 'Steam Sterilization',
    short: '100% EtO-Free',
    icon: ShieldCheck,
    metric: 'EU & USP Microbial Safe',
    image: 'https://images.unsplash.com/photo-1559203206-dc1d3857ec33?auto=format&fit=crop&w=680&fm=webp&q=72',
    alt: 'EtO-free superheated steam sterilization for organic botanicals',
    details:
      'Validated superheated steam treatment brings Total Plate Count, yeast, and mold within strict EU Ph.Eur. and US FDA limits—with zero Ethylene Oxide or irradiation.',
    bullets: ['Zero chemical fumigants (EtO-Free)', 'Preserves organic certification'],
  },
  {
    id: 5,
    title: 'Cryo / Cool Milling',
    short: '80–120 Mesh Sieving',
    icon: Layers,
    metric: 'Free-Flowing Micro Powder',
    image: 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=680&fm=webp&q=72',
    alt: 'Cool air-swept milling and vibro-sieving of organic botanicals',
    details:
      'Temperature-controlled air-swept mills and multi-deck vibro-sifters produce ultra-fine 80 to 120 mesh powders that blend effortlessly in capsules, drinks, and bars.',
    bullets: ['Rare-earth magnetic & metal detection', 'No thermal active degradation'],
  },
  {
    id: 6,
    title: 'HPLC & ICP-MS Lab QC',
    short: 'Potency & Heavy Metals',
    icon: FlaskConical,
    metric: 'NABL Accredited COA',
    image: 'https://images.unsplash.com/photo-1557844352-761f2565b576?auto=format&fit=crop&w=680&fm=webp&q=72',
    alt: 'Botanical laboratory testing potency, heavy metals, and microbiology',
    details:
      'Every lot is audited for active assays (Withanolides, Curcumin), Lead/Cadmium/Arsenic/Mercury via ICP-MS, aflatoxins, and moisture before dispatch clearance.',
    bullets: ['Lot-specific Certificate of Analysis', 'Pesticide MRL & EtO-free report'],
  },
  {
    id: 7,
    title: 'Nitrogen Barrier Pack',
    short: '24M Potency Shield',
    icon: PackageCheck,
    metric: '25kg Bulk & OEM Packs',
    image: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=680&fm=webp&q=72',
    alt: 'Nitrogen flushed opaque export packaging for organic powders',
    details:
      'Sealed inside 80-micron opaque food-grade LDPE liners with nitrogen flushing inside 5-ply export cartons or retail private-label stand-up pouches.',
    bullets: ['UV & humidity barrier protection', '500g, 1kg, 5kg & 25kg formats'],
  },
  {
    id: 8,
    title: 'Global Air & Sea Export',
    short: 'TRACES TC & Phytosanitary',
    icon: Truck,
    metric: 'Export-Ready Documents',
    image: 'https://images.unsplash.com/photo-1559203206-dc1d3857ec33?auto=format&fit=crop&w=680&fm=webp&q=72',
    alt: 'ISPM-15 palletized export containers ready for international dispatch',
    details:
      'Full export clearance from Nhava Sheva Port or Mumbai Air Cargo with EU TRACES Transaction Certificates, USDA NOP docs, Phytosanitary, and Certificate of Origin.',
    bullets: ['FOB, CIF & Air Express DHL/FedEx', '10–14 day export dispatch'],
  },
];

export default function ProcessStepper() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = PROCESS_STEPS[activeIdx];

  return (
    <section id="process" className="bg-forest py-16 text-white sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="inline-block rounded-full bg-leaf/20 px-4 py-1 text-xs font-bold uppercase tracking-wider text-leaf">
              Soil-to-Supplement Excellence
            </span>
            <h2 className="mt-3 font-heading text-3xl font-extrabold text-white sm:text-4xl">
              8-Stage Organic Processing &amp; Sterilization Pipeline
            </h2>
          </div>
          <p className="max-w-md text-sm text-cream/80">
            Click any stage to inspect how NutraGen safeguards chlorophyll, Withanolides, and
            EU/US organic compliance from farm to port.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {PROCESS_STEPS.map((step, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`flex flex-col items-start rounded-2xl border p-3 text-left transition ${
                  active
                    ? 'border-harvest bg-harvest text-forest-dark shadow-elevated'
                    : 'border-white/15 bg-white/5 text-cream/85 hover:bg-white/10'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-[11px] font-bold opacity-80">0{step.id}</span>
                  <step.icon className="h-4 w-4" />
                </div>
                <span className="mt-2 font-heading text-xs font-bold leading-snug">
                  {step.title}
                </span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="mt-8 grid items-center gap-8 overflow-hidden rounded-3xl border border-white/15 bg-white/5 p-6 backdrop-blur-sm lg:grid-cols-12 lg:p-8"
          >
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl">
                <SmartImage
                  src={current.image}
                  alt={current.alt}
                  className="h-64 w-full object-cover sm:h-72"
                />
              </div>
            </div>
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-harvest px-3.5 py-1 text-xs font-bold text-forest-dark">
                  Stage 0{current.id} of 08
                </span>
                <span className="rounded-full border border-leaf/40 bg-leaf/15 px-3.5 py-1 text-xs font-bold text-cream">
                  {current.metric}
                </span>
              </div>
              <h3 className="mt-4 font-heading text-2xl font-extrabold text-white sm:text-3xl">
                {current.title} — <span className="text-harvest">{current.short}</span>
              </h3>
              <p className="mt-3 text-base leading-relaxed text-cream/85">{current.details}</p>
              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {current.bullets.map((b) => (
                  <div
                    key={b}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-cream"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-leaf" />
                    <span>{b}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
