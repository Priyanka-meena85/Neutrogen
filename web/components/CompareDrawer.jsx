'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GitCompareArrows, Plus, X } from 'lucide-react';
import { useQuote } from '@/context/QuoteContext';

export default function CompareDrawer() {
  const { compareList, toggleCompare, clearCompare, addToBasket, formatPrice } = useQuote();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (compareList.length === 0) return null;

  return (
    <>
      {/* Floating Comparison Bar */}
      <div className="fixed bottom-14 left-1/2 z-30 -translate-x-1/2 sm:bottom-5">
        <div className="flex items-center gap-3 rounded-full border border-forest/20 bg-forest px-4 py-2.5 text-white shadow-elevated">
          <GitCompareArrows className="h-4 w-4 text-harvest" />
          <span className="text-xs font-bold">
            Comparing {compareList.length}/3 Botanicals
          </span>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-full bg-harvest px-3.5 py-1 text-xs font-extrabold text-forest-dark hover:bg-harvest-dark hover:text-white"
          >
            Compare Specs
          </button>
          <button
            type="button"
            onClick={clearCompare}
            aria-label="Clear comparison"
            className="rounded-full bg-white/15 p-1 text-white hover:bg-white/25"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Matrix Modal */}
      <AnimatePresence>
        {open && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 p-4 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] w-full max-w-5xl overflow-auto rounded-3xl bg-cream p-6 shadow-elevated sm:p-8"
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close comparison matrix"
                className="absolute right-4 top-4 rounded-full bg-white p-2 text-forest shadow-sm hover:bg-forest hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>

              <h2 className="font-heading text-2xl font-extrabold text-forest">
                Side-by-Side Formulator &amp; Spec Matrix
              </h2>
              <p className="mt-1 text-xs text-charcoal-muted">
                Compare botanicals on form, active compounds, cost per 3g serving, mesh size, moisture,
                certifications, packaging, typical use and export HS codes.
              </p>

              <div className="mt-6 overflow-x-auto rounded-2xl border border-forest/15 bg-white">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-forest/10 bg-forest text-white">
                      <th className="p-3.5 font-heading">Parameter</th>
                      {compareList.map((p) => (
                        <th key={p._id} className="p-3.5 font-heading">
                          <div className="flex items-center justify-between gap-2">
                            <span>{p.name}</span>
                            <button
                              type="button"
                              onClick={() => toggleCompare(p)}
                              className="rounded-full bg-white/15 p-1 hover:bg-white/30"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-forest/10">
                    <tr>
                      <td className="p-3.5 font-bold text-forest">Botanical Name</td>
                      {compareList.map((p) => (
                        <td key={p._id} className="p-3.5 italic text-leaf">
                          {p.botanicalName || '—'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3.5 font-bold text-forest">Category / Form</td>
                      {compareList.map((p) => (
                        <td key={p._id} className="p-3.5">
                          {p.category} • {p.form}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3.5 font-bold text-forest">Indicative Rate / kg</td>
                      {compareList.map((p) => (
                        <td key={p._id} className="p-3.5 font-extrabold text-forest">
                          {p.needsReview ? 'On request' : `${formatPrice(p.pricePerKg)}/kg`}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3.5 font-bold text-forest">Est. Cost per 3g Serving</td>
                      {compareList.map((p) => (
                        <td key={p._id} className="p-3.5 font-semibold text-harvest-dark">
                          {p.needsReview ? '—' : formatPrice((p.pricePerKg / 1000) * 3, 4)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3.5 font-bold text-forest">Active Profile</td>
                      {compareList.map((p) => (
                        <td key={p._id} className="p-3.5 font-semibold">
                          {p.activeCompounds}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3.5 font-bold text-forest">Particle Mesh / Cut</td>
                      {compareList.map((p) => (
                        <td key={p._id} className="p-3.5">
                          {p.meshOrSize}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3.5 font-bold text-forest">Residual Moisture</td>
                      {compareList.map((p) => (
                        <td key={p._id} className="p-3.5 font-bold text-leaf">
                          {p.moisturePercent}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3.5 font-bold text-forest">Export HS Code</td>
                      {compareList.map((p) => (
                        <td key={p._id} className="p-3.5 font-mono">
                          {p.needsReview ? '—' : p.hsCode || '1211.90'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3.5 font-bold text-forest">MOQ &amp; Shelf Life</td>
                      {compareList.map((p) => (
                        <td key={p._id} className="p-3.5">
                          {p.moqKg} kg • {p.shelfLife}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3.5 font-bold text-forest">Certifications</td>
                      {compareList.map((p) => (
                        <td key={p._id} className="p-3.5">
                          <div className="flex flex-wrap gap-1">
                            {(p.certifications || []).length > 0
                              ? p.certifications.map((c) => (
                                  <span key={c} className="rounded-full bg-leaf-light px-2 py-0.5 text-[10px] font-bold text-forest">
                                    {c}
                                  </span>
                                ))
                              : <span className="text-charcoal-muted">—</span>}
                          </div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3.5 font-bold text-forest">Export Packaging</td>
                      {compareList.map((p) => (
                        <td key={p._id} className="p-3.5">
                          {(p.packagingOptions || []).join(', ') || '—'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3.5 font-bold text-forest">Typical Use</td>
                      {compareList.map((p) => (
                        <td key={p._id} className="p-3.5">
                          {(p.uses || []).slice(0, 3).join(', ') || '—'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-3.5 font-bold text-forest">Action</td>
                      {compareList.map((p) => (
                        <td key={p._id} className="p-3.5">
                          <button
                            type="button"
                            onClick={() => {
                              addToBasket(p, p.moqKg);
                              setOpen(false);
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-harvest px-3.5 py-2 text-xs font-bold text-forest-dark"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add to Quote
                          </button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
