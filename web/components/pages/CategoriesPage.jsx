'use client';

import { useEffect, useMemo, useState } from 'react';
import { Link } from '@/components/router-compat';
import { ArrowRight, Boxes, Globe2, Search } from 'lucide-react';
import { apiRequest } from '@/lib/client/api';
import { CATEGORIES, categoryIcon, productsInCategory } from '@/lib/client/categories';
import { useQuote } from '@/context/QuoteContext';
import SeoHead from '@/components/SeoHead';
import PageHero from '@/components/PageHero';
import Footer from '@/components/Footer';
import { Reveal } from '@/components/motion';

export default function CategoriesPage() {
  const { siteConfig } = useQuote();
  const [products, setProducts] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    apiRequest('/api/products')
      .then((r) => setProducts(r.products || []))
      .catch(() => {});
    apiRequest('/api/blogs?limit=3')
      .then((r) => setBlogs(r.blogs || []))
      .catch(() => {});
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CATEGORIES;
    return CATEGORIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.tagline.toLowerCase().includes(q) ||
        productsInCategory(products, c).some((p) => p.name.toLowerCase().includes(q))
    );
  }, [query, products]);

  const schema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'NutraGen Agro Tech product categories',
      itemListElement: CATEGORIES.map((c, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: c.name,
        url: `${process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')}/category/${c.slug}`,
      })),
    }),
    []
  );

  return (
    <main>
      <SeoHead
        title="Product Categories — Botanicals, Extracts, Spices, Teas & Seeds | NutraGen"
        description="Browse all organic ingredient categories: botanicals, superfoods, herbal extracts, spices, herbal teas, seeds and more."
        ogImage={siteConfig.defaultOgImage}
        schema={schema}
      />
      <PageHero
        eyebrow="Shop by category"
        title="Eight ingredient categories. One export-ready partner."
        subtitle="From adaptogenic botanicals and standardized extracts to spices, teas and seeds — explore each category, compare SKUs and request bulk pricing."
        stats={[
          { label: 'Categories', value: CATEGORIES.length },
          { label: 'Export SKUs', value: products.length ? `${products.length}+` : '24+' },
          { label: 'MOQ from', value: '10 kg' },
          { label: 'Export to', value: 'USA • EU • GCC' },
        ]}
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-2xl font-extrabold text-forest">All categories</h2>
          <label className="flex items-center gap-2 rounded-full border border-forest/15 bg-white px-4 py-2.5 text-sm shadow-sm">
            <Search className="h-4 w-4 text-charcoal-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search category or product…"
              aria-label="Search categories"
              className="w-56 bg-transparent outline-none"
            />
          </label>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((cat, i) => {
            const Icon = categoryIcon(cat);
            const items = productsInCategory(products, cat);
            return (
              <Reveal key={cat.slug} delay={(i % 4) * 0.08}>
              <Link
                to={`/category/${cat.slug}`}
                className="group flex flex-col overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-soft transition duration-300 hover:-translate-y-1.5 hover:shadow-elevated"
              >
                <div className="bg-emerald-rich relative isolate flex h-44 items-end justify-between overflow-hidden p-5 text-white">
                  {items[0]?.image && (
                    <img
                      src={items[0].image}
                      alt={cat.name}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 -z-10 h-full w-full object-cover opacity-90 transition duration-700 group-hover:scale-110"
                    />
                  )}
                  <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-dark/90 via-forest-dark/30 to-transparent" />
                  <span aria-hidden="true" className="bg-gold-gradient absolute inset-x-0 top-0 h-0.5" />
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-[#F1D98A] ring-1 ring-white/25 backdrop-blur">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-forest-dark/80 px-3 py-1 text-[11px] font-bold text-[#F1D98A] backdrop-blur">
                    {items.length || '—'} SKUs
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-heading text-base font-extrabold text-forest">{cat.name}</h3>
                  <p className="mt-1 text-xs font-semibold text-harvest-dark">{cat.tagline}</p>
                  <p className="mt-2 line-clamp-3 text-sm text-charcoal-muted">{cat.description}</p>
                  <div className="mt-auto flex items-center justify-between pt-4 text-xs font-bold text-forest">
                    <span className="inline-flex items-center gap-1.5">
                      <Boxes className="h-4 w-4 text-harvest" />
                      MOQ from {items.length ? Math.min(...items.map((p) => Number(p.moqKg) || 0).filter(Boolean)) || 10 : 10} kg
                    </span>
                    <span className="inline-flex items-center gap-1 text-leaf transition group-hover:gap-2">
                      Explore <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
              </Reveal>
            );
          })}
        </div>
        {visible.length === 0 && (
          <p className="mt-10 rounded-2xl bg-forest/5 p-6 text-center text-sm font-semibold text-charcoal-muted">
            No category matches &ldquo;{query}&rdquo;. Try a different keyword.
          </p>
        )}
      </section>

      <section className="px-4 pb-16 sm:px-6 lg:px-8">
        <Reveal y={40}>
          <div className="bg-emerald-rich gold-frame mx-auto flex max-w-7xl flex-col items-center gap-4 rounded-[2rem] px-6 py-10 text-center text-white sm:px-12">
            <Globe2 className="h-8 w-8 text-[#F1D98A]" />
            <h2 className="font-heading text-2xl font-extrabold sm:text-3xl">Can&rsquo;t find the ingredient you need?</h2>
            <p className="max-w-2xl text-sm text-cream/85">
              We source and standardize custom botanicals on request. Tell the export desk your specification and target price.
            </p>
            <Link
              to="/contact"
              className="bg-gold-gradient inline-flex items-center gap-2 rounded-full px-8 py-3 font-heading text-sm font-extrabold text-forest-dark shadow-elevated hover:brightness-110"
            >
              Request a custom sourcing quote <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>
      </section>
      <Footer latestBlogs={blogs} />
    </main>
  );
}
