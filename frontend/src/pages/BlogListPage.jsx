import { useEffect, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useQuote } from '../context/QuoteContext';
import SeoHead from '../components/SeoHead';
import BlogCard from '../components/BlogCard';
import Footer from '../components/Footer';

const CATEGORIES = [
  'All',
  'Organic Botanicals',
  'Export Guide',
  'Nutraceutical Business',
  'Storage & Quality',
];

export default function BlogListPage() {
  const { siteConfig } = useQuote();
  const [blogs, setBlogs] = useState([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      category,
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
  }, [category, search, sort, page]);

  return (
    <main>
      <SeoHead
        title="Neutrazine Journal — Learn, Source & Grow | Dehydrated Foods B2B Blog"
        description="Practical guides on dehydrated vegetables, fruit powders, commercial kitchen savings, storage SOPs, and Indian agro exports."
        ogImage={siteConfig.defaultOgImage}
      />

      {/* Blog Hero */}
      <section className="bg-gradient-to-br from-forest to-forest-dark py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-1 text-xs font-bold uppercase tracking-wider text-harvest">
            <BookOpen className="h-3.5 w-3.5" />
            B2B Knowledge Hub
          </span>
          <h1 className="mt-4 font-heading text-3xl font-extrabold sm:text-5xl">
            Neutrazine Journal — Learn, Source &amp; Grow
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-cream/85 sm:text-base">
            Actionable guides for hotel chefs, spice manufacturers, food processors, and global
            agro importers.
          </p>
        </div>
      </section>

      {/* Filters & Grid */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-forest/10 bg-white p-5 shadow-soft lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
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
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {blogs.map((blog) => (
              <BlogCard key={blog._id || blog.slug} blog={blog} />
            ))}
          </div>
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
