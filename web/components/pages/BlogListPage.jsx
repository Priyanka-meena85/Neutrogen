'use client';

import { useEffect, useState } from 'react';
import { Link } from '@/components/router-compat';
import { ArrowRight, Clock, Search } from 'lucide-react';
import { apiRequest } from '@/lib/client/api';
import { useQuote } from '@/context/QuoteContext';
import SeoHead from '@/components/SeoHead';
import BlogCard from '@/components/BlogCard';
import PageHero from '@/components/PageHero';
import SmartImage from '@/components/SmartImage';
import Footer from '@/components/Footer';
import { Reveal } from '@/components/motion';

const FALLBACK_CATEGORIES = [
  'Organic Botanicals',
  'Export Guide',
  'Nutraceutical Business',
  'Storage & Quality',
];

export default function BlogListPage() {
  const { siteConfig } = useQuote();
  const [blogs, setBlogs] = useState([]);
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [category, setCategory] = useState('All');
  const [type, setType] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/api/blog-categories')
      .then((res) => res.categories?.length && setCategories(res.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      category,
      type,
      search,
      sort,
      page: String(page),
      limit: '6',
    });
    apiRequest(`/api/blogs?${params.toString()}`)
      .then((res) => {
        setBlogs(res.blogs || []);
        setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch(() => setBlogs([]))
      .finally(() => setLoading(false));
  }, [category, type, search, sort, page]);

  return (
    <main>
      <SeoHead
        title="NutraGen Journal — Learn, Source & Grow | Dehydrated Foods B2B Blog"
        description="Practical guides on dehydrated vegetables, fruit powders, commercial kitchen savings, storage SOPs, and Indian agro exports."
        ogImage={siteConfig.defaultOgImage}
      />

      <PageHero
        eyebrow="B2B Knowledge Hub"
        title="NutraGen Journal — Learn, Source & Grow"
        subtitle="Actionable guides for hotel chefs, spice manufacturers, food processors, and global agro importers."
        stats={[
          { label: 'Articles', value: pagination.total || '6+' },
          { label: 'Topics', value: categories.length || '4' },
          { label: 'Audience', value: 'Importers & brands' },
          { label: 'Updated', value: 'Regularly' },
        ]}
      />

      {/* Filters & Grid */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">Show:</span>
          {['All', 'Blog', 'Article'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setType(t);
                setPage(1);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                type === t ? 'bg-harvest text-forest-dark' : 'border border-forest/15 bg-white text-forest hover:bg-forest/5'
              }`}
            >
              {t === 'All' ? 'All posts' : `${t}s`}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-col justify-between gap-4 rounded-3xl border border-forest/10 bg-white p-5 shadow-soft lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-2">
            {['All', ...categories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  category === cat
                    ? 'bg-forest text-white'
                    : 'bg-cream text-charcoal hover:bg-forest/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search articles..."
                aria-label="Search blog articles"
                className="w-full rounded-full border border-forest/15 bg-cream/60 py-2.5 pl-10 pr-4 text-xs font-medium outline-none focus:border-leaf"
              />
            </div>

            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort blogs"
              className="rounded-full border border-forest/15 bg-cream/60 px-4 py-2.5 text-xs font-bold text-forest outline-none"
            >
              <option value="newest">Sort: Newest</option>
              <option value="most_read">Sort: Most Read</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-80 animate-pulse rounded-3xl bg-white" />
            ))}
          </div>
        ) : blogs.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-forest/10 bg-white p-12 text-center">
            <p className="font-heading text-lg font-bold text-forest">No articles found</p>
            <p className="mt-1 text-sm text-charcoal-muted">
              Try a different category or search keyword.
            </p>
          </div>
        ) : (
          <>
          {category === 'All' && !search && page === 1 && blogs[0] && (
            <Reveal>
            <Link
              to={`/blog/${blogs[0].slug}`}
              className="group mt-8 grid overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-soft transition hover:shadow-elevated md:grid-cols-2"
            >
              <SmartImage
                src={blogs[0].coverImage}
                alt={blogs[0].coverImageAlt || blogs[0].title}
                className="h-60 w-full object-cover transition duration-500 group-hover:scale-105 md:h-full"
              />
              <div className="flex flex-col justify-center p-7 sm:p-10">
                <span className="w-fit rounded-full bg-harvest-light px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-harvest-dark">
                  Featured &bull; {blogs[0].category}
                </span>
                <h2 className="mt-3 font-heading text-2xl font-extrabold leading-snug text-forest sm:text-3xl">
                  {blogs[0].title}
                </h2>
                {blogs[0].excerpt && <p className="mt-3 line-clamp-3 text-sm text-charcoal-muted">{blogs[0].excerpt}</p>}
                <div className="mt-5 flex items-center gap-4 text-xs font-bold text-forest">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-harvest" />
                    {blogs[0].readingTime || '5 min read'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-leaf">
                    Read article <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            </Link>
            </Reveal>
          )}
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {(category === 'All' && !search && page === 1 ? blogs.slice(1) : blogs).map((blog, i) => (
              <Reveal key={blog._id || blog.slug} delay={(i % 3) * 0.08}>
                <BlogCard blog={blog} />
              </Reveal>
            ))}
          </div>
          </>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-2">
            {Array.from({ length: pagination.totalPages }).map((_, idx) => {
              const p = idx + 1;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`h-10 w-10 rounded-full text-xs font-extrabold transition ${
                    p === pagination.page
                      ? 'bg-forest text-white'
                      : 'border border-forest/15 bg-white text-forest hover:bg-forest/10'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        )}
      </section>

      <Footer latestBlogs={blogs} />
    </main>
  );
}
