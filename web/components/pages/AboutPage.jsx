'use client';

import { useEffect, useState } from 'react';
import { Link } from '@/components/router-compat';
import { ArrowRight, Factory, FlaskConical, Handshake, Leaf, MapPin, ShieldCheck, Sprout, Truck } from 'lucide-react';
import { apiRequest } from '@/lib/client/api';
import { useQuote } from '@/context/QuoteContext';
import SeoHead from '@/components/SeoHead';
import PageHero from '@/components/PageHero';
import { RegistrationsStrip } from '@/components/TrustDocs';
import Footer from '@/components/Footer';
import { Reveal } from '@/components/motion';

const VALUES = [
  { icon: Sprout, title: 'Farm-first sourcing', text: 'Contract organic farms and traceable harvest lots so every batch can be tied back to its origin.' },
  { icon: FlaskConical, title: 'Lab-verified quality', text: 'HPLC, ICP-MS and microbiology testing with a batch COA before any dispatch.' },
  { icon: ShieldCheck, title: 'Clean processing', text: 'Shade-drying below 42°C and EtO-free steam sterilization — no irradiation, no chemical fumigation.' },
  { icon: Handshake, title: 'Partnership mindset', text: 'A dedicated export desk, transparent pricing and flexible private-label and OEM packing.' },
];

const STEPS = [
  ['Source', 'Organic-audited contract farms'],
  ['Dry', 'Shade-dried below 42°C'],
  ['Sterilize', 'EtO-free steam treatment'],
  ['Mill & test', 'Mesh-specific milling, batch COA'],
  ['Ship', 'FOB / CIF with full export documents'],
];

export default function AboutPage() {
  const { siteConfig } = useQuote();
  const [blogs, setBlogs] = useState([]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    apiRequest('/api/blogs?limit=3')
      .then((r) => setBlogs(r.blogs || []))
      .catch(() => {});
  }, []);

  return (
    <main>
      <SeoHead
        title="About NutraGen Agro Tech — Organic Botanical Manufacturer & Exporter"
        description="Learn about our farm-to-export process, facilities, quality commitments and the team behind NutraGen Agro."
        ogImage={siteConfig.defaultOgImage}
      />
      <PageHero
        eyebrow="About us"
        title="From organic farms in India to formulators worldwide"
        subtitle="NutraGen Agro Tech Private Limited manufactures and exports certified-organic botanical powders, extracts, spices, teas and superfoods for supplement, food and beverage brands."
        stats={[
          { label: 'Brand promise', value: 'Preserving Nature' },
          { label: 'Plant', value: 'Pali, Rajasthan' },
          { label: 'Office', value: 'Ahmedabad' },
          { label: 'Response', value: '< 4 hours' },
        ]}
      >
        <Link to="/contact" className="bg-gold-gradient inline-flex items-center gap-2 rounded-full px-6 py-3 font-heading text-sm font-extrabold text-forest-dark shadow-elevated hover:brightness-110">
          Talk to our export desk <ArrowRight className="h-4 w-4" />
        </Link>
      </PageHero>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-harvest-light px-4 py-1 text-xs font-bold uppercase tracking-wider text-harvest-dark">What we stand for</span>
          <h2 className="mt-3 font-heading text-3xl font-extrabold text-forest">Quality you can trace, partners you can rely on</h2>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v, i) => (
            <Reveal key={v.title} delay={i * 0.08}>
              <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-soft transition hover:-translate-y-1 hover:shadow-elevated">
                <span className="bg-emerald-rich flex h-12 w-12 items-center justify-center rounded-2xl text-[#F1D98A]">
                  <v.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 font-heading text-base font-extrabold text-forest">{v.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">{v.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <Reveal><RegistrationsStrip /></Reveal>

      <section className="bg-cream-warm/60 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center font-heading text-2xl font-extrabold text-forest">Our farm-to-export flow</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-5">
            {STEPS.map(([t, d], i) => (
              <Reveal key={t} delay={i * 0.08}>
                <li className="relative rounded-2xl border border-harvest/30 bg-white p-5 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-soft">
                  <span className="bg-gold-gradient mx-auto flex h-9 w-9 items-center justify-center rounded-full font-heading text-sm font-extrabold text-forest-dark">{i + 1}</span>
                  <div className="mt-3 font-heading text-sm font-extrabold text-forest">{t}</div>
                  <div className="mt-1 text-xs text-charcoal-muted">{d}</div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8">
        <Reveal>
          <div className="rounded-3xl border border-forest/10 bg-white p-7 shadow-soft">
            <h3 className="flex items-center gap-2 font-heading text-lg font-extrabold text-forest"><Factory className="h-5 w-5 text-harvest" /> Manufacturing unit</h3>
            <p className="mt-3 flex gap-2 text-sm text-charcoal-muted"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />{siteConfig.manufacturingAddress}</p>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="rounded-3xl border border-forest/10 bg-white p-7 shadow-soft">
            <h3 className="flex items-center gap-2 font-heading text-lg font-extrabold text-forest"><Truck className="h-5 w-5 text-harvest" /> Corporate office</h3>
            <p className="mt-3 flex gap-2 text-sm text-charcoal-muted"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />{siteConfig.corporateAddress}</p>
          </div>
        </Reveal>
      </section>

      <section className="px-4 pb-16 sm:px-6 lg:px-8">
        <Reveal y={40}>
          <div className="bg-emerald-rich gold-frame mx-auto flex max-w-7xl flex-col items-center gap-4 rounded-[2rem] px-6 py-10 text-center text-white sm:px-12">
            <Leaf className="h-8 w-8 text-[#F1D98A]" />
            <h2 className="font-heading text-2xl font-extrabold sm:text-3xl">Start with a sample kit or a quote</h2>
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/categories" className="bg-gold-gradient rounded-full px-7 py-3 font-heading text-sm font-extrabold text-forest-dark hover:brightness-110">Browse categories</Link>
              <Link to="/bulk-quote" className="rounded-full border border-[#D4AF37]/50 px-7 py-3 font-heading text-sm font-extrabold text-white hover:bg-white/10">Get export quote</Link>
            </div>
          </div>
        </Reveal>
      </section>
      <Footer latestBlogs={blogs} />
    </main>
  );
}
