'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  Droplets,
  FileDown,
  Layers,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { organicClaim } from '@/lib/client/certifications';
import { Link } from '@/components/router-compat';
import { useQuote } from '@/context/QuoteContext';
import { getApiUrl } from '@/lib/client/api';
import SmartImage from './SmartImage';
import RetailBuyBox from './RetailBuyBox';

export default function ProductModal({ product, onClose, onAddToQuote }) {
  const { formatPrice, lang, t } = useQuote();
  const [selectedGradeIdx, setSelectedGradeIdx] = useState(0);

  useEffect(() => {
    setSelectedGradeIdx(0);
  }, [product]);

  useEffect(() => {
    if (!product) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const grades =
    product.gradeOptions && product.gradeOptions.length > 0
      ? product.gradeOptions
      : [{ name: 'Raw Organic Powder', multiplier: 1.0, potencyNote: product.activeCompounds }];
  const activeGrade = grades[selectedGradeIdx] || grades[0];
  const effectivePriceInr = Math.round(product.pricePerKg * (activeGrade.multiplier || 1.0));

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 p-4 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-heading"
          className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-cream p-6 shadow-elevated sm:p-8"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product modal"
            className="absolute right-4 top-4 rounded-full bg-white p-2 text-forest shadow-sm transition hover:bg-forest hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="grid gap-6 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="overflow-hidden rounded-2xl bg-white shadow-soft">
                <SmartImage
                  src={product.image}
                  alt={product.imageAlt || product.name}
                  className="h-56 w-full object-cover md:h-64"
                />
              </div>

              <div className="mt-4 rounded-2xl border border-forest/10 bg-white p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-charcoal-muted">
                  Indicative Export Rate
                </div>
                <div className="mt-1 font-heading text-2xl font-extrabold text-forest">
                  {product.needsReview ? (
                    <span className="text-lg">Price on request</span>
                  ) : (
                    <>
                      {formatPrice(effectivePriceInr)}{' '}
                      <span className="text-sm font-semibold text-charcoal-muted">/ kg</span>
                    </>
                  )}
                </div>
                <div className="mt-1 text-xs font-semibold text-leaf">
                  Minimum Order Quantity: {product.moqKg} kg
                </div>
                <div className="mt-1 text-[11px] font-medium text-charcoal-muted">
                  Samples: 3–5 days (DHL/FedEx Air) • Bulk: 10–14 day export dispatch
                </div>
                {product.hsCode && !product.needsReview && (
                  <div className="mt-1 text-[11px] font-mono text-charcoal-muted">
                    Export HS Code: {product.hsCode}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onAddToQuote(product, product.moqKg, activeGrade);
                    onClose();
                  }}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-harvest py-3 text-sm font-bold text-forest-dark shadow-soft transition hover:bg-harvest-dark hover:text-white"
                >
                  <Plus className="h-4 w-4" />
                  Add {product.moqKg}kg to Quote Bag
                </button>

                <a
                  href={getApiUrl(`/api/products/${product.slug}/tds.pdf?lang=${lang}`)}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-full border border-forest/20 bg-cream/60 py-2.5 text-xs font-bold text-forest transition hover:bg-forest hover:text-white"
                >
                  <FileDown className="h-4 w-4 text-leaf" />
                  {t('btnDownloadTds')}
                </a>
              </div>

              <RetailBuyBox product={product} />
            </div>

            <div className="md:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-forest px-3 py-1 text-xs font-bold text-white">
                  {product.category}
                </span>
                <span className="rounded-full bg-leaf-light px-3 py-1 text-xs font-bold text-leaf">
                  {product.form}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-forest">
                  <ShieldCheck className="h-3.5 w-3.5 text-leaf" />
                  {organicClaim(product.certifications)}
                </span>
              </div>

              <h3 id="product-modal-heading" className="mt-3 font-heading text-2xl font-extrabold text-forest sm:text-3xl">
                {product.translations?.[lang]?.name || product.name}
              </h3>
              {product.botanicalName && (
                <p className="text-xs italic font-semibold text-leaf">
                  Botanical Source: {product.botanicalName}
                </p>
              )}
              <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                {product.description}
              </p>

              {/* Grade Tier Selector */}
              <div className="mt-4">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-forest">
                  Select Formulator Grade / Extract Potency
                </label>
                <div className="mt-2 space-y-1.5">
                  {grades.map((g, idx) => (
                    <button
                      key={g.name}
                      type="button"
                      onClick={() => setSelectedGradeIdx(idx)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2 text-left text-xs transition ${
                        idx === selectedGradeIdx
                          ? 'border-forest bg-forest text-white'
                          : 'border-forest/15 bg-white text-charcoal hover:border-leaf'
                      }`}
                    >
                      <div>
                        <span className="font-bold">{g.name}</span>
                        <span
                          className={`ml-2 text-[10px] ${
                            idx === selectedGradeIdx ? 'text-harvest' : 'text-leaf'
                          }`}
                        >
                          ({g.potencyNote})
                        </span>
                      </div>
                      <span className="font-extrabold">
                        {product.needsReview ? 'On request' : `${formatPrice(Math.round(product.pricePerKg * (g.multiplier || 1)))}/kg`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {product.activeCompounds && (
                <div className="mt-3 flex items-center gap-2 rounded-2xl bg-leaf-light px-4 py-2.5 text-xs font-bold text-forest">
                  <Sparkles className="h-4 w-4 shrink-0 text-harvest" />
                  <span>Active Profile: {product.activeCompounds}</span>
                </div>
              )}

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-charcoal-muted">
                    <Droplets className="h-3.5 w-3.5 text-leaf" />
                    Fresh Yield Ratio
                  </div>
                  <div className="mt-1 text-xs font-bold text-forest">{product.rehydrationRatio}</div>
                </div>
                <div className="rounded-2xl bg-white p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-charcoal-muted">
                    <Layers className="h-3.5 w-3.5 text-harvest" />
                    Mesh / Cut Size
                  </div>
                  <div className="mt-1 text-xs font-bold text-forest">{product.meshOrSize}</div>
                </div>
                <div className="rounded-2xl bg-white p-3">
                  <div className="text-[11px] font-semibold text-charcoal-muted">Residual Moisture</div>
                  <div className="mt-1 text-xs font-bold text-leaf">{product.moisturePercent}</div>
                </div>
                <div className="rounded-2xl bg-white p-3">
                  <div className="text-[11px] font-semibold text-charcoal-muted">Shelf Life</div>
                  <div className="mt-1 text-xs font-bold text-forest">{product.shelfLife}</div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs font-medium text-charcoal-muted">
                <MapPin className="h-4 w-4 shrink-0 text-harvest" />
                <span>
                  <strong>Sourcing Origin:</strong> {product.origin}
                </span>
              </div>

              {(product.certifications || []).length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  {product.certifications.map((cert) => (
                    <span
                      key={cert}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-forest shadow-sm"
                    >
                      <Award className="h-3 w-3 text-leaf" />
                      {cert}
                    </span>
                  ))}
                  <Link
                    to="/quality"
                    onClick={onClose}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-leaf underline-offset-2 hover:underline"
                  >
                    Verify &amp; download certificates →
                  </Link>
                </div>
              )}

              <div className="mt-5">
                <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-forest">
                  Global B2B Applications
                </h4>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(product.uses || []).map((u) => (
                    <span
                      key={u}
                      className="inline-flex items-center gap-1 rounded-full border border-forest/15 bg-white px-3 py-1 text-xs font-medium text-charcoal"
                    >
                      <CheckCircle2 className="h-3 w-3 text-leaf" />
                      {u}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-forest">
                  Available Export Packaging
                </h4>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(product.packagingOptions || []).map((pack) => (
                    <span
                      key={pack}
                      className="inline-flex items-center gap-1 rounded-xl bg-forest/10 px-3 py-1.5 text-xs font-bold text-forest"
                    >
                      <Package className="h-3.5 w-3.5 text-harvest" />
                      {pack}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 border-t border-forest/10 pt-3 text-right">
                <Link
                  to={`/products/${product.slug}`}
                  onClick={onClose}
                  className="text-xs font-bold text-leaf hover:underline"
                >
                  Open Dedicated SEO Spec Page →
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
