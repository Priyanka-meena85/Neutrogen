import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Droplets,
  FileDown,
  Layers,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest, getApiUrl } from '../lib/api';
import { useQuote } from '../context/QuoteContext';
import SeoHead from '../components/SeoHead';
import SmartImage from '../components/SmartImage';
import SupplementFactsWidget from '../components/SupplementFactsWidget';
import Footer from '../components/Footer';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { addToBasket, formatPrice, lang, t } = useQuote();
  const [product, setProduct] = useState(null);
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedGradeIdx, setSelectedGradeIdx] = useState(0);

  useEffect(() => {
    setLoading(true);
    setSelectedGradeIdx(0);
    Promise.all([
      apiRequest(`/api/products/${encodeURIComponent(slug)}`),
      apiRequest('/api/blogs?limit=3').catch(() => ({ blogs: [] })),
    ])
      .then(([prodRes, blogRes]) => {
        setProduct(prodRes.product);
        setBlogs(blogRes.blogs || []);
        setError('');
      })
      .catch((err) => setError(err.message || 'Product not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  const schemas = useMemo(() => {
    if (!product) return null;
    const siteUrl = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '');
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        image: product.image,
        description: product.metaDescription || product.shortDescription,
        brand: {
          '@type': 'Brand',
          name: 'Neutrazine Agrotec Private Limited',
        },
        offers: {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price: product.pricePerKg,
          availability: product.inStock
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Products', item: `${siteUrl}/#products` },
          {
            '@type': 'ListItem',
            position: 3,
            name: product.name,
            item: `${siteUrl}/products/${product.slug}`,
          },
        ],
      },
    ];
  }, [product]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-20 text-center text-sm font-semibold text-forest">
        Loading product specifications...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-heading text-3xl font-extrabold text-forest">Product Not Found</h1>
        <p className="mt-2 text-sm text-charcoal-muted">{error}</p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalogue
        </Link>
      </div>
    );
  }

  const grades =
    product.gradeOptions && product.gradeOptions.length > 0
      ? product.gradeOptions
      : [{ name: 'Raw Organic Powder', multiplier: 1.0, potencyNote: product.activeCompounds }];
  const activeGrade = grades[selectedGradeIdx] || grades[0];
  const effectivePriceInr = Math.round(product.pricePerKg * (activeGrade.multiplier || 1.0));

  return (
    <main>
      <SeoHead
        title={product.metaTitle || `${product.name} Bulk Supplier | Neutrazine Agrotec`}
        description={product.metaDescription || product.shortDescription}
        ogImage={product.image}
        schema={schemas}
      />

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          to="/#products"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-leaf hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Organic Botanicals
        </Link>

        <div className="mt-6 grid gap-10 rounded-3xl border border-forest/10 bg-white p-6 shadow-elevated sm:p-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <SmartImage
              src={product.image}
              alt={product.imageAlt || product.name}
              eager
              className="h-80 w-full rounded-3xl object-cover shadow-soft"
            />
            <a
              href={getApiUrl(`/api/products/${product.slug}/tds.pdf?lang=${lang}`)}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-full border border-forest/20 bg-cream py-3 text-xs font-extrabold text-forest transition hover:bg-forest hover:text-white"
            >
              <FileDown className="h-4 w-4 text-leaf" />
              {t('btnDownloadTds')}
            </a>
          </div>

          <div className="lg:col-span-7">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-forest px-3.5 py-1 text-xs font-bold text-white">
                {product.category}
              </span>
              <span className="rounded-full bg-leaf-light px-3.5 py-1 text-xs font-bold text-leaf">
                {product.form}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-cream px-3.5 py-1 text-xs font-bold text-forest">
                <ShieldCheck className="h-3.5 w-3.5 text-leaf" />
                USDA &amp; EU Organic Ready
              </span>
            </div>

            <h1 className="mt-4 font-heading text-3xl font-extrabold text-forest sm:text-4xl">
              {product.translations?.[lang]?.name || product.name}
            </h1>
            {product.botanicalName && (
              <p className="mt-1 text-sm italic font-semibold text-leaf">
                Botanical Name: {product.botanicalName} {product.hsCode ? `• HS ${product.hsCode}` : ''}
              </p>
            )}
            <p className="mt-3 text-base leading-relaxed text-charcoal-muted">
              {product.description}
            </p>

            {/* Grade Selector */}
            <div className="mt-5">
              <span className="block text-xs font-bold uppercase tracking-wider text-forest">
                Formulator Grade / Potency
              </span>
              <div className="mt-2 space-y-2">
                {grades.map((g, idx) => (
                  <button
                    key={g.name}
                    type="button"
                    onClick={() => setSelectedGradeIdx(idx)}
                    className={`flex w-full items-center justify-between rounded-2xl border px-4 py-2.5 text-left text-xs transition ${
                      idx === selectedGradeIdx
                        ? 'border-forest bg-forest text-white'
                        : 'border-forest/15 bg-cream/50 text-charcoal hover:border-leaf'
                    }`}
                  >
                    <span>
                      <strong>{g.name}</strong> ({g.potencyNote})
                    </span>
                    <span className="font-extrabold">
                      {formatPrice(Math.round(product.pricePerKg * (g.multiplier || 1)))}/kg
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl bg-cream/70 p-3.5">
                <div className="text-[11px] font-semibold text-charcoal-muted">Indicative Rate</div>
                <div className="mt-1 font-heading text-lg font-extrabold text-forest">
                  {formatPrice(effectivePriceInr)}/kg
                </div>
              </div>
              <div className="rounded-2xl bg-cream/70 p-3.5">
                <div className="text-[11px] font-semibold text-charcoal-muted">MOQ</div>
                <div className="mt-1 font-heading text-lg font-extrabold text-forest">
                  {product.moqKg} kg
                </div>
              </div>
              <div className="rounded-2xl bg-cream/70 p-3.5">
                <div className="text-[11px] font-semibold text-charcoal-muted">Moisture</div>
                <div className="mt-1 font-heading text-lg font-extrabold text-leaf">
                  {product.moisturePercent}
                </div>
              </div>
              <div className="rounded-2xl bg-cream/70 p-3.5">
                <div className="text-[11px] font-semibold text-charcoal-muted">Shelf Life</div>
                <div className="mt-1 font-heading text-lg font-extrabold text-forest">
                  {product.shelfLife}
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-2 rounded-2xl border border-forest/10 p-3 text-xs font-semibold text-forest">
                <Droplets className="h-4 w-4 text-leaf" />
                <span>Rehydration: {product.rehydrationRatio}</span>
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-forest/10 p-3 text-xs font-semibold text-forest">
                <Layers className="h-4 w-4 text-harvest" />
                <span>Size / Mesh: {product.meshOrSize}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 text-xs text-charcoal-muted">
              <MapPin className="h-4 w-4 text-harvest" />
              <span>
                <strong>Sourcing Origin:</strong> {product.origin}
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {(product.uses || []).map((u) => (
                <span
                  key={u}
                  className="inline-flex items-center gap-1 rounded-full bg-leaf-light px-3 py-1 text-xs font-semibold text-forest"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-leaf" />
                  {u}
                </span>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => addToBasket(product, product.moqKg, activeGrade)}
                className="inline-flex items-center gap-2 rounded-full bg-harvest px-7 py-3.5 font-heading text-sm font-extrabold text-forest-dark shadow-soft transition hover:bg-harvest-dark"
              >
                <Plus className="h-4 w-4" />
                Add {product.moqKg}kg to Quote Basket
              </button>
              <div className="flex flex-wrap gap-1.5">
                {(product.packagingOptions || []).map((p) => (
                  <span
                    key={p}
                    className="inline-flex items-center gap-1 rounded-xl border border-forest/15 px-2.5 py-1 text-xs font-bold text-forest"
                  >
                    <Package className="h-3 w-3 text-harvest" />
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
        <SupplementFactsWidget product={product} />
      </section>

      <Footer latestBlogs={blogs} />
    </main>
  );
}
