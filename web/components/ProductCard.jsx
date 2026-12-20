'use client';

import { Link } from '@/components/router-compat';
import { motion } from 'framer-motion';
import { Clock, Eye, GitCompareArrows, Package, Plus, Sparkles } from 'lucide-react';
import { useQuote } from '@/context/QuoteContext';
import SmartImage from './SmartImage';

export default function ProductCard({ product, onOpenModal, onAddToQuote }) {
  const { formatPrice, compareList, toggleCompare, lang, t } = useQuote();
  const isCompared = compareList.some((p) => p._id === product._id);
  const displayName = product.translations?.[lang]?.name || product.name;
  const displayDesc = product.translations?.[lang]?.shortDescription || product.shortDescription;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      className="group flex flex-col overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-soft transition duration-300 hover:-translate-y-1.5 hover:shadow-elevated"
    >
      <div
        onClick={() => onOpenModal(product)}
        className="relative cursor-pointer overflow-hidden"
      >
        <SmartImage
          src={product.image}
          alt={product.imageAlt || product.name}
          className="h-48 w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest-dark/30 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-forest/90 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
            {product.category}
          </span>
          <span className="rounded-full bg-cream/95 px-2.5 py-1 text-[11px] font-bold text-forest">
            {product.form}
          </span>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={(e) => {
            e.stopPropagation();
            toggleCompare(product);
          }}
          title="Compare side-by-side"
          className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-sm transition-colors ${
            isCompared
              ? 'bg-harvest text-forest-dark'
              : 'bg-white/90 text-forest hover:bg-forest hover:text-white'
          }`}
        >
          <GitCompareArrows className="h-3 w-3" />
          {isCompared ? 'Compared' : t('btnCompare')}
        </motion.button>

        {product.hsCode && !product.needsReview && (
          <span className="absolute bottom-3 left-3 rounded-full bg-charcoal/75 px-2.5 py-1 text-[10px] font-mono font-semibold text-white backdrop-blur-sm">
            HS {product.hsCode}
          </span>
        )}
        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={(e) => {
            e.stopPropagation();
            onOpenModal(product);
          }}
          aria-label={`View specifications for ${product.name}`}
          className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-forest opacity-90 shadow-sm transition-opacity group-hover:opacity-100"
        >
          <Eye className="h-3.5 w-3.5 text-harvest" />
          COA &amp; Specs
        </motion.button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <Link
          to={`/products/${product.slug}`}
          className="text-left font-heading text-lg font-extrabold leading-snug text-forest transition hover:text-leaf"
        >
          {displayName}
        </Link>
        {product.botanicalName && (
          <span className="mt-0.5 text-[11px] italic font-medium text-leaf">
            {product.botanicalName}
          </span>
        )}
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-charcoal-muted">
          {displayDesc}
        </p>

        {product.activeCompounds && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-leaf-light/70 px-2.5 py-1.5 text-[11px] font-bold text-forest">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-harvest" />
            <span className="truncate">{product.activeCompounds}</span>
          </div>
        )}

        <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-cream/70 p-2.5 text-xs">
          <div className="flex items-center gap-1.5 text-charcoal">
            <Clock className="h-3.5 w-3.5 text-leaf" />
            <span className="font-semibold">{product.shelfLife}</span>
          </div>
          <div className="flex items-center gap-1.5 text-charcoal">
            <Package className="h-3.5 w-3.5 text-harvest" />
            <span className="font-semibold">MOQ: {product.moqKg} kg</span>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between pt-4">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">
              Indicative FOB
            </span>
            <span className="font-heading text-lg font-extrabold text-forest">
              {product.needsReview ? (
                <span className="text-sm">Price on request</span>
              ) : (
                <>
                  {formatPrice(product.pricePerKg)}
                  <span className="text-xs font-semibold text-charcoal-muted">/kg</span>
                </>
              )}
            </span>
          </div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => onAddToQuote(product, product.moqKg)}
            className="inline-flex items-center gap-1.5 rounded-full bg-harvest px-4 py-2 text-xs font-bold text-forest-dark shadow-sm transition-colors hover:bg-harvest-dark hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('btnAddToQuote')}
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
