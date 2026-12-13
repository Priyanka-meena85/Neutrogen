'use client';

import { useState } from 'react';
import { Bot, Check, Copy, ExternalLink, Globe, Save } from 'lucide-react';
import { apiRequest, getApiUrl } from '@/lib/client/api';

export default function GlobalSeoPanel({ initialSeo, token, onUpdated }) {
  const [form, setForm] = useState({
    siteTitle: initialSeo?.siteTitle || '',
    siteDescription: initialSeo?.siteDescription || '',
    defaultOgImage: initialSeo?.defaultOgImage || '/images/nutragen-flyer.webp',
    googleAnalyticsId: initialSeo?.googleAnalyticsId || '',
    gscVerificationCode: initialSeo?.gscVerificationCode || '',
    bingVerificationCode: initialSeo?.bingVerificationCode || '',
    robotsTxt: initialSeo?.robotsTxt || '',
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [copiedUrl, setCopiedUrl] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const res = await apiRequest('/api/admin/seo', {
        method: 'PUT',
        body: form,
        token,
      });
      onUpdated(res.seo);
      setMsg('Global SEO settings, verification codes & crawl files saved!');
    } catch (err) {
      setMsg(err.message || 'Failed to update SEO settings');
    } finally {
      setSaving(false);
    }
  };

  const copyFeedUrl = (path) => {
    const url = `${window.location.origin}${path}`;
    navigator.clipboard?.writeText(url);
    setCopiedUrl(path);
    setTimeout(() => setCopiedUrl(''), 2000);
  };

  return (
    <form
      onSubmit={handleSave}
      className="space-y-5 rounded-3xl border border-forest/15 bg-white p-6 shadow-soft"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-forest/10 pb-3">
        <div className="flex items-center gap-2 font-heading text-lg font-extrabold text-forest">
          <Globe className="h-5 w-5 text-leaf" />
          Search Engine Verification, Open Graph &amp; AI Crawl Settings
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {['/sitemap.xml', '/robots.txt', '/llms.txt'].map((path) => (
            <div key={path} className="inline-flex items-center overflow-hidden rounded-full border border-forest/15">
              <a
                href={getApiUrl(path)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 bg-leaf-light px-3 py-1 font-bold text-leaf hover:underline"
              >
                {path.slice(1)}
                <ExternalLink className="h-3 w-3" />
              </a>
              <button
                type="button"
                onClick={() => copyFeedUrl(path)}
                title={`Copy ${path} URL`}
                className="bg-cream px-2.5 py-1 text-[11px] font-bold text-forest hover:bg-harvest/20"
              >
                {copiedUrl === path ? <Check className="h-3 w-3 text-leaf" /> : <Copy className="h-3 w-3" />}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Discovery Guidance Note */}
      <div className="grid gap-3 rounded-2xl border border-forest/10 bg-cream/60 p-4 text-xs sm:grid-cols-2">
        <div>
          <p className="font-extrabold text-forest">1. Google Search Console &amp; Bing Webmaster Tools</p>
          <p className="mt-1 text-charcoal-muted">
            Paste your HTML meta verification tokens below, then submit <code>sitemap.xml</code> in
            both Google Search Console and Bing Webmaster Tools to monitor indexing &amp; clicks.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <a
              href="https://search.google.com/search-console"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-forest px-3 py-1 text-[11px] font-bold text-white"
            >
              Google Search Console <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href="https://www.bing.com/webmasters"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-forest/20 bg-white px-3 py-1 text-[11px] font-bold text-forest"
            >
              Bing Webmaster Tools <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
        <div>
          <p className="inline-flex items-center gap-1 font-extrabold text-forest">
            <Bot className="h-3.5 w-3.5 text-harvest" />
            2. Live /llms.txt AI Discovery Endpoint
          </p>
          <p className="mt-1 text-charcoal-muted">
            <code>/llms.txt</code> provides clean markdown summaries of NutraGen products &amp; compliance pages
            to help AI tools parse your business accurately (proposed standard — not a guaranteed ranking trick).
          </p>
        </div>
      </div>

      {msg && (
        <div className="rounded-2xl bg-leaf-light px-4 py-2.5 text-xs font-bold text-forest">
          {msg}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-xs font-bold text-forest">Global Site Title (Open Graph / Search) *</label>
          <input
            required
            value={form.siteTitle}
            onChange={(e) => setForm({ ...form, siteTitle: e.target.value })}
            className="mt-1 w-full rounded-xl border border-forest/15 bg-cream/40 px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-forest">
            Default Open Graph Image (WhatsApp &amp; LinkedIn Preview)
          </label>
          <input
            value={form.defaultOgImage}
            onChange={(e) => setForm({ ...form, defaultOgImage: e.target.value })}
            placeholder="/images/nutragen-flyer.webp"
            className="mt-1 w-full rounded-xl border border-forest/15 bg-cream/40 px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-bold text-forest">Global Meta &amp; OG Description *</label>
        <textarea
          required
          rows={2}
          value={form.siteDescription}
          onChange={(e) => setForm({ ...form, siteDescription: e.target.value })}
          className="mt-1 w-full rounded-xl border border-forest/15 bg-cream/40 px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="text-xs font-bold text-forest">Google Analytics 4 ID</label>
          <input
            value={form.googleAnalyticsId}
            onChange={(e) => setForm({ ...form, googleAnalyticsId: e.target.value })}
            placeholder="G-XXXXXXXXXX"
            className="mt-1 w-full rounded-xl border border-forest/15 bg-cream/40 px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-forest">Google Search Console Code</label>
          <input
            value={form.gscVerificationCode}
            onChange={(e) => setForm({ ...form, gscVerificationCode: e.target.value })}
            placeholder="google-site-verification token"
            className="mt-1 w-full rounded-xl border border-forest/15 bg-cream/40 px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-forest">Bing Webmaster Verification (msvalidate.01)</label>
          <input
            value={form.bingVerificationCode}
            onChange={(e) => setForm({ ...form, bingVerificationCode: e.target.value })}
            placeholder="32-char Bing verification code"
            className="mt-1 w-full rounded-xl border border-forest/15 bg-cream/40 px-3.5 py-2.5 text-xs outline-none focus:border-leaf"
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-bold text-forest">robots.txt Content *</label>
        <textarea
          required
          rows={4}
          value={form.robotsTxt}
          onChange={(e) => setForm({ ...form, robotsTxt: e.target.value })}
          className="mt-1 w-full rounded-xl border border-forest/15 bg-cream/40 p-3 font-mono text-xs outline-none focus:border-leaf"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-xs font-extrabold text-white transition hover:bg-forest-light"
      >
        <Save className="h-4 w-4" />
        {saving ? 'Saving...' : 'Save Global SEO Settings'}
      </button>
    </form>
  );
}
