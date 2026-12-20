'use client';

import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from '@/components/router-compat';
import { marked } from 'marked';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Copy,
  ListTree,
  Share2,
  User,
} from 'lucide-react';
import { apiRequest } from '@/lib/client/api';
import SeoHead from '@/components/SeoHead';
import SmartImage from '@/components/SmartImage';
import BlogCard from '@/components/BlogCard';
import Footer from '@/components/Footer';
import { Reveal } from '@/components/motion';

function slugHeading(text) {
  return String(text)
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

export default function BlogDetailPage() {
  const { slug } = useParams();
  const [blog, setBlog] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [readProgress, setReadProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total > 0) {
        setReadProgress(Math.min(100, Math.round((window.scrollY / total) * 100)));
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setLoading(true);
    apiRequest(`/api/blogs/${encodeURIComponent(slug)}`)
      .then((res) => {
        setBlog(res.blog);
        setRelated(res.related || []);
        setError('');
      })
      .catch((err) => setError(err.message || 'Article not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  const { htmlContent, toc } = useMemo(() => {
    if (!blog?.content) return { htmlContent: '', toc: [] };

    const headings = [];
    const renderer = new marked.Renderer();
    renderer.heading = ({ text, depth }) => {
      const id = slugHeading(text);
      if (depth === 2 || depth === 3) {
        headings.push({ id, text: text.replace(/<[^>]*>/g, ''), depth });
      }
      return `<h${depth} id="${id}">${text}</h${depth}>`;
    };

    const rawHtml = marked.parse(blog.content, { renderer, gfm: true, breaks: false });
    // Defense-in-depth strip of script tags on client render
    const safeHtml = String(rawHtml).replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
    return { htmlContent: safeHtml, toc: headings };
  }, [blog]);

  const articleSchema = useMemo(() => {
    if (!blog) return null;
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: blog.metaTitle || blog.title,
        description: blog.metaDescription || blog.excerpt,
        image: blog.ogImage || blog.coverImage,
        author: {
          '@type': 'Person',
          name: blog.author || 'NutraGen Agro Research Team',
        },
        publisher: {
          '@type': 'Organization',
          name: 'NutraGen Agro Tech',
        },
        datePublished: blog.publishDate || blog.createdAt,
        dateModified: blog.updatedAt || blog.publishDate,
        mainEntityOfPage: `${siteUrl}/blog/${blog.slug}`,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Journal', item: `${siteUrl}/blog` },
          {
            '@type': 'ListItem',
            position: 3,
            name: blog.title,
            item: `${siteUrl}/blog/${blog.slug}`,
          },
        ],
      },
    ];
  }, [blog]);

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center text-sm font-semibold text-forest">
        Loading article...
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-heading text-3xl font-extrabold text-forest">Article Not Found</h1>
        <p className="mt-2 text-sm text-charcoal-muted">{error}</p>
        <Link
          to="/blog"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to NutraGen Journal
        </Link>
      </div>
    );
  }

  const dateStr = new Date(blog.publishDate || blog.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <main>
      <div
        className="fixed left-0 top-0 z-50 h-1 bg-harvest transition-all duration-150"
        style={{ width: `${readProgress}%` }}
      />
      <SeoHead
        title={blog.metaTitle || `${blog.title} | NutraGen Journal`}
        description={blog.metaDescription || blog.excerpt}
        canonical={blog.canonicalUrl}
        ogType="article"
        ogImage={blog.ogImage || blog.coverImage}
        schema={articleSchema}
      />

      <article className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-leaf hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to NutraGen Journal
        </Link>

        {/* Header */}
        <header className="mt-5 max-w-4xl">
          <span className="inline-block rounded-full bg-harvest-light px-3.5 py-1 text-xs font-extrabold text-harvest-dark">
            {blog.category}
          </span>
          <h1 className="mt-3 font-heading text-3xl font-extrabold leading-tight text-forest sm:text-4xl lg:text-[2.6rem]">
            {blog.title}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-5 text-xs font-medium text-charcoal-muted">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-4 w-4 text-forest" />
              {blog.author}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-leaf" />
              {dateStr}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-harvest" />
              {blog.readingTime}
            </span>
          </div>
        </header>

        {/* Cover Image */}
        <div className="mt-8 overflow-hidden rounded-3xl shadow-elevated">
          <SmartImage
            src={blog.coverImage}
            alt={blog.coverImageAlt || blog.title}
            eager
            className="h-64 w-full object-cover sm:h-[420px]"
          />
        </div>

        {/* Content + Sidebar TOC */}
        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          {/* TOC & Share Sidebar */}
          <aside className="lg:col-span-4 lg:order-2">
            <div className="sticky top-24 space-y-6">
              {toc.length > 0 && (
                <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
                  <div className="flex items-center gap-2 font-heading text-sm font-extrabold text-forest">
                    <ListTree className="h-4 w-4 text-harvest" />
                    Table of Contents
                  </div>
                  <ul className="mt-3 space-y-2 text-xs">
                    {toc.map((item) => (
                      <li key={item.id} className={item.depth === 3 ? 'pl-3' : ''}>
                        <a
                          href={`#${item.id}`}
                          className="block font-medium text-charcoal-muted transition hover:text-leaf"
                        >
                          {item.text}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Share Box */}
              <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
                <div className="flex items-center gap-2 font-heading text-sm font-extrabold text-forest">
                  <Share2 className="h-4 w-4 text-leaf" />
                  Share This Guide
                </div>
                <div className="mt-3 flex flex-col gap-2">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${blog.title} - ${currentUrl}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl bg-[#25D366]/15 px-4 py-2.5 text-center text-xs font-bold text-[#128C7E] transition hover:bg-[#25D366]/25"
                  >
                    Share on WhatsApp
                  </a>
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(currentUrl)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl bg-[#0A66C2]/10 px-4 py-2.5 text-center text-xs font-bold text-[#0A66C2] transition hover:bg-[#0A66C2]/20"
                  >
                    Share on LinkedIn
                  </a>
                  <button
                    type="button"
                    onClick={copyLink}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-forest/15 px-4 py-2.5 text-xs font-bold text-forest transition hover:bg-cream"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-leaf" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Link Copied!' : 'Copy Article Link'}
                  </button>
                </div>
              </div>
            </div>
          </aside>

          {/* Article Prose */}
          <div className="lg:col-span-8 lg:order-1">
            <div
              className="prose prose-lg max-w-none rounded-3xl border border-forest/10 bg-white p-6 shadow-soft prose-headings:font-heading prose-headings:text-forest prose-a:text-leaf prose-strong:text-forest prose-table:text-sm sm:p-10"
              dangerouslySetInnerHTML={{ __html: htmlContent }}
            />

            {/* Tags */}
            {(blog.tags || []).length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {blog.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-forest/15 bg-white px-3.5 py-1 text-xs font-semibold text-forest"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* End CTA Box */}
            <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-3xl bg-gradient-to-r from-forest to-forest-dark p-7 text-white shadow-elevated sm:flex-row sm:items-center">
              <div>
                <h2 className="font-heading text-xl font-extrabold text-white">
                  Want Bulk Pricing for This Product?
                </h2>
                <p className="mt-1 text-xs text-cream/80">
                  Calculate GST, freight, and fresh-produce savings or request a lab sample kit.
                </p>
              </div>
              <Link
                to="/#bulk-quote"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-harvest px-6 py-3 font-heading text-xs font-extrabold text-forest-dark transition hover:bg-harvest-dark hover:text-white"
              >
                Get Quote
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Related 3 Blogs */}
        {related.length > 0 && (
          <section className="mt-16 border-t border-forest/10 pt-12">
            <h2 className="font-heading text-2xl font-extrabold text-forest">Related Insights</h2>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {related.slice(0, 3).map((rel, i) => (
                <Reveal key={rel._id || rel.slug} delay={i * 0.08}>
                  <BlogCard blog={rel} />
                </Reveal>
              ))}
            </div>
          </section>
        )}
      </article>

      <Footer latestBlogs={related} />
    </main>
  );
}
