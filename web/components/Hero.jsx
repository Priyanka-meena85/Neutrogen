'use client';

import { Link } from '@/components/router-compat';
import { ArrowRight, FlaskConical, Leaf, Rocket, Sprout, Ship } from 'lucide-react';
import { useQuote } from '@/context/QuoteContext';
import SmartImage from './SmartImage';

const PROMISES = [
  { icon: Sprout, text: 'Organic-audited contract farms' },
  { icon: FlaskConical, text: 'Batch COA with every order' },
  { icon: Ship, text: 'Export documents included' },
];

export default function Hero() {
  const { setSampleModalOpen } = useQuote();

  return (
    <section id="home" className="bg-emerald-rich relative overflow-hidden text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '24px 24px' }}
      />
      <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-harvest/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-leaf/25 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="nz-rise inline-flex items-center gap-2 rounded-full border border-harvest/50 bg-harvest/10 px-4 py-1.5 text-xs font-bold text-[#F1D98A]">
              <Rocket className="h-3.5 w-3.5" />
              <span className="uppercase tracking-wider">Now launching • Founding buyer programme open</span>
            </div>

            <h1 style={{ animationDelay: '0.12s' }} className="nz-rise mt-5 font-heading text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.6rem]">
              A new name in <span className="text-gold-gradient">organic botanicals</span>, built for brands that care where it comes from.
            </h1>

            <p style={{ animationDelay: '0.24s' }} className="nz-rise mt-5 max-w-2xl text-base leading-relaxed text-cream/90 sm:text-lg">
              NutraGen Agro Tech brings farm-traceable moringa, ashwagandha, turmeric, superfood powders, extracts, spices and teas straight from India to your formulation — fresh brand, clean-label standards, personal service.
            </p>

            <div style={{ animationDelay: '0.36s' }} className="nz-rise mt-7 flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => setSampleModalOpen(true)}
                  className="group inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-full bg-gold-gradient px-8 py-3.5 font-heading text-base font-extrabold text-forest-dark shadow-elevated ring-1 ring-white/30 transition hover:-translate-y-0.5 hover:brightness-110"
                >
                  Get a sample kit
                  <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
                </button>
                <span className="pl-1 text-xs font-semibold text-cream/70">New buyer? Trial 5 SKUs first</span>
              </div>
              <div className="flex flex-col gap-1.5">
                <Link
                  to="/bulk-quote"
                  className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-full border border-[#D4AF37]/50 bg-white/5 px-7 py-3.5 font-heading text-base font-extrabold text-white backdrop-blur transition hover:bg-white/15"
                >
                  Request a bulk quote
                </Link>
                <span className="pl-1 text-xs font-semibold text-cream/70">Know your spec? Get pricing direct</span>
              </div>
            </div>

            <ul style={{ animationDelay: '0.48s' }} className="nz-rise mt-9 grid gap-3 border-t border-white/10 pt-6 sm:grid-cols-3">
              {PROMISES.map((p) => (
                <li key={p.text} className="flex items-center gap-2.5 text-sm font-semibold text-cream/90">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#F1D98A] ring-1 ring-white/15">
                    <p.icon className="h-4 w-4" />
                  </span>
                  {p.text}
                </li>
              ))}
            </ul>
          </div>

          <div style={{ animationDelay: '0.3s' }} className="nz-rise relative mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
            <div className="relative aspect-[5/5.4] w-full">
              {/* Hero product: moringa */}
              <div className="gold-frame nz-float absolute left-0 top-[8%] w-[60%] overflow-hidden rounded-[2rem] bg-cream shadow-elevated">
                <SmartImage
                  src="/images/moringa-powder.webp"
                  alt="NutraGen Agro Moringa Leaf Powder pouch with a bowl of green powder"
                  eager
                  width={640}
                  height={800}
                  className="aspect-[4/5] w-full object-cover"
                />
                <span className="absolute inset-x-3 bottom-3 rounded-full bg-forest-dark/85 px-3 py-1.5 text-center text-[11px] font-bold text-[#F1D98A] backdrop-blur">
                  Moringa leaf powder
                </span>
              </div>
              {/* Secondary: ashwagandha */}
              <div style={{ animationDelay: '-2s' }} className="gold-frame nz-float absolute right-0 top-0 w-[38%] overflow-hidden rounded-3xl bg-cream shadow-elevated">
                <SmartImage src="/images/ashwagandha-powder.webp" alt="NutraGen Agro Ashwagandha Powder pouch with roots" width={400} height={400} className="aspect-square w-full object-cover" />
                <span className="absolute inset-x-2 bottom-2 rounded-full bg-forest-dark/85 px-2 py-1 text-center text-[10px] font-bold text-[#F1D98A] backdrop-blur">Ashwagandha</span>
              </div>
              {/* Secondary: safed musli */}
              <div style={{ animationDelay: '-4s' }} className="gold-frame nz-float absolute bottom-[4%] right-[4%] w-[44%] overflow-hidden rounded-3xl bg-cream shadow-elevated">
                <SmartImage src="/images/safed-musli-powder.webp" alt="NutraGen Agro Safed Musli Powder pouch with roots" width={440} height={440} className="aspect-square w-full object-cover" />
                <span className="absolute inset-x-2 bottom-2 rounded-full bg-forest-dark/85 px-2 py-1 text-center text-[10px] font-bold text-[#F1D98A] backdrop-blur">Safed Musli</span>
              </div>
              <div className="absolute bottom-[6%] left-[2%] inline-flex items-center gap-2 rounded-2xl border border-harvest/60 bg-forest-dark px-3.5 py-2.5 text-[11px] font-bold text-white shadow-elevated">
                <Leaf className="h-4 w-4 text-harvest" />
                <span>
                  <span className="block text-harvest">Launch collection 2026</span>
                  EtO-free • Shade-dried
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
