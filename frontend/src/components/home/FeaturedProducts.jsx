import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useQuote } from '../../context/QuoteContext';
import ProductCard from '../ProductCard';
import ProductModal from '../ProductModal';

/** A short, curated shelf — the full filterable catalogue lives on /products. */
export default function FeaturedProducts({ products = [], loading }) {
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

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {loading
          ? [0, 1, 2, 3].map((i) => <div key={i} className="h-80 animate-pulse rounded-3xl bg-forest/10" />)
          : featured.map((p) => <ProductCard key={p._id || p.slug} product={p} onOpenModal={setSelected} onAddToQuote={addToBasket} />)}
      </div>

      <ProductModal product={selected} onClose={() => setSelected(null)} onAddToQuote={addToBasket} />
    </section>
  );
}
