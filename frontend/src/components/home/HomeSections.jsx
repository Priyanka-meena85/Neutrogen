import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  FlaskConical,
  Globe2,
  MessageSquareText,
  PackageCheck,
  Plane,
  ShieldCheck,
  Sprout,
} from 'lucide-react';
import { useQuote } from '../../context/QuoteContext';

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
  { target: 24, suffix: ' mo', label: 'Ambient shelf life' },
  { target: 40, suffix: '+', label: 'Organic & superfood SKUs' },
  { target: 500, suffix: '+', label: 'Global B2B buyers' },
  { target: 18, suffix: '+', label: 'Export destinations' },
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
            <span className="absolute right-4 top-4 font-heading text-3xl font-extrabold text-forest/10">0{i + 1}</span>
            <h3 className="mt-4 font-heading text-base font-extrabold text-forest">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const CERTS = [
  { icon: Sprout, title: 'NPOP / USDA NOP', text: 'Organic-audited contract farms' },
  { icon: Award, title: 'EU Organic ready', text: 'TRACES transaction certificates' },
  { icon: ShieldCheck, title: 'EtO-free', text: 'Validated steam sterilization' },
  { icon: BadgeCheck, title: 'Batch COA', text: 'HPLC • ICP-MS • microbiology' },
  { icon: Globe2, title: 'Export documents', text: 'Phytosanitary • COO • packing list' },
];

export function HomeCertifications() {
  return (
    <section className="bg-cream-warm/60 py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-center font-heading text-sm font-extrabold uppercase tracking-widest text-forest/70">Compliance you can audit</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CERTS.map((c) => (
            <li key={c.title} className="flex items-center gap-3 rounded-2xl border border-harvest/30 bg-white p-4 shadow-sm">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-harvest-light text-harvest-dark">
                <c.icon className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-extrabold text-forest">{c.title}</div>
                <div className="text-[11px] text-charcoal-muted">{c.text}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function HomeClosingCta() {
  const { setSampleModalOpen } = useQuote();
  return (
    <section className="px-4 py-14 sm:px-6 lg:px-8">
      <div className="bg-emerald-rich gold-frame relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] px-6 py-12 text-center text-white shadow-elevated sm:px-12">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-harvest/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-leaf/30 blur-3xl" />
        <span className="relative inline-block rounded-full border border-harvest/50 px-4 py-1 text-[11px] font-bold uppercase tracking-wider text-harvest">
          Ready when you are
        </span>
        <h2 className="relative mx-auto mt-4 max-w-3xl font-heading text-3xl font-extrabold sm:text-4xl">
          Source premium organic botanicals with a partner who ships on time
        </h2>
        <p className="relative mx-auto mt-3 max-w-2xl text-sm text-cream/85 sm:text-base">
          Get factory-direct pricing, batch-tested quality and complete export paperwork — start with a quote or a sample kit.
        </p>
        <div className="relative mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/bulk-quote"
            className="group inline-flex items-center gap-2 rounded-full bg-gold-gradient px-8 py-3.5 font-heading text-sm font-extrabold text-forest-dark shadow-elevated transition hover:-translate-y-0.5 hover:brightness-110"
          >
            Get an export quote
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </Link>
          <button
            type="button"
            onClick={() => setSampleModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-8 py-3.5 font-heading text-sm font-extrabold text-white transition hover:bg-white/15"
          >
            Order $99 sample kit
          </button>
        </div>
      </div>
    </section>
  );
}
