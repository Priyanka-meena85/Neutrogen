import { useMemo, useState } from 'react';
import { ArrowUpDown, Layers, RotateCcw, Search } from 'lucide-react';
import ProductCard from './ProductCard';
import ProductModal from './ProductModal';
import { useQuote } from '../context/QuoteContext';
import { CATEGORIES } from '../lib/categories';

const FILTER_TABS = [
  'All',
  ...CATEGORIES.map((c) => c.name),
  'Powders',
  'Capsules',
  'Flakes',
  'Extract',
];

const APPLICATION_TABS = [
  'All Applications',
  'Capsules & Tablets',
  'Greens & Smoothies',
  'Herbal Teas',
  'Gummies & Functional Foods',
  'Clean-Label Culinary',
];

export default function ProductCatalog({ products = [], loading }) {
  const safeProducts = useMemo(() => (Array.isArray(products) ? products : []), [products]);
  const [activeTab, setActiveTab] = useState('All');
  const [activeApp, setActiveApp] = useState('All Applications');
  const [sortBy, setSortBy] = useState('featured');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const { addToBasket, t } = useQuote();

  const filteredProducts = useMemo(() => {
    const list = safeProducts.filter((p) => {
      if (!p) return false;
      const formLower = (p.form || '').toLowerCase();
      const nameLower = (p.name || '').toLowerCase();
      const matchesTab =
        activeTab === 'All' ||
        p.category === activeTab ||
        (activeTab === 'Powders' && formLower.includes('powder')) ||
        (activeTab === 'Capsules' &&
          (formLower.includes('caps') || nameLower.includes('caps'))) ||
        (activeTab === 'Flakes' && formLower.includes('flake')) ||
        (activeTab === 'Extract' && formLower.includes('extract'));

      const matchesApp =
        activeApp === 'All Applications' || (p.applications || []).includes(activeApp);

      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (p.name || '').toLowerCase().includes(q) ||
        (p.botanicalName || '').toLowerCase().includes(q) ||
        (p.activeCompounds || '').toLowerCase().includes(q) ||
        (p.shortDescription || '').toLowerCase().includes(q);

      return matchesTab && matchesApp && matchesSearch;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => Number(a.pricePerKg || 0) - Number(b.pricePerKg || 0));
    }
    if (sortBy === 'moq-asc') {
      return [...list].sort((a, b) => Number(a.moqKg || 0) - Number(b.moqKg || 0));
    }
    return list;
  }, [safeProducts, activeTab, activeApp, searchQuery, sortBy]);

  const resetAllFilters = () => {
    setActiveTab('All');
    setActiveApp('All Applications');
    setSearchQuery('');
    setSortBy('featured');
  };

  return (
    <section id="products" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <span className="inline-block rounded-full bg-harvest-light px-4 py-1 text-xs font-bold uppercase tracking-wider text-harvest-dark">
            {t('catalogBadge')}
          </span>
          <h2 className="mt-3 font-heading text-3xl font-extrabold text-forest sm:text-4xl">
            {t('catalogTitle')}
          </h2>
          <p className="mt-2 max-w-xl text-sm text-charcoal-muted sm:text-base">
            {t('catalogSub')}
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search moringa, ashwagandha, turmeric..."
            aria-label="Search organic botanicals and superfoods"
            className="w-full rounded-full border border-forest/15 bg-white py-3 pl-11 pr-4 text-sm font-medium text-charcoal shadow-sm outline-none transition focus:border-leaf"
          />
        </div>
      </div>

      {/* Category & Form Tabs */}
      <div className="mt-7 flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === tab
                ? 'bg-forest text-white shadow-soft'
                : 'border border-forest/15 bg-white text-charcoal hover:border-leaf hover:text-leaf'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Application-Based Discovery Filter */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">
          <Layers className="h-3.5 w-3.5 text-harvest" />
          By End-Use:
        </span>
        {APPLICATION_TABS.map((app) => (
          <button
            key={app}
            type="button"
            onClick={() => setActiveApp(app)}
            className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
              activeApp === app
                ? 'bg-harvest text-forest-dark'
                : 'bg-cream-warm text-forest hover:bg-harvest/15'
            }`}
          >
            {app}
          </button>
        ))}
      </div>

      {/* Results Summary & Sort Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest/10 bg-white/80 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 font-bold text-forest">
          <span>
            Showing <span className="text-harvest">{filteredProducts.length}</span> of{' '}
            {safeProducts.length} Export SKUs
          </span>
          {(activeTab !== 'All' || activeApp !== 'All Applications' || searchQuery) && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 text-[11px] font-bold text-forest hover:bg-harvest/15"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>

        <label className="inline-flex items-center gap-2 font-bold text-forest">
          <ArrowUpDown className="h-3.5 w-3.5 text-harvest" />
          <span>Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl border border-forest/15 bg-cream/60 px-2.5 py-1 text-xs font-bold text-forest outline-none"
          >
            <option value="featured">Featured Export Lineup</option>
            <option value="price-asc">Indicative FOB: Low to High</option>
            <option value="moq-asc">Lowest MOQ First</option>
          </select>
        </label>
      </div>

      {loading ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-80 animate-pulse rounded-3xl border border-forest/10 bg-white/70"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-forest/10 bg-white p-12 text-center">
          <p className="font-heading text-lg font-bold text-forest">No matching botanicals found</p>
          <p className="mt-1 text-sm text-charcoal-muted">
            Try resetting category or application filters.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-forest px-5 py-2 text-xs font-extrabold text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Show All {safeProducts.length} Products
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product._id || product.slug}
              product={product}
              onOpenModal={setSelectedProduct}
              onAddToQuote={addToBasket}
            />
          ))}
        </div>
      )}

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToQuote={addToBasket}
      />
    </section>
  );
}
