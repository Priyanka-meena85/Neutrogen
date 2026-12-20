'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  ImagePlus,
  Save,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { apiRequest } from '@/lib/client/api';

function toSlug(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

const DEFAULT_CATEGORIES = ['Organic Botanicals', 'Export Guide', 'Nutraceutical Business', 'Storage & Quality'];

export default function BlogSeoEditor({ initialBlog, token, categories, onSaved, onCancel }) {
  const isEditing = Boolean(initialBlog?._id);
  const categoryOptions = categories?.length ? categories : DEFAULT_CATEGORIES;
  const [form, setForm] = useState({
    title: initialBlog?.title || '',
    slug: initialBlog?.slug || '',
    type: initialBlog?.type || 'Blog',
    category: initialBlog?.category || categoryOptions[0],
    coverImage:
      initialBlog?.coverImage ||
      'https://images.unsplash.com/photo-1557844352-761f2565b576?auto=format&fit=crop&w=1200&q=80',
    coverImageAlt: initialBlog?.coverImageAlt || '',
    excerpt: initialBlog?.excerpt || '',
    content: initialBlog?.content || '## Key Industry Overview\n\nWrite your B2B article here...',
    tagsText: (initialBlog?.tags || []).join(', '),
    author: initialBlog?.author || 'NutraGen Agro Research Team',
    status: initialBlog?.status || 'Draft',
    scheduleDate: initialBlog?.scheduleDate ? initialBlog.scheduleDate.slice(0, 16) : '',
    metaTitle: initialBlog?.metaTitle || '',
    metaDescription: initialBlog?.metaDescription || '',
    focusKeyword: initialBlog?.focusKeyword || '',
    canonicalUrl: initialBlog?.canonicalUrl || '',
    ogImage: initialBlog?.ogImage || '',
  });

  const [slugTouched, setSlugTouched] = useState(isEditing);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleTitleChange = (val) => {
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: slugTouched ? prev.slug : toSlug(val),
    }));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiRequest('/api/admin/upload', {
        method: 'POST',
        body: fd,
        token,
        isFormData: true,
      });
      setForm((prev) => ({ ...prev, coverImage: res.url, ogImage: prev.ogImage || res.url }));
    } catch (err) {
      setError(err.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const insertSnippet = (snippet) => {
    setForm((prev) => ({ ...prev, content: `${prev.content}\n${snippet}` }));
  };

  // SEO Score Evaluation
  const effectiveMetaTitle = form.metaTitle || form.title;
  const effectiveMetaDesc = form.metaDescription || form.excerpt;
  const effectiveCanonical =
    form.canonicalUrl ||
    `${(process.env.NEXT_PUBLIC_SITE_URL || 'https://nutragenagro.com').replace(/\/$/, '')}/blog/${form.slug || 'article-slug'}`;

  const seoAudit = useMemo(() => {
    const titleLen = effectiveMetaTitle.length;
    const descLen = effectiveMetaDesc.length;
    const kw = form.focusKeyword.trim().toLowerCase();

    const titleIdeal = titleLen >= 50 && titleLen <= 60;
    const descIdeal = descLen >= 150 && descLen <= 160;
    const kwInTitle = kw ? effectiveMetaTitle.toLowerCase().includes(kw) : false;
    const hasAlt = form.coverImageAlt.trim().length >= 5;

    let score = 0;
    if (titleIdeal) score += 30;
    else if (titleLen >= 35 && titleLen <= 70) score += 15;

    if (descIdeal) score += 30;
    else if (descLen >= 110 && descLen <= 175) score += 15;

    if (kwInTitle) score += 25;
    if (hasAlt) score += 15;

    const status = score >= 80 ? 'Green' : score >= 50 ? 'Yellow' : 'Red';
    return { score, status, titleLen, descLen, titleIdeal, descIdeal, kwInTitle, hasAlt };
  }, [effectiveMetaTitle, effectiveMetaDesc, form.focusKeyword, form.coverImageAlt]);

  const handleSave = async (publishOverride) => {
    setSaving(true);
    setError('');
    try {
      const payload = {
        title: form.title,
        slug: form.slug || toSlug(form.title),
        type: form.type,
        category: form.category,
        coverImage: form.coverImage,
        coverImageAlt: form.coverImageAlt || form.title,
        excerpt: form.excerpt,
        content: form.content,
        tags: form.tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        author: form.author,
        status: publishOverride || form.status,
        scheduleDate: form.scheduleDate ? new Date(form.scheduleDate).toISOString() : null,
        metaTitle: form.metaTitle,
        metaDescription: form.metaDescription,
        focusKeyword: form.focusKeyword,
        canonicalUrl: form.canonicalUrl,
        ogImage: form.ogImage || form.coverImage,
      };

      const res = isEditing
        ? await apiRequest(`/api/admin/blogs/${initialBlog._id}`, {
            method: 'PUT',
            body: payload,
            token,
          })
        : await apiRequest('/api/admin/blogs', {
            method: 'POST',
            body: payload,
            token,
          });

      onSaved(res.blog);
    } catch (err) {
      setError(err.message || 'Failed to save blog post');
    } finally {
      setSaving(false);
    }
  };

  const badgeColors = {
    Green: 'bg-forest text-white',
    Yellow: 'bg-harvest text-forest-dark',
    Red: 'bg-red-600 text-white',
  };

  return (
    <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-soft sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-forest/10 pb-4">
        <div>
          <h3 className="font-heading text-xl font-extrabold text-forest">
            {isEditing ? 'Edit Blog & SEO Metadata' : 'Create New SEO Blog Article'}
          </h3>
          <p className="text-xs text-charcoal-muted">
            Auto-calculates reading time, sitemap.xml entry, JSON-LD Article schema, and Google SERP preview.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 rounded-full border border-forest/15 px-4 py-2 text-xs font-bold text-forest hover:bg-cream"
        >
          <X className="h-4 w-4" />
          Back to List
        </button>
      </div>

      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-red-50 p-3.5 text-xs font-semibold text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Main Content Editor */}
        <div className="space-y-4 lg:col-span-7">
          <div>
            <label className="text-xs font-bold text-forest">Article Title *</label>
            <input
              value={form.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Dehydrated Onion Flakes vs Fresh Onion..."
              className="mt-1 w-full rounded-2xl border border-forest/15 bg-cream/40 px-4 py-2.5 text-sm font-semibold outline-none focus:border-leaf"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-forest">URL Slug (Clean SEO URL) *</label>
              <input
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm({ ...form, slug: toSlug(e.target.value) });
                }}
                placeholder="dehydrated-onion-flakes-vs-fresh"
                className="mt-1 w-full rounded-2xl border border-forest/15 bg-cream/40 px-4 py-2.5 text-xs font-mono outline-none focus:border-leaf"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-forest">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full rounded-2xl border border-forest/15 bg-cream/40 px-4 py-2.5 text-xs font-bold text-forest outline-none"
              >
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-forest">Content type *</label>
            <div className="mt-1 flex gap-2">
              {['Blog', 'Article'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm({ ...form, type: t })}
                  className={`rounded-2xl px-4 py-2 text-xs font-extrabold ${form.type === t ? 'bg-forest text-white' : 'border border-forest/15 bg-cream/40 text-forest'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Cover Image URL + File Upload */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-forest">Cover Image URL or Upload *</label>
              <div className="mt-1 flex gap-2">
                <input
                  value={form.coverImage}
                  onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full rounded-2xl border border-forest/15 bg-cream/40 px-3 py-2 text-xs outline-none focus:border-leaf"
                />
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-2xl bg-forest px-3 py-2 text-xs font-bold text-white hover:bg-forest-light">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? '...' : 'Upload'}
                  <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                </label>
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-forest">Image Alt Text (Required for SEO) *</label>
              <input
                value={form.coverImageAlt}
                onChange={(e) => setForm({ ...form, coverImageAlt: e.target.value })}
                placeholder="Descriptive alt text for Google Images"
                className="mt-1 w-full rounded-2xl border border-forest/15 bg-cream/40 px-4 py-2 text-xs outline-none focus:border-leaf"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-forest">Short Excerpt *</label>
            <textarea
              rows={2}
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              placeholder="2-3 sentence summary shown on cards..."
              className="mt-1 w-full rounded-2xl border border-forest/15 bg-cream/40 px-4 py-2.5 text-xs outline-none focus:border-leaf"
            />
          </div>

          {/* Markdown Content Editor */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-forest">Article Content (Markdown / Rich Structure) *</label>
              <div className="flex gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => insertSnippet('\n## New Section Heading\n')}
                  className="rounded-lg bg-cream px-2 py-1 font-bold text-forest hover:bg-forest/10"
                >
                  + H2
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('\n### Subheading\n')}
                  className="rounded-lg bg-cream px-2 py-1 font-bold text-forest hover:bg-forest/10"
                >
                  + H3
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('\n- Key bullet point\n- Second bullet point\n')}
                  className="rounded-lg bg-cream px-2 py-1 font-bold text-forest hover:bg-forest/10"
                >
                  + List
                </button>
              </div>
            </div>
            <textarea
              rows={12}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="mt-1 w-full rounded-2xl border border-forest/15 bg-cream/30 p-4 font-mono text-xs leading-relaxed outline-none focus:border-leaf"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-bold text-forest">Author</label>
              <input
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                className="mt-1 w-full rounded-2xl border border-forest/15 bg-cream/40 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-forest">Tags (comma separated)</label>
              <input
                value={form.tagsText}
                onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                placeholder="Onion Flakes, Export, HoReCa"
                className="mt-1 w-full rounded-2xl border border-forest/15 bg-cream/40 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-forest">Schedule Publish (optional)</label>
              <input
                type="datetime-local"
                value={form.scheduleDate}
                onChange={(e) => setForm({ ...form, scheduleDate: e.target.value })}
                className="mt-1 w-full rounded-2xl border border-forest/15 bg-cream/40 px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Per-Blog SEO Settings + Google Search Preview + SEO Score */}
        <div className="space-y-5 lg:col-span-5">
          {/* SEO Score Card */}
          <div className="rounded-3xl border border-forest/15 bg-cream/70 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-heading text-sm font-extrabold text-forest">
                <Sparkles className="h-4 w-4 text-harvest" />
                Live SEO Score
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${badgeColors[seoAudit.status]}`}>
                {seoAudit.status} ({seoAudit.score}/100)
              </span>
            </div>

            <ul className="mt-3 space-y-1.5 text-xs">
              <li className="flex items-center gap-2">
                <CheckCircle2 className={`h-3.5 w-3.5 ${seoAudit.titleIdeal ? 'text-leaf' : 'text-charcoal-muted/40'}`} />
                <span>Meta Title 50–60 chars ({seoAudit.titleLen} chars)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className={`h-3.5 w-3.5 ${seoAudit.descIdeal ? 'text-leaf' : 'text-charcoal-muted/40'}`} />
                <span>Meta Description 150–160 chars ({seoAudit.descLen} chars)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className={`h-3.5 w-3.5 ${seoAudit.kwInTitle ? 'text-leaf' : 'text-charcoal-muted/40'}`} />
                <span>Focus Keyword appears in Meta Title</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className={`h-3.5 w-3.5 ${seoAudit.hasAlt ? 'text-leaf' : 'text-charcoal-muted/40'}`} />
                <span>Cover Image Alt Text populated</span>
              </li>
            </ul>
          </div>

          {/* Live Google Search Snippet Preview */}
          <div className="rounded-3xl border border-forest/15 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">
              <Globe className="h-3.5 w-3.5 text-leaf" />
              Google Search Live Preview
            </div>
            <div className="mt-3 space-y-1 rounded-2xl border border-forest/10 bg-white p-4">
              <div className="truncate text-xs text-[#202124]">{effectiveCanonical}</div>
              <div className="line-clamp-1 font-sans text-base font-medium text-[#1a0dab]">
                {effectiveMetaTitle || 'Your SEO Meta Title Preview Appears Here'}
              </div>
              <div className="line-clamp-2 text-xs leading-relaxed text-[#4d5156]">
                {effectiveMetaDesc || 'Your 150–160 character Google search meta description will preview live as you type.'}
              </div>
            </div>
          </div>

          {/* Per-Blog SEO Fields */}
          <div className="space-y-3.5 rounded-3xl border border-forest/15 bg-cream/40 p-5">
            <h4 className="font-heading text-sm font-extrabold text-forest">SEO &amp; Social Meta</h4>

            <div>
              <div className="flex justify-between text-xs font-bold text-forest">
                <label>Meta Title</label>
                <span className={seoAudit.titleIdeal ? 'text-leaf' : 'text-harvest'}>
                  {form.metaTitle.length} / 60 ideal
                </span>
              </div>
              <input
                value={form.metaTitle}
                onChange={(e) => setForm({ ...form, metaTitle: e.target.value })}
                placeholder="50–60 chars ideal for Google SERP"
                className="mt-1 w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2 text-xs outline-none focus:border-leaf"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-forest">
                <label>Meta Description</label>
                <span className={seoAudit.descIdeal ? 'text-leaf' : 'text-harvest'}>
                  {form.metaDescription.length} / 160 ideal
                </span>
              </div>
              <textarea
                rows={3}
                value={form.metaDescription}
                onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
                placeholder="150–160 chars ideal for click-through rate"
                className="mt-1 w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2 text-xs outline-none focus:border-leaf"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-forest">Focus Keyword</label>
              <input
                value={form.focusKeyword}
                onChange={(e) => setForm({ ...form, focusKeyword: e.target.value })}
                placeholder="e.g. dehydrated onion flakes"
                className="mt-1 w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2 text-xs outline-none focus:border-leaf"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-forest">Canonical URL (optional)</label>
              <input
                value={form.canonicalUrl}
                onChange={(e) => setForm({ ...form, canonicalUrl: e.target.value })}
                placeholder="Auto-generated if empty"
                className="mt-1 w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2 text-xs outline-none focus:border-leaf"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-forest">
                <ImagePlus className="h-3.5 w-3.5 text-harvest" />
                OG Image for WhatsApp / LinkedIn Share
              </label>
              <input
                value={form.ogImage}
                onChange={(e) => setForm({ ...form, ogImage: e.target.value })}
                placeholder="Defaults to Cover Image"
                className="mt-1 w-full rounded-xl border border-forest/15 bg-white px-3.5 py-2 text-xs outline-none focus:border-leaf"
              />
            </div>
          </div>

          {/* Save Buttons */}
          <div className="flex gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('Draft')}
              className="flex-1 rounded-full border border-forest/20 bg-white py-3 text-xs font-extrabold text-forest transition hover:bg-cream disabled:opacity-60"
            >
              Save as Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('Published')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-harvest py-3 text-xs font-extrabold text-forest-dark shadow-soft transition hover:bg-harvest-dark hover:text-white disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Publish Article'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
