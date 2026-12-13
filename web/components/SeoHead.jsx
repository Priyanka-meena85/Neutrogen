'use client';

import { useEffect } from 'react';

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel, href, extra = {}) {
  if (!href) return;
  const selector = extra.hreflang
    ? `link[rel="${rel}"][hreflang="${extra.hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    for (const [k, v] of Object.entries(extra)) {
      el.setAttribute(k, v);
    }
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export default function SeoHead({
  title,
  description,
  canonical,
  ogType = 'website',
  ogImage,
  gscVerificationCode,
  bingVerificationCode,
  schema,
}) {
  useEffect(() => {
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');
    const fullCanonical = canonical || `${siteUrl}${window.location.pathname}`;

    if (title) document.title = title;
    if (description) upsertMeta('name', 'description', description);
    upsertLink('canonical', fullCanonical);

    // International hreflang alternate tags
    upsertLink('alternate', fullCanonical, { hreflang: 'x-default' });
    ['en', 'de', 'ar', 'es'].forEach((langCode) => {
      upsertLink('alternate', `${fullCanonical}?lang=${langCode}`, { hreflang: langCode });
    });

    upsertMeta('property', 'og:type', ogType);
    if (title) upsertMeta('property', 'og:title', title);
    if (description) upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', fullCanonical);
    const absImage = ogImage && ogImage.startsWith('/') ? `${siteUrl}${ogImage}` : ogImage;
    if (absImage) upsertMeta('property', 'og:image', absImage);
    upsertMeta('property', 'og:site_name', 'NutraGen Agro Tech Private Limited');

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    if (title) upsertMeta('name', 'twitter:title', title);
    if (description) upsertMeta('name', 'twitter:description', description);
    if (absImage) upsertMeta('name', 'twitter:image', absImage);

    if (gscVerificationCode) {
      upsertMeta('name', 'google-site-verification', gscVerificationCode);
    }
    if (bingVerificationCode) {
      upsertMeta('name', 'msvalidate.01', bingVerificationCode);
    }

    const scriptId = 'nz-json-ld-schema';
    let scriptEl = document.getElementById(scriptId);
    if (schema) {
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = scriptId;
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = JSON.stringify(schema);
    } else if (scriptEl) {
      scriptEl.remove();
    }
  }, [
    title,
    description,
    canonical,
    ogType,
    ogImage,
    gscVerificationCode,
    bingVerificationCode,
    schema,
  ]);

  return null;
}
