'use client';

import { Link } from '@/components/router-compat';
import { ArrowRight, Calendar, Clock } from 'lucide-react';
import SmartImage from './SmartImage';

export default function BlogCard({ blog }) {
  const dateStr = new Date(blog.publishDate || blog.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-soft transition duration-300 hover:-translate-y-1.5 hover:shadow-elevated">
      <Link to={`/blog/${blog.slug}`} className="relative overflow-hidden">
        <SmartImage
          src={blog.coverImage}
          alt={blog.coverImageAlt || blog.title}
          className="h-52 w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <span className="absolute left-4 top-4 rounded-full bg-forest/90 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
          {blog.category}
        </span>
        {blog.type === 'Article' && (
          <span className="absolute right-4 top-4 rounded-full bg-harvest px-3 py-1 text-[11px] font-extrabold text-forest-dark backdrop-blur-sm">
            Article
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-4 text-xs font-medium text-charcoal-muted">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 text-leaf" />
            {dateStr}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-harvest" />
            {blog.readingTime || '5 min read'}
          </span>
        </div>

        <h3 className="mt-3 font-heading text-lg font-extrabold leading-snug text-forest transition group-hover:text-leaf">
          <Link to={`/blog/${blog.slug}`}>{blog.title}</Link>
        </h3>

        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-charcoal-muted">
          {blog.excerpt}
        </p>

        <div className="mt-auto pt-5">
          <Link
            to={`/blog/${blog.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-harvest transition group-hover:gap-2.5"
          >
            Read More
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
