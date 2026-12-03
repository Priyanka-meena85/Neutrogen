import { Link } from 'react-router-dom';
import { ArrowRight, Award, FlaskConical, Leaf, Rocket, Sprout, Ship } from 'lucide-react';
import { useQuote } from '../context/QuoteContext';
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
            <div className="inline-flex items-center gap-2 rounded-full border border-harvest/50 bg-harvest/10 px-4 py-1.5 text-xs font-bold text-[#F1D98A]">
              <Rocket className="h-3.5 w-3.5" />
              <span className="uppercase tracking-wider">Now launching • Founding buyer programme open</span>
            </div>

            <h1 className="mt-5 font-heading text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.6rem]">
              A new name in <span className="text-gold-gradient">organic botanicals</span>, built for brands that care where it comes from.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-cream/90 sm:text-lg">
              NutroGen Agro by Neutrazine Agrotec brings farm-traceable moringa, ashwagandha, turmeric, superfood powders, extracts, spices and teas straight from India to your formulation — fresh brand, clean-label standards, personal service.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setSampleModalOpen(true)}
                className="group inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-full bg-gold-gradient px-8 py-3.5 font-heading text-base font-extrabold text-forest-dark shadow-elevated ring-1 ring-white/30 transition hover:-translate-y-0.5 hover:brightness-110"
              >
                Request a launch sample kit
                <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
              </button>
              <Link
                to="/categories"
                className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-full border border-[#D4AF37]/50 bg-white/5 px-7 py-3.5 font-heading text-base font-extrabold text-white backdrop-blur transition hover:bg-white/15"
              >
                Explore categories
              </Link>
            </div>

            <ul className="mt-9 grid gap-3 border-t border-white/10 pt-6 sm:grid-cols-3">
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

          <div className="relative lg:col-span-5">
            <div className="gold-frame relative overflow-hidden rounded-[2rem] bg-white shadow-elevated">
              <SmartImage
                src="/images/nutrogen-flyer.webp"
                alt="NutroGen Agro Organic Moringa Capsules, Moringa Leaf Powder, Ashwagandha Powder and Safed Musli Powder"
                eager
                width={960}
                height={600}
                className="aspect-[4/5] w-full object-cover object-center sm:aspect-[16/12] lg:aspect-[4/5]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/85 via-transparent to-transparent" />
              <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-forest-dark/85 px-3 py-1.5 text-[11px] font-bold text-[#F1D98A] ring-1 ring-harvest/50 backdrop-blur">
                <Leaf className="h-3.5 w-3.5" /> Launch collection 2026
              </div>
              <div className="absolute inset-x-4 bottom-4 grid grid-cols-3 gap-2 text-center">
                {[
                  ['8', 'Categories'],
                  ['24', 'Export SKUs'],
                  ['10 kg', 'MOQ from'],
                ].map(([v, l]) => (
                  <div key={l} className="rounded-2xl bg-forest-dark/80 px-2 py-2.5 ring-1 ring-white/15 backdrop-blur">
                    <div className="font-heading text-lg font-extrabold text-[#F1D98A]">{v}</div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-cream/80">{l}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -bottom-5 -left-3 hidden items-center gap-2 rounded-2xl border border-harvest/60 bg-forest-dark px-4 py-3 text-xs font-bold text-white shadow-elevated sm:flex">
              <Award className="h-5 w-5 text-harvest" />
              <span>
                <span className="block text-harvest">Premium grade</span>
                EtO-free • Shade-dried
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
