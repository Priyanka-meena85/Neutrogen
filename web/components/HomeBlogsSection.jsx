'use client';

import { useMemo, useState } from 'react';
import { Link } from '@/components/router-compat';
import { ArrowRight, BookOpen } from 'lucide-react';
import BlogCard from './BlogCard';

const CATEGORIES = [
  'All',
  'Organic Botanicals',
  'Export Guide',
  'Nutraceutical Business',
  'Storage & Quality',
];

export default function HomeBlogsSection({ blogs }) {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const visibleBlogs = useMemo(() => {
    const filtered =
      selectedCategory === 'All'
        ? blogs
        : blogs.filter((b) => b.category === selectedCategory);
    return filtered.slice(0, 3);
  }, [blogs, selectedCategory]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-light px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-leaf">
            <BookOpen className="h-3.5 w-3.5" />
            From Our Journal
          </span>
          <h2 className="mt-3 font-heading text-3xl font-extrabold text-forest sm:text-4xl">
            Insights That Help Your Business Grow
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-charcoal-muted sm:text-base">
            Practical guides on dehydrated foods, sourcing, storage, export &amp; food business
            growth.
          </p>
        </div>

        <Link
          to="/blog"
          className="inline-flex items-center gap-2 self-start rounded-full border border-forest/20 bg-white px-5 py-2.5 font-heading text-xs font-extrabold text-forest shadow-sm transition hover:border-leaf hover:text-leaf md:self-auto"
        >
          View All Blogs
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Category Filter Pills */}
      <div className="mt-7 flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              selectedCategory === cat
                ? 'bg-forest text-white shadow-soft'
                : 'border border-forest/15 bg-white text-charcoal hover:border-leaf'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Latest 3 Blog Cards */}
      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visibleBlogs.map((blog) => (
          <BlogCard key={blog._id || blog.slug} blog={blog} />
        ))}
      </div>
    </section>
  );
}
