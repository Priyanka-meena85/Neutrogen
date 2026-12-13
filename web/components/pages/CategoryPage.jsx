'use client';

import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from '@/components/router-compat';
import { ArrowRight, CheckCircle2, ChevronDown } from 'lucide-react';
import { apiRequest } from '@/lib/client/api';
import { CATEGORIES, CATEGORY_BY_SLUG, categoryIcon, productsInCategory } from '@/lib/client/categories';
import { useQuote } from '@/context/QuoteContext';
import SeoHead from '@/components/SeoHead';
import PageHero from '@/components/PageHero';
import ProductCard from '@/components/ProductCard';
import ProductModal from '@/components/ProductModal';
import Footer from '@/components/Footer';
import { Reveal } from '@/components/motion';

export default function CategoryPage() {
  const { slug } = useParams();
  const cat = CATEGORY_BY_SLUG[slug];
  const { siteConfig, addToBasket } = useQuote();
  const [products, setProducts] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState('All');
  const [sort, setSort] = useState('featured');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setForm('All');
    Promise.all([
      apiRequest('/api/products').catch(() => ({ products: [] })),
      apiRequest('/api/blogs?limit=3').catch(() => ({ blogs: [] })),
    ]).then(([p, b]) => {
      setProducts(p.products || []);
      setBlogs(b.blogs || []);
      setLoading(false);
    });
  }, [slug]);

  const items = useMemo(() => (cat ? productsInCategory(products, cat) : []), [products, cat]);
  const forms = useMemo(() => ['All', ...new Set(items.map((p) => p.form).filter(Boolean))], [items]);

  const list = useMemo(() => {
    const filtered = form === 'All' ? items : items.filter((p) => p.form === form);
    const sorted = [...filtered];
    if (sort === 'price-asc') sorted.sort((a, b) => a.pricePerKg - b.pricePerKg);
    if (sort === 'price-desc') sorted.sort((a, b) => b.pricePerKg - a.pricePerKg);
    if (sort === 'moq') sorted.sort((a, b) => a.moqKg - b.moqKg);
    if (sort === 'featured') sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    return sorted;
  }, [items, form, sort]);

  const schemas = useMemo(() => {
    if (!cat) return [];
    const origin = process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '');
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: cat.name,
        description: cat.metaDescription,
        url: `${origin}/category/${cat.slug}`,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: cat.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ];
  }, [cat]);

  if (!cat) return <Navigate to="/categories" replace />;
  const Icon = categoryIcon(cat);
  const minMoq = items.length ? Math.min(...items.map((p) => p.moqKg)) : null;

  return (
    <main>
      <SeoHead title={cat.metaTitle} description={cat.metaDescription} ogImage={siteConfig.defaultOgImage} schema={schemas} />
      <PageHero
        eyebrow={`Category • ${cat.name}`}
        title={cat.tagline}
        subtitle={cat.description}
        stats={[
          { label: 'SKUs in category', value: loading ? '…' : items.length },
          { label: 'MOQ from', value: minMoq ? `${minMoq} kg` : '10 kg' },
          { label: 'Forms', value: forms.length > 1 ? forms.length - 1 : 1 },
          { label: 'Documents', value: 'COA • TDS' },
        ]}
      >
        <Link to="/bulk-quote" className="bg-gold-gradient inline-flex items-center gap-2 rounded-full px-6 py-3 font-heading text-sm font-extrabold text-forest-dark shadow-elevated hover:brightness-110">
          Get bulk pricing <ArrowRight className="h-4 w-4" />
        </Link>
        <Link to="/categories" className="inline-flex items-center rounded-full border border-[#D4AF37]/50 bg-white/5 px-6 py-3 font-heading text-sm font-extrabold text-white hover:bg-white/15">
          All categories
        </Link>
      </PageHero>

      {/* Category switcher */}
      <nav aria-label="Product categories" className="sticky top-[88px] z-30 border-b border-forest/10 bg-cream/95 backdrop-blur lg:top-[108px]">
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-3 sm:px-6 lg:px-8">
          {CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              to={`/category/${c.slug}`}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                c.slug === cat.slug ? 'bg-forest text-white shadow-soft' : 'border border-forest/15 bg-white text-forest hover:border-harvest hover:text-harvest-dark'
              }`}
            >
              {c.name}
            </Link>
          ))}
        </div>
      </nav>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {cat.benefits.map((b) => (
            <li key={b} className="flex items-center gap-3 rounded-2xl border border-harvest/30 bg-white p-4 text-sm font-bold text-forest shadow-sm">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-harvest-light text-harvest-dark">
                <Icon className="h-4 w-4" />
              </span>
              {b}
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-2xl font-extrabold text-forest">
            {cat.name} <span className="text-harvest-dark">({list.length})</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {forms.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setForm(f)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${form === f ? 'bg-forest text-white' : 'border border-forest/15 bg-white text-forest'}`}
              >
                {f}
              </button>
            ))}
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products" className="rounded-xl border border-forest/15 bg-white px-3 py-2 text-xs font-bold text-forest outline-none">
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="moq">Lowest MOQ</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-80 animate-pulse rounded-3xl bg-forest/10" />
            ))}
          </div>
        ) : list.length ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((p, i) => (
              <Reveal key={p._id || p.slug} delay={(i % 4) * 0.06}>
                <ProductCard product={p} onOpenModal={setSelected} onAddToQuote={addToBasket} />
              </Reveal>
            ))}
          </div>
        ) : (
          <p className="mt-8 rounded-2xl bg-forest/5 p-8 text-center text-sm font-semibold text-charcoal-muted">
            No products in this view yet. <Link to="/contact" className="font-extrabold text-harvest-dark underline">Ask the export desk</Link> about custom sourcing.
          </p>
        )}
      </section>

      <Reveal>
      <section className="mx-auto max-w-4xl px-4 pb-14 sm:px-6">
        <h2 className="text-center font-heading text-2xl font-extrabold text-forest">{cat.name}: buyer questions</h2>
        <div className="mt-6 space-y-3">
          {cat.faqs.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-forest/10 bg-white p-5 shadow-sm open:shadow-soft">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-heading text-sm font-extrabold text-forest">
                {f.q}
                <ChevronDown className="h-4 w-4 shrink-0 text-harvest transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 flex gap-2 text-sm leading-relaxed text-charcoal-muted">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </section>
      </Reveal>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <h2 className="font-heading text-xl font-extrabold text-forest">Explore other categories</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.filter((c) => c.slug !== cat.slug)
            .slice(0, 4)
            .map((c, i) => {
              const I = categoryIcon(c);
              return (
                <Reveal key={c.slug} delay={i * 0.06}>
                  <Link to={`/category/${c.slug}`} className="group flex items-center gap-3 rounded-2xl border border-forest/10 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-soft">
                    <span className="bg-emerald-rich flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#F1D98A]">
                      <I className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-sm font-extrabold text-forest">{c.name}</span>
                      <span className="block text-[11px] text-charcoal-muted">{c.tagline}</span>
                    </span>
                  </Link>
                </Reveal>
              );
            })}
        </div>
      </section>

      <ProductModal product={selected} onClose={() => setSelected(null)} onAddToQuote={addToBasket} />
      <Footer latestBlogs={blogs} />
    </main>
  );
}
