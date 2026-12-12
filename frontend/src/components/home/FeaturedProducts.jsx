import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, PackageSearch, RefreshCw, TriangleAlert } from 'lucide-react';
import { useQuote } from '../../context/QuoteContext';
import ProductCard from '../ProductCard';
import ProductModal from '../ProductModal';

/** A short, curated shelf — the full filterable catalogue lives on /products. */
export default function FeaturedProducts({ products = [], loading, error = false, onRetry }) {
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
        <div className="mt-8 flex flex-col items-center gap-3 rounded-3xl border border-dashed border-forest/20 bg-cream/60 px-6 py-14 text-center">
          <TriangleAlert className="h-8 w-8 text-harvest-dark" />
          <p className="font-heading text-base font-extrabold text-forest">Couldn't load featured products right now</p>
          <p className="max-w-md text-sm text-charcoal-muted">
            This is usually temporary. Try again, or browse the full catalogue directly — it loads independently of this section.
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-bold text-white transition hover:bg-forest-light"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try again
            </button>
            <Link to="/products" className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-5 py-2.5 text-xs font-bold text-forest transition hover:border-leaf">
              View full catalogue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      ) : featured.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-3xl border border-dashed border-forest/20 bg-cream/60 px-6 py-14 text-center">
          <PackageSearch className="h-8 w-8 text-leaf" />
          <p className="font-heading text-base font-extrabold text-forest">No featured products yet</p>
          <p className="max-w-md text-sm text-charcoal-muted">Our launch catalogue is being updated. Browse the full product range instead.</p>
          <Link to="/products" className="mt-1 inline-flex items-center gap-2 rounded-full bg-harvest px-5 py-2.5 text-xs font-bold text-forest-dark transition hover:bg-harvest-dark">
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
