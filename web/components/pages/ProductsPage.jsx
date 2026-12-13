'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/client/api';
import { useQuote } from '@/context/QuoteContext';
import SeoHead from '@/components/SeoHead';
import PageHero from '@/components/PageHero';
import TrustStrip from '@/components/inner/TrustStrip';
import ProductsCta from '@/components/inner/ProductsCta';
import ProductCatalog from '@/components/ProductCatalog';
import { CatalogueDownload } from '@/components/TrustDocs';
import Footer from '@/components/Footer';
import { Reveal } from '@/components/motion';

export default function ProductsPage() {
  const { siteConfig } = useQuote();
  const [products, setProducts] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    Promise.all([
      apiRequest('/api/products').catch(() => ({ products: [] })),
      apiRequest('/api/blogs?limit=3').catch(() => ({ blogs: [] })),
    ]).then(([pRes, bRes]) => {
      setProducts(pRes.products || []);
      setBlogs(bRes.blogs || []);
      setLoading(false);
    });
  }, []);

  return (
    <main>
      <SeoHead
        title="Organic Moringa, Ashwagandha & Superfoods Catalogue | NutraGen Agro Tech"
        description="Browse USDA & EU Organic certified Moringa, Ashwagandha, Lakadong Turmeric, Tulsi, Amla, and dehydrated vegetables with TDS PDFs."
        ogImage={siteConfig.defaultOgImage}
      />

      <PageHero
        eyebrow="B2B Botanicals & Superfoods"
        title="Export-Ready Organic Ingredients Catalogue"
        subtitle="Filter by botanical category, form, or end-use application, and compare up to 3 SKUs side-by-side before downloading Technical Data Sheets (PDF)."
        stats={[
          { label: 'Live SKUs', value: loading ? '...' : products.length || '12+' },
          { label: 'MOQ from', value: '10 kg' },
          { label: 'Shelf life', value: '18-24 mo' },
          { label: 'Batch COA', value: 'Included' },
        ]}
      />
      <TrustStrip />
      <Reveal><ProductsCta /></Reveal>

      <Reveal><ProductCatalog products={products} loading={loading} /></Reveal>
      <Reveal><CatalogueDownload /></Reveal>
      <Footer latestBlogs={blogs} />
    </main>
  );
}
