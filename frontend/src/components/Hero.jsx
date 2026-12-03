import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Droplets,
  Leaf,
  Package,
  Scale,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { useQuote } from '../context/QuoteContext';
import SmartImage from './SmartImage';

function AnimatedCounter({ target, suffix = '', label }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const duration = 1200;
    const stepMs = 20;
    const steps = Math.ceil(duration / stepMs);
    const inc = target / steps;

    const timer = setInterval(() => {
      start += inc;
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, stepMs);

    return () => clearInterval(timer);
  }, [target]);

  return (
    <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
      <div className="font-heading text-2xl font-extrabold text-white sm:text-3xl">
        {count}
        <span className="text-harvest">{suffix}</span>
      </div>
      <div className="mt-0.5 text-xs font-medium text-cream/85">{label}</div>
    </div>
  );
}

const YIELD_PRESETS = [
  {
    name: 'Moringa Powder',
    ratio: 8,
    waterPer100g: 420,
    servingsPer100g: 33,
    bioActive: '27g Plant Protein / 100g',
  },
  {
    name: 'Ashwagandha',
    ratio: 5,
    waterPer100g: 350,
    servingsPer100g: 35,
    bioActive: '> 2.5% Withanolides (HPLC)',
  },
  {
    name: 'Safed Musli',
    ratio: 5,
    waterPer100g: 340,
    servingsPer100g: 33,
    bioActive: '38%–42% Natural Saponins',
  },
  {
    name: 'Turmeric 5%+',
    ratio: 6,
    waterPer100g: 360,
    servingsPer100g: 30,
    bioActive: '5.5% Natural Curcumin',
  },
  {
    name: 'Beetroot Powder',
    ratio: 8,
    waterPer100g: 400,
    servingsPer100g: 20,
    bioActive: 'High Dietary Nitrates',
  },
];

export default function Hero() {
  const { t, setSampleModalOpen } = useQuote();
  const [grams, setGrams] = useState(100);
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);

  const preset = YIELD_PRESETS[selectedPresetIdx];
  const freshEquivalent = Math.round(grams * preset.ratio);
  const waterNeeded = Math.round((grams / 100) * preset.waterPer100g);
  const servings = Math.max(0, Math.round((grams / 100) * preset.servingsPer100g));

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-gradient-to-br from-forest via-forest-dark to-[#062219] text-white"
    >
      <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-leaf/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-harvest/20 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-leaf/40 bg-leaf/15 px-4 py-1.5 text-xs font-semibold text-cream">
              <Sparkles className="h-3.5 w-3.5 text-harvest" />
              <span>{t('heroTagline')}</span>
            </div>

            <h1 className="mt-5 font-heading text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.3rem]">
              {t('heroTitlePrefix')}{' '}
              <span className="text-harvest">{t('heroTitleHighlight')}</span>{' '}
              {t('heroTitleSuffix')}
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-cream/85 sm:text-lg">
              {t('heroSubtext')}
            </p>

            <div className="mt-6 flex flex-wrap gap-2.5">
              {[
                { icon: Leaf, text: 'USDA & EU Organic Ready' },
                { icon: CheckCircle2, text: 'EtO-Free • Steam Sterilized' },
                { icon: Award, text: 'FSSAI • HACCP • Heavy Metal Tested' },
              ].map((badge) => (
                <span
                  key={badge.text}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-cream backdrop-blur-sm"
                >
                  <badge.icon className="h-3.5 w-3.5 text-leaf" />
                  {badge.text}
                </span>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => scrollTo('products')}
                className="inline-flex items-center gap-2 rounded-full bg-harvest px-6 py-3.5 font-heading text-sm font-bold text-white shadow-elevated transition hover:-translate-y-0.5 hover:bg-harvest-dark"
              >
                {t('ctaExplore')}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollTo('bulk-quote')}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3.5 font-heading text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                {t('ctaQuote')}
              </button>
              <button
                type="button"
                onClick={() => setSampleModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border border-leaf/50 bg-leaf/20 px-5 py-3.5 font-heading text-xs font-extrabold text-cream transition hover:bg-leaf"
              >
                <Package className="h-4 w-4" />
                {t('ctaSampleKit')}
              </button>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <AnimatedCounter target={24} suffix="M" label="Botanical Shelf Life" />
              <AnimatedCounter target={40} suffix="+" label="Organic & Superfood SKUs" />
              <AnimatedCounter target={500} suffix="+" label="Global B2B Buyers" />
              <AnimatedCounter target={18} suffix="+" label="Export Destinations" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="space-y-5 lg:col-span-5"
          >
            <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-white shadow-elevated">
              <SmartImage
                src="/images/nutragen-flyer.jpg"
                alt="NutraGen Agro Organic Moringa Capsules, Moringa Leaf Powder, Ashwagandha Powder and Safed Musli Powder"
                eager
                className="h-64 w-full object-cover object-center sm:h-72"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/90 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs">
                <span className="rounded-full bg-leaf px-3 py-1 font-bold text-white">
                  NutraGen Agro • From Farm to Wellness
                </span>
                <span className="rounded-full bg-cream/95 px-3 py-1 font-bold text-forest">
                  Bulk &amp; 200g Retail
                </span>
              </div>
            </div>

            <div className="rounded-3xl border border-white/15 bg-cream p-5 text-charcoal shadow-elevated sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-leaf">
                    Live Botanical Tool
                  </span>
                  <h2 className="font-heading text-lg font-extrabold text-forest">
                    Fresh-to-Powder Yield Calculator
                  </h2>
                </div>
                <span className="rounded-full bg-harvest-light px-3 py-1 text-xs font-bold text-harvest-dark">
                  {grams}g Powder
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {YIELD_PRESETS.map((item, idx) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setSelectedPresetIdx(idx)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      idx === selectedPresetIdx
                        ? 'bg-forest text-white'
                        : 'bg-white text-charcoal-muted hover:bg-forest/10'
                    }`}
                  >
                    {item.name}
                  </button>
                ))}
              </div>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-charcoal-muted">
                  <span>Organic Powder / Flake Dose</span>
                  <span className="font-bold text-forest">{grams}g / 100g</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={grams}
                  onChange={(e) => setGrams(Number(e.target.value))}
                  aria-label="Organic powder weight in grams"
                  className="nz-slider w-full"
                />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-white p-3 shadow-sm">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-charcoal-muted">
                    <Scale className="h-3.5 w-3.5 text-leaf" />
                    Fresh Herb Equiv.
                  </div>
                  <div className="mt-1 font-heading text-base font-extrabold text-forest">
                    ~{freshEquivalent}g
                  </div>
                </div>
                <div className="rounded-2xl bg-white p-3 shadow-sm">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-charcoal-muted">
                    <Droplets className="h-3.5 w-3.5 text-harvest" />
                    Liquid Mix
                  </div>
                  <div className="mt-1 font-heading text-base font-extrabold text-forest">
                    {waterNeeded} ml
                  </div>
                </div>
                <div className="rounded-2xl bg-white p-3 shadow-sm">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-charcoal-muted">
                    <Utensils className="h-3.5 w-3.5 text-forest" />
                    3g Servings
                  </div>
                  <div className="mt-1 font-heading text-base font-extrabold text-forest">
                    {servings}
                  </div>
                </div>
              </div>

              <p className="mt-3 text-center text-xs font-semibold text-forest/85">
                {grams}g {preset.name} = ~{freshEquivalent}g Fresh Crop •{' '}
                <span className="text-leaf">{preset.bioActive}</span>
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
