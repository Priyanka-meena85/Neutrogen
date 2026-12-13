'use client';

import { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import ProductCard from './ProductCard';
import ProductModal from './ProductModal';
import { useQuote } from '@/context/QuoteContext';
import { CATEGORIES } from '@/lib/client/categories';

const CATEGORY_TABS = ['All', ...CATEGORIES.map((c) => c.name)];
const FORMS = ['Any form', 'Powders', 'Capsules', 'Flakes', 'Extract'];

const APPLICATION_TABS = [
  'All Applications',
  'Capsules & Tablets',
  'Greens & Smoothies',
  'Herbal Teas',
  'Gummies & Functional Foods',
  'Clean-Label Culinary',
];

const selectCls =
  'rounded-full border border-forest/15 bg-white px-3 py-2.5 text-xs font-bold text-forest outline-none focus:border-leaf';

export default function ProductCatalog({ products = [], loading }) {
  const safeProducts = useMemo(() => (Array.isArray(products) ? products : []), [products]);
  const [activeTab, setActiveTab] = useState('All');
  const [activeForm, setActiveForm] = useState('Any form');
  const [activeApp, setActiveApp] = useState('All Applications');
  const [sortBy, setSortBy] = useState('featured');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const { addToBasket } = useQuote();

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = safeProducts.filter((p) => {
      if (!p) return false;
      const formLower = (p.form || '').toLowerCase();
      const nameLower = (p.name || '').toLowerCase();
      const matchesTab = activeTab === 'All' || p.category === activeTab;
      const matchesForm =
        activeForm === 'Any form' ||
        (activeForm === 'Powders' && formLower.includes('powder')) ||
        (activeForm === 'Capsules' && (formLower.includes('caps') || nameLower.includes('caps'))) ||
        (activeForm === 'Flakes' && formLower.includes('flake')) ||
        (activeForm === 'Extract' && formLower.includes('extract'));
      const matchesApp = activeApp === 'All Applications' || (p.applications || []).includes(activeApp);
      const matchesSearch =
        !q ||
        nameLower.includes(q) ||
        (p.botanicalName || '').toLowerCase().includes(q) ||
        (p.activeCompounds || '').toLowerCase().includes(q) ||
        (p.shortDescription || '').toLowerCase().includes(q);
      return matchesTab && matchesForm && matchesApp && matchesSearch;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => Number(a.pricePerKg || 0) - Number(b.pricePerKg || 0));
    if (sortBy === 'moq-asc') return [...list].sort((a, b) => Number(a.moqKg || 0) - Number(b.moqKg || 0));
    return list;
  }, [safeProducts, activeTab, activeForm, activeApp, searchQuery, sortBy]);

  const isFiltered = activeTab !== 'All' || activeForm !== 'Any form' || activeApp !== 'All Applications' || searchQuery;

  const resetAllFilters = () => {
    setActiveTab('All');
    setActiveForm('Any form');
    setActiveApp('All Applications');
    setSearchQuery('');
    setSortBy('featured');
  };

  return (
    <section id="products" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="top-[76px] z-30 rounded-3xl border border-forest/10 bg-white/95 p-3 shadow-soft backdrop-blur sm:p-4 md:sticky">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search moringa, ashwagandha, turmeric..."
              aria-label="Search organic botanicals and superfoods"
              className="w-full rounded-full border border-forest/15 bg-cream/60 py-2.5 pl-11 pr-4 text-sm font-medium text-charcoal outline-none transition focus:border-leaf"
            />
          </div>
          <div className="grid grid-cols-3 gap-2 lg:flex">
            <select aria-label="Form" value={activeForm} onChange={(e) => setActiveForm(e.target.value)} className={selectCls}>
              {FORMS.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
            <select aria-label="End use" value={activeApp} onChange={(e) => setActiveApp(e.target.value)} className={selectCls}>
              {APPLICATION_TABS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
            <select aria-label="Sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)} className={selectCls}>
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="moq-asc">Lowest MOQ</option>
            </select>
          </div>
        </div>
        <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                activeTab === tab
                  ? 'bg-forest text-white shadow-soft'
                  : 'border border-forest/15 bg-white text-charcoal hover:border-leaf hover:text-leaf'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between text-xs font-bold text-forest">
        <span>
          Showing <span className="text-harvest-dark">{filteredProducts.length}</span> of {safeProducts.length} export SKUs
        </span>
        {isFiltered && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-forest ring-1 ring-forest/15 hover:bg-harvest/15"
          >
            <RotateCcw className="h-3 w-3" /> Reset filters
          </button>
        )}
      </div>

      {loading ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-80 animate-pulse rounded-3xl border border-forest/10 bg-white/70" />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-forest/10 bg-white p-12 text-center">
          <p className="font-heading text-lg font-bold text-forest">No matching botanicals found</p>
          <p className="mt-1 text-sm text-charcoal-muted">Try resetting category or application filters.</p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-forest px-5 py-2 text-xs font-extrabold text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Show all {safeProducts.length} products
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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

      <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} onAddToQuote={addToBasket} />
    </section>
  );
}
