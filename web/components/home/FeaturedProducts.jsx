'use client';

import { useState } from 'react';
import { Link } from '@/components/router-compat';
import { ArrowRight, PackageSearch } from 'lucide-react';
import { useQuote } from '@/context/QuoteContext';
import ProductCard from '../ProductCard';
import ProductModal from '../ProductModal';
import SmartImage from '../SmartImage';

// Static hero SKUs shown if the live catalogue fetch fails, so the homepage never shows a
// bare error dialog in its main product showcase. Intentionally minimal (no live price/MOQ,
// which could go stale) — just enough to keep browsing moving toward the real product pages.
const FALLBACK_FEATURED = [
  {
    slug: 'nutragen-moringa-capsules',
    name: 'Moringa Capsules',
    botanicalName: 'Moringa oleifera',
    image: '/images/moringa-capsules.webp',
    shortDescription: '60-count vegan HPMC capsules filled with 100% shade-dried organic Moringa leaf powder.',
  },
  {
    slug: 'organic-moringa-leaf-powder',
    name: 'Organic Moringa Leaf Powder',
    botanicalName: 'Moringa oleifera',
    image: '/images/moringa-powder.webp',
    shortDescription: 'Vibrant emerald-green shade-dried Moringa leaf powder, 100–120 mesh.',
  },
  {
    slug: 'organic-ashwagandha-root-powder',
    name: 'Organic Ashwagandha Powder',
    botanicalName: 'Withania somnifera',
    image: '/images/ashwagandha-powder.webp',
    shortDescription: 'Pure, leaf-free Nagori root powder standardized for Withanolides.',
  },
  {
    slug: 'organic-safed-musli-powder',
    name: 'Organic Safed Musli Powder',
    botanicalName: 'Chlorophytum borivilianum',
    image: '/images/safed-musli-powder.webp',
    shortDescription: 'Pure peeled-root Safed Musli powder rich in natural saponins.',
  },
];

/** A short, curated shelf — the full filterable catalogue lives on /products. */
export default function FeaturedProducts({ products = [], loading, error = false }) {
  const { addToBasket } = useQuote();
  const [selected, setSelected] = useState(null);
  const featured = [...products].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 4);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-harvest-light px-4 py-1 text-xs font-bold uppercase tracking-wider text-harvest-dark">Featured</span>
          <h2 className="mt-3 font-heading text-3xl font-extrabold text-forest sm:text-4xl">Start with our hero ingredients</h2>
        </div>
        <Link to="/products" className="inline-flex items-center gap-2 text-sm font-extrabold text-forest transition hover:gap-3 hover:text-leaf">
          View full catalogue <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true" aria-label="Loading featured products">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-80 animate-pulse rounded-3xl bg-forest/10" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FALLBACK_FEATURED.map((p) => (
            <Link
              key={p.slug}
              to={`/products/${p.slug}`}
              className="group flex flex-col overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-soft transition hover:-translate-y-1.5 hover:shadow-elevated"
            >
              <SmartImage src={p.image} alt={p.name} className="h-48 w-full object-cover transition duration-500 group-hover:scale-105" />
              <div className="flex flex-1 flex-col p-5">
                <span className="font-heading text-lg font-extrabold leading-snug text-forest group-hover:text-leaf">{p.name}</span>
                <span className="mt-0.5 text-[11px] italic font-medium text-leaf">{p.botanicalName}</span>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-charcoal-muted">{p.shortDescription}</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-bold text-forest group-hover:text-harvest-dark">
                  View specifications <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : featured.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-3xl border border-dashed border-forest/20 bg-cream/60 px-6 py-14 text-center">
          <PackageSearch className="h-8 w-8 text-leaf" />
          <p className="font-heading text-base font-extrabold text-forest">No featured products yet</p>
          <p className="max-w-md text-sm text-charcoal-muted">Our launch catalogue is being updated. Browse the full product range instead.</p>
          <Link to="/products" className="mt-1 inline-flex items-center gap-2 rounded-full bg-harvest px-5 py-2.5 text-xs font-bold text-forest-dark transition hover:bg-harvest-dark hover:text-white">
            View full catalogue <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p._id || p.slug} product={p} onOpenModal={setSelected} onAddToQuote={addToBasket} />
          ))}
        </div>
      )}

      <ProductModal product={selected} onClose={() => setSelected(null)} onAddToQuote={addToBasket} />
    </section>
  );
}
