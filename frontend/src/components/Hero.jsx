import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Droplets,
  Leaf,
  Scale,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { useQuote } from '../context/QuoteContext';
import SmartImage from './SmartImage';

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
  const { t } = useQuote();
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
      className="bg-emerald-rich relative overflow-hidden text-white"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '24px 24px' }}
      />
      <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-harvest/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-harvest/20 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            {/* 1. What We Do */}
            <div className="inline-flex items-center gap-2 rounded-full border border-leaf/40 bg-leaf/15 px-4 py-1.5 text-xs font-semibold text-cream">
              <Sparkles className="h-3.5 w-3.5 text-harvest" />
              <span>{t('heroTagline')}</span>
            </div>

            <h1 className="mt-4 font-heading text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.2rem]">
              {t('heroTitlePrefix')}{' '}
              <span className="text-gold-gradient">{t('heroTitleHighlight')}</span>{' '}
              {t('heroTitleSuffix')}
            </h1>

            {/* 2. Why Us */}
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-cream/90 sm:text-lg">
              {t('heroSubtext')}
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {[
                { icon: Leaf, text: 'USDA & EU Organic Ready' },
                { icon: CheckCircle2, text: 'EtO-Free • Shade-Dried <42°C' },
                { icon: Award, text: 'Direct Factory Rates (25 kg to 20ft FCL)' },
              ].map((badge) => (
                <span
                  key={badge.text}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-cream"
                >
                  <badge.icon className="h-3.5 w-3.5 text-harvest" />
                  {badge.text}
                </span>
              ))}
            </div>

            {/* 3. Primary + secondary CTA */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => scrollTo('bulk-quote')}
                className="group inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-full bg-gold-gradient px-8 py-3.5 font-heading text-base font-extrabold text-forest-dark shadow-elevated ring-1 ring-white/30 transition hover:-translate-y-0.5 hover:brightness-110"
              >
                {t('ctaQuote')}
                <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
              </button>
              <Link
                to="/products"
                className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-full border border-[#D4AF37]/50 bg-white/5 px-7 py-3.5 font-heading text-base font-extrabold text-white backdrop-blur transition hover:bg-white/15"
              >
                Browse Catalogue
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/10 pt-5 text-xs font-semibold text-cream/80">
              {['Batch-wise COA', 'TRACES TC & Phytosanitary', 'DHL Sample Kits in 4–7 days', '4-hour response desk'].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-harvest" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-white shadow-elevated">
              <SmartImage
                src="/images/nutrogen-flyer.webp"
                alt="NutroGen Agro Organic Moringa Capsules, Moringa Leaf Powder, Ashwagandha Powder and Safed Musli Powder"
                eager
                width={960}
                height={600}
                className="aspect-[16/10] w-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/90 via-transparent to-transparent" />
              <div className="absolute bottom-14 right-3 z-10 flex items-center gap-2 rounded-2xl border border-harvest/60 bg-forest-dark/85 px-3 py-2 text-[11px] font-bold text-white shadow-elevated backdrop-blur">
                <Award className="h-4 w-4 text-harvest" />
                <span>
                  <span className="block text-harvest">Premium Grade</span>
                  Batch-tested • EtO-Free
                </span>
              </div>
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs">
                <span className="rounded-full bg-leaf px-3 py-1 font-bold text-white">
                  NutroGen Agro • From Farm to Wellness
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
                    Fresh Equiv.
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
          </div>
        </div>
      </div>
    </section>
  );
}
