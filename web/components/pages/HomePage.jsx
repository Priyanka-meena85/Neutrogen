'use client';

import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '@/lib/client/api';
import { useQuote } from '@/context/QuoteContext';
import SeoHead from '@/components/SeoHead';
import Hero from '@/components/Hero';
import { Reveal } from '@/components/motion';
import TrustStrip from '@/components/inner/TrustStrip';
import { HomeCategories, HomeJourney, HomeLaunch, HomeStats } from '@/components/home/HomeSections';
import { HomeClosingCta, HomeFaq, HomeIndustries, HomeWhy } from '@/components/home/HomeExtra';
import FeaturedProducts from '@/components/home/FeaturedProducts';

const EnquiryForm = lazy(() => import('@/components/EnquiryForm'));
const Footer = lazy(() => import('@/components/Footer'));

export default function HomePage() {
  const { siteConfig } = useQuote();
  const [products, setProducts] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoadingProducts(true);
    setProductsError(false);

    Promise.all([
      apiRequest('/api/products'),
      apiRequest('/api/blogs?limit=3').catch(() => ({ blogs: [] })),
    ])
      .then(([prodRes, blogRes]) => {
        if (cancelled) return;
        setProducts(prodRes.products || []);
        setBlogs(blogRes.blogs || []);
      })
      .catch(() => {
        if (cancelled) return;
        setProducts([]);
        setProductsError(true);
      })
      .finally(() => {
        if (!cancelled) setLoadingProducts(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const retryProducts = useCallback(() => setReloadTick((n) => n + 1), []);

  const pageSchemas = useMemo(() => {
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'NutraGen Agro Tech Private Limited',
        url: siteUrl,
        slogan: 'Preserving Nature. Delivering Quality.',
        description: siteConfig.siteDescription,
        email: siteConfig.contactEmail,
        telephone: siteConfig.contactPhone,
        // Real export corridors served (see ExportCorridorMap) plus India for direct retail orders.
        areaServed: [
          'India',
          'United States',
          'United Kingdom',
          'European Union',
          'United Arab Emirates',
          'Africa',
          'Asia-Pacific',
        ],
        address: {
          '@type': 'PostalAddress',
          streetAddress: siteConfig.officeAddress,
          addressCountry: 'IN',
        },
      },
    ];
  }, [siteConfig]);

  return (
    <main>
      <SeoHead
        title={siteConfig.siteTitle}
        description={siteConfig.siteDescription}
        ogImage={siteConfig.defaultOgImage}
        gscVerificationCode={siteConfig.gscVerificationCode}
        bingVerificationCode={siteConfig.bingVerificationCode}
        schema={pageSchemas}
      />
      <Hero />
      <TrustStrip />
      <HomeStats />
      <Reveal><HomeCategories products={products} /></Reveal>
      <Reveal>
        <FeaturedProducts
          products={products}
          loading={loadingProducts}
          error={productsError}
          onRetry={retryProducts}
        />
      </Reveal>
      <Reveal><HomeIndustries /></Reveal>
      <Reveal><HomeJourney /></Reveal>
      <Reveal><HomeWhy /></Reveal>
      <Reveal><HomeFaq /></Reveal>
      <Reveal><HomeLaunch /></Reveal>

      <Suspense fallback={<div className="py-12 text-center text-xs font-bold text-forest">Loading…</div>}>
        <Reveal><EnquiryForm products={products} /></Reveal>
        <Reveal y={40}><HomeClosingCta /></Reveal>
        <Footer latestBlogs={blogs} />
      </Suspense>
    </main>
  );
}
