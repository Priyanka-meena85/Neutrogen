'use client';

import { useLocation } from '@/components/router-compat';
import { Award, ShieldCheck } from 'lucide-react';

/* Shared premium hero for inner pages (everything except Home).
   Deep emerald + champagne-gold finish, framed product visual on the right. */
const IMAGE_BY_ROUTE = [
  ['/process', '/images/moringa-powder.webp', 'Shade-dried organic Moringa leaf powder'],
  ['/quality', '/images/ashwagandha-powder.webp', 'Batch-tested organic Ashwagandha root powder'],
  ['/blog', '/images/safed-musli-powder.webp', 'Organic Safed Musli powder'],
  ['/contact', '/images/moringa-capsules.webp', 'NutraGen Moringa capsules'],
  ['/bulk-quote', '/images/nutragen-flyer.webp', 'NutraGen Agro organic product range'],
  ['/products', '/images/nutragen-flyer.webp', 'NutraGen Agro organic product range'],
];

export default function PageHero({ eyebrow, title, subtitle, stats = [], children, image, imageAlt }) {
  const { pathname } = useLocation();
  const match = IMAGE_BY_ROUTE.find(([route]) => pathname.startsWith(route));
  const src = image || (match ? match[1] : '/images/nutragen-flyer.webp');
  const alt = imageAlt || (match ? match[2] : 'NutraGen Agro organic products');

  return (
    <section className="bg-emerald-rich relative overflow-hidden text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '22px 22px' }}
      />
      <div aria-hidden="true" className="shimmer-line absolute inset-x-0 bottom-0 opacity-70" />

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            {eyebrow && (
              <span className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/50 bg-black/20 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F1D98A] backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-gold-gradient" />
                {eyebrow}
              </span>
            )}
            <h1 className="mt-4 font-heading text-3xl font-extrabold leading-[1.1] sm:text-5xl">{title}</h1>
            <div className="bg-gold-gradient mt-5 h-1 w-20 rounded-full" />
            {subtitle && <p className="mt-5 max-w-2xl text-sm leading-relaxed text-cream/85 sm:text-base">{subtitle}</p>}
            {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
          </div>

          <div className="hidden lg:col-span-5 lg:block">
            <div className="gold-frame relative rounded-[1.75rem] p-2 shadow-elevated">
              <div className="relative overflow-hidden rounded-[1.4rem] bg-cream">
                <img src={src} alt={alt} loading="eager" className="aspect-[4/3] w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/70 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-dark/85 px-3 py-1.5 text-[#F1D98A] backdrop-blur">
                    <Award className="h-3.5 w-3.5" /> Premium grade
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-cream/95 px-3 py-1.5 text-forest">
                    <ShieldCheck className="h-3.5 w-3.5 text-leaf" /> EtO-free • Batch COA
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {stats.length > 0 && (
          <dl className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s) => (
              <div
                key={s.label}
                className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur transition hover:bg-white/[0.12]"
              >
                <span aria-hidden="true" className="bg-gold-gradient absolute inset-x-0 top-0 h-0.5" />
                <dt className="text-[11px] font-bold uppercase tracking-wider text-cream/70">{s.label}</dt>
                <dd className="text-gold-gradient mt-1 font-heading text-2xl font-extrabold">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
