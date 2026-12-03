import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { useQuote } from '../context/QuoteContext';
import SeoHead from '../components/SeoHead';
import ProductCatalog from '../components/ProductCatalog';
import SmartFobBanner from '../components/SmartFobBanner';
import Footer from '../components/Footer';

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
        title="Organic Moringa, Ashwagandha & Superfoods Catalogue | Neutrazine Agrotec"
        description="Browse USDA & EU Organic certified Moringa, Ashwagandha, Lakadong Turmeric, Tulsi, Amla, and dehydrated vegetables with TDS PDFs."
        ogImage={siteConfig.defaultOgImage}
      />

      <section className="bg-gradient-to-br from-forest to-forest-dark py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-block rounded-full bg-white/10 px-4 py-1 text-xs font-bold uppercase tracking-wider text-harvest">
            B2B Botanicals &amp; Superfoods
          </span>
          <h1 className="mt-3 font-heading text-3xl font-extrabold sm:text-5xl">
            Export-Ready Organic Ingredients Catalogue
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-cream/85 sm:text-base">
            Filter by botanical category, form, or end-use application—and compare up to 3 SKUs
            side-by-side before downloading Technical Data Sheets (PDF).
          </p>
        </div>
      </section>

      <ProductCatalog products={products} loading={loading} />
      <SmartFobBanner />
      <Footer latestBlogs={blogs} />
    </main>
  );
}
