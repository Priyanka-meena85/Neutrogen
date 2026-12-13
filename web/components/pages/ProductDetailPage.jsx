'use client';

import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from '@/components/router-compat';
import {
  ArrowLeft,
  CheckCircle2,
  Droplets,
  FileDown,
  FlaskConical,
  Layers,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  Ship,
} from 'lucide-react';
import { apiRequest, getApiUrl } from '@/lib/client/api';
import { CATEGORIES } from '@/lib/client/categories';
import { organicClaim } from '@/lib/client/certifications';
import { useQuote } from '@/context/QuoteContext';
import SeoHead from '@/components/SeoHead';
import SmartImage from '@/components/SmartImage';
import SupplementFactsWidget from '@/components/SupplementFactsWidget';
import Footer from '@/components/Footer';
import RetailBuyBox from '@/components/RetailBuyBox';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { addToBasket, formatPrice, lang, t, setDrawerOpen, setSampleModalOpen } = useQuote();
  const [product, setProduct] = useState(null);
  const [blogs, setBlogs] = useState([]);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedGradeIdx, setSelectedGradeIdx] = useState(0);

  useEffect(() => {
    setLoading(true);
    setSelectedGradeIdx(0);
    Promise.all([
      apiRequest(`/api/products/${encodeURIComponent(slug)}`),
      apiRequest('/api/blogs?limit=3').catch(() => ({ blogs: [] })),
      apiRequest('/api/products').catch(() => ({ products: [] })),
    ])
      .then(([prodRes, blogRes, allRes]) => {
        setProduct(prodRes.product);
        setBlogs(blogRes.blogs || []);
        setRelated(
          (allRes.products || [])
            .filter((p) => p.category === prodRes.product.category && p.slug !== prodRes.product.slug)
            .slice(0, 4)
        );
        setError('');
      })
      .catch((err) => setError(err.message || 'Product not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  const schemas = useMemo(() => {
    if (!product) return null;
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        image: product.image,
        description: product.metaDescription || product.shortDescription,
        brand: {
          '@type': 'Brand',
          name: 'NutraGen Agro Tech Private Limited',
        },
        areaServed: [
          'India',
          'United States',
          'United Kingdom',
          'European Union',
          'United Arab Emirates',
          'Africa',
          'Asia-Pacific',
        ],
        ...(product.needsReview ? {} : { offers: {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price: product.pricePerKg,
          availability: product.inStock
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
        } }),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Products', item: `${siteUrl}/products` },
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
        title={product.metaTitle || `${product.name} Bulk Supplier | NutraGen Agro Tech`}
        description={product.metaDescription || product.shortDescription}
        ogImage={product.image}
        schema={schemas}
      />

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-charcoal-muted">
          <Link to="/" className="hover:text-forest">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/products" className="hover:text-forest">Products</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/category/${CATEGORIES.find((c) => c.name === product.category)?.slug || ''}`} className="hover:text-forest">{product.category}</Link>
          <span aria-hidden="true">/</span>
          <span className="text-forest">{product.name}</span>
        </nav>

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
              <Link
                to={`/category/${CATEGORIES.find((c) => c.name === product.category)?.slug || ''}`}
                className="rounded-full bg-forest px-3.5 py-1 text-xs font-bold text-white hover:bg-forest-light"
              >
                {product.category}
              </Link>
              <span className="rounded-full bg-leaf-light px-3.5 py-1 text-xs font-bold text-leaf">
                {product.form}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-cream px-3.5 py-1 text-xs font-bold text-forest">
                <ShieldCheck className="h-3.5 w-3.5 text-leaf" />
                {organicClaim(product.certifications)}
              </span>
            </div>

            <h1 className="mt-4 font-heading text-3xl font-extrabold text-forest sm:text-4xl">
              {product.translations?.[lang]?.name || product.name}
            </h1>
            {product.botanicalName && (
              <p className="mt-1 text-sm italic font-semibold text-leaf">
                Botanical Name: {product.botanicalName} {product.hsCode && !product.needsReview ? `• HS ${product.hsCode}` : ''}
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
                      {product.needsReview ? 'On request' : `${formatPrice(Math.round(product.pricePerKg * (g.multiplier || 1)))}/kg`}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl bg-cream/70 p-3.5">
                <div className="text-[11px] font-semibold text-charcoal-muted">Indicative Rate</div>
                <div className="mt-1 font-heading text-lg font-extrabold text-forest">
                  {product.needsReview ? 'On request' : `${formatPrice(effectivePriceInr)}/kg`}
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

            <div className="mt-3 flex items-center gap-2 rounded-2xl border border-forest/10 bg-cream/40 p-3 text-xs font-semibold text-forest">
              <Ship className="h-4 w-4 shrink-0 text-harvest" />
              <span>Samples: 3–5 days (DHL/FedEx Air) • Bulk: 10–14 day export dispatch</span>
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

            {(product.certifications || []).length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">Certified:</span>
                {product.certifications.map((cert) => (
                  <span
                    key={cert}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-forest shadow-sm"
                  >
                    {cert}
                  </span>
                ))}
                <Link to="/quality" className="inline-flex items-center gap-1 text-[11px] font-bold text-leaf underline-offset-2 hover:underline">
                  Verify &amp; download certificates →
                </Link>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => addToBasket(product, product.moqKg, activeGrade)}
                className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-6 py-3.5 font-heading text-sm font-extrabold text-forest shadow-sm transition hover:border-harvest"
              >
                <Plus className="h-4 w-4" />
                Add {product.moqKg}kg to Quote Basket
              </button>
              <button
                type="button"
                onClick={() => {
                  addToBasket(product, product.moqKg, activeGrade);
                  setDrawerOpen(true);
                }}
                className="bg-gold-gradient inline-flex items-center gap-2 rounded-full px-7 py-3.5 font-heading text-sm font-extrabold text-forest-dark shadow-soft transition hover:brightness-110"
              >
                Request bulk price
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

            <RetailBuyBox product={product} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
        <h2 className="font-heading text-xl font-extrabold text-forest">Included with every order</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [FlaskConical, 'Batch COA', 'Lab analysis for the exact lot you receive.'],
            [FileDown, 'TDS & MSDS', 'Technical and safety data sheets, on request.'],
            [Ship, 'Export documents', 'Invoice, packing list, phytosanitary, TRACES TC.'],
            [Package, 'Flexible packing', 'Bulk, retail or private-label packing.'],
          ].map(([Icon, title, text]) => (
            <li key={title} className="rounded-2xl border border-forest/10 bg-white p-4 shadow-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-harvest">
                <Icon className="h-4 w-4" />
              </span>
              <div className="mt-3 text-sm font-extrabold text-forest">{title}</div>
              <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">{text}</p>
            </li>
          ))}
        </ul>
        <div className="bg-emerald-rich mt-5 flex flex-col items-start justify-between gap-4 rounded-3xl p-6 text-white sm:flex-row sm:items-center">
          <div>
            <div className="font-heading text-lg font-extrabold">Want to test before you commit?</div>
            <p className="mt-1 text-sm text-cream/85">Request a sample of {product.name} with its batch COA.</p>
          </div>
          <button
            type="button"
            onClick={() => setSampleModalOpen(true)}
            className="bg-gold-gradient rounded-full px-6 py-3 font-heading text-sm font-extrabold text-forest-dark shadow-soft transition hover:brightness-110"
          >
            Request a sample
          </button>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
        <SupplementFactsWidget product={product} />
      </section>

      {related.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
          <h2 className="font-heading text-xl font-extrabold text-forest">More in {product.category}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <Link key={p.slug} to={`/products/${p.slug}`} className="group overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-soft">
                <SmartImage src={p.image} alt={p.imageAlt || p.name} className="h-36 w-full object-cover" />
                <div className="p-4">
                  <div className="text-sm font-extrabold text-forest group-hover:text-harvest-dark">{p.name}</div>
                  <div className="mt-1 text-[11px] text-charcoal-muted">{p.form} • MOQ {p.moqKg} kg</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Footer latestBlogs={blogs} />
    </main>
  );
}
