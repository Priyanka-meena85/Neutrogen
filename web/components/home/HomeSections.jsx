'use client';

import { useEffect, useRef, useState } from 'react';
import { Link } from '@/components/router-compat';
import {
  ArrowRight,
  FlaskConical,
  Gift,
  Handshake,
  MessageSquareText,
  PackageCheck,
  Plane,
  Rocket,
  Tag,
  Users,
} from 'lucide-react';
import { useQuote } from '@/context/QuoteContext';
import { CATEGORIES, categoryIcon } from '@/lib/client/categories';

function useInView() {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen];
}

function Counter({ target, suffix = '', run }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run) return undefined;
    let raf;
    const start = performance.now();
    const dur = 1400;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      setN(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, target]);
  return (
    <>
      {n}
      <span className="text-harvest">{suffix}</span>
    </>
  );
}

const STATS = [
  { target: CATEGORIES.length, suffix: '', label: 'Ingredient categories' },
  { target: 24, suffix: '+', label: 'Launch SKUs' },
  { target: 10, suffix: ' kg', label: 'MOQ from' },
  { target: 4, suffix: ' hr', label: 'Export desk response' },
];

export function HomeStats() {
  const [ref, seen] = useInView();
  return (
    <section ref={ref} className="bg-forest-dark">
      <dl className="mx-auto grid max-w-7xl grid-cols-2 divide-white/10 px-4 py-8 sm:px-6 md:grid-cols-4 md:divide-x lg:px-8">
        {STATS.map((s) => (
          <div key={s.label} className="px-4 py-3 text-center">
            <dd className="font-heading text-4xl font-extrabold text-white">
              <Counter target={s.target} suffix={s.suffix} run={seen} />
            </dd>
            <dt className="mt-1 text-xs font-semibold uppercase tracking-wider text-cream/70">{s.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}

// Pick a distinct product photo per category so the tiles do not repeat the same picture.
function categoryImages(products) {
  const used = new Set();
  const out = {};
  for (const c of CATEGORIES) {
    const inCat = (products || []).filter((p) => p.category === c.name && p.image);
    const pick = inCat.find((p) => !used.has(p.image)) || inCat[0];
    if (pick) {
      used.add(pick.image);
      out[c.slug] = { src: pick.image, alt: pick.imageAlt || pick.name };
    }
  }
  return out;
}

export function HomeCategories({ products = [] }) {
  const images = categoryImages(products);
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-block rounded-full bg-harvest-light px-4 py-1 text-xs font-bold uppercase tracking-wider text-harvest-dark">The launch range</span>
        <h2 className="mt-3 font-heading text-3xl font-extrabold text-forest sm:text-4xl">Eight categories, one clean-label source</h2>
        <p className="mt-3 text-base text-charcoal-muted">Start with the ingredient family you formulate in — every category page has specs, MOQs and buyer FAQs.</p>
      </div>
      <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {CATEGORIES.map((c) => {
          const Icon = categoryIcon(c);
          const img = images[c.slug];
          return (
            <Link
              key={c.slug}
              to={`/category/${c.slug}`}
              className="group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-3xl bg-emerald-rich shadow-soft transition duration-500 hover:-translate-y-1.5 hover:shadow-elevated"
            >
              {img && (
                <img
                  src={img.src}
                  alt={c.name}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 -z-10 h-full w-full object-cover opacity-90 transition duration-700 group-hover:scale-110"
                />
              )}
              <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-dark via-forest-dark/55 to-transparent" />
              <span aria-hidden="true" className="bg-gold-gradient absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 transition duration-500 group-hover:scale-x-100" />
              <span className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-[#F1D98A] ring-1 ring-white/25 backdrop-blur">
                <Icon className="h-5 w-5" />
              </span>
              <div className="p-4 sm:p-5">
                <h3 className="font-heading text-base font-extrabold leading-tight text-white sm:text-lg">{c.name}</h3>
                <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-cream/80 sm:text-xs">{c.tagline}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#F1D98A] transition-all group-hover:gap-2">
                  Explore <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

const PERKS = [
  { icon: Gift, title: 'Launch sample kit', text: 'Evaluate up to 5 SKUs with batch COA, TDS and MSDS before you commit to a bulk order.' },
  { icon: Tag, title: 'Founding-buyer pricing', text: 'Early partners get locked introductory pricing on their first production orders.' },
  { icon: Users, title: 'Direct founder-level service', text: 'A small export desk that answers within 4 business hours — no ticket queues.' },
  { icon: Handshake, title: 'Co-develop your blend', text: 'Private-label, OEM packing and custom blends shaped around your brand.' },
];

export function HomeLaunch() {
  const { setSampleModalOpen } = useQuote();
  return (
    <section className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="bg-emerald-rich gold-frame nz-glow relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] px-6 py-12 text-white shadow-elevated sm:px-12">
        <div aria-hidden="true" className="nz-drift pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-harvest/20 blur-3xl" />
        <div aria-hidden="true" style={{ animationDelay: '-8s' }} className="nz-drift pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-leaf/25 blur-3xl" />
        <div className="relative grid items-center gap-10 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-harvest/50 px-4 py-1 text-[11px] font-bold uppercase tracking-wider text-[#F1D98A]">
              <Rocket className="h-3.5 w-3.5" /> Founding buyer programme
            </span>
            <h2 className="mt-4 font-heading text-3xl font-extrabold sm:text-4xl">Be one of our first partners</h2>
            <p className="mt-3 text-sm leading-relaxed text-cream/85 sm:text-base">
              We are just getting started — which means you get our full attention, flexible terms and a say in what we build next.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={() => setSampleModalOpen(true)} className="bg-gold-gradient nz-shine nz-pulse-ring relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full px-7 py-3 font-heading text-sm font-extrabold text-forest-dark shadow-elevated transition hover:-translate-y-0.5 hover:brightness-110">
                Request sample kit
              </button>
              <Link to="/contact" className="inline-flex items-center justify-center rounded-full border border-white/30 bg-white/5 px-7 py-3 font-heading text-sm font-extrabold text-white hover:bg-white/15">
                Talk to the export desk
              </Link>
            </div>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:col-span-3">
            {PERKS.map((p) => (
              <li key={p.title} className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-harvest/60 hover:bg-white/15">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#F1D98A] ring-1 ring-white/20">
                  <p.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3 font-heading text-sm font-extrabold">{p.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-cream/80">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  { icon: MessageSquareText, title: 'Share your brief', text: 'Tell us the botanical, grade, volume and destination. We reply with specs and pricing within 4 business hours.' },
  { icon: FlaskConical, title: 'Validate with samples', text: 'Order a 5-SKU R&D sample kit by DHL Express with batch COA, TDS and MSDS for your lab.' },
  { icon: PackageCheck, title: 'Approve & produce', text: 'Lock price, packing and private-label artwork. Production runs in shade-dried, EtO-free batches.' },
  { icon: Plane, title: 'Ship worldwide', text: 'FOB / CIF dispatch from Nhava Sheva with TRACES TC, phytosanitary and full export documentation.' },
];

export function HomeJourney() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-block rounded-full bg-harvest-light px-4 py-1 text-xs font-bold uppercase tracking-wider text-harvest-dark">
          From brief to container
        </span>
        <h2 className="mt-3 font-heading text-3xl font-extrabold text-forest sm:text-4xl">
          A sourcing journey built for importers
        </h2>
        <p className="mt-3 text-base text-charcoal-muted">Four predictable steps, one dedicated export desk, zero surprises on documents or timelines.</p>
      </div>
      <ol className="relative mt-12 grid gap-6 md:grid-cols-4">
        <div aria-hidden="true" className="absolute left-[12%] right-[12%] top-9 hidden h-px bg-gradient-to-r from-transparent via-harvest/60 to-transparent md:block" />
        {STEPS.map((s, i) => (
          <li key={s.title} className="relative rounded-3xl border border-forest/10 bg-white p-6 text-center shadow-soft transition hover:-translate-y-1 hover:shadow-elevated">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-forest text-harvest shadow-soft">
              <s.icon className="h-6 w-6" />
            </span>
            <span aria-hidden="true" className="absolute right-4 top-4 font-heading text-3xl font-extrabold text-forest/10">0{i + 1}</span>
            <h3 className="mt-4 font-heading text-base font-extrabold text-forest">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
