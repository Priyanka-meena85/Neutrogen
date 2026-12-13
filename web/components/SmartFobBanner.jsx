'use client';

import { useEffect, useState } from 'react';
import { Link } from '@/components/router-compat';
import { Package, Sparkles, X } from 'lucide-react';
import { useQuote } from '@/context/QuoteContext';

const SESSION_KEY = 'nz_smart_fob_dismissed';

export default function SmartFobBanner() {
  const { setSampleModalOpen } = useQuote();
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (dismissed) return undefined;
    const mountTime = Date.now();

    // Never show any popup during the first 5s; auto-show only after 30s
    const timer = setTimeout(() => {
      setVisible(true);
    }, 30000);

    // Also allow desktop exit-intent ONLY after the first 5 seconds have elapsed
    const handleMouseLeave = (e) => {
      if (e.clientY <= 8 && Date.now() - mountTime >= 5000) {
        setVisible(true);
      }
    };
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [dismissed]);

  const handleClose = () => {
    setDismissed(true);
    setVisible(false);
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {}
  };

  if (!visible || dismissed) return null;

  return (
    <div
      role="dialog"
      aria-label="Export FOB & R&D Sample Kit Prompt"
      className="fixed bottom-24 left-4 right-4 z-50 rounded-3xl border-2 border-harvest/40 bg-forest p-5 text-white shadow-2xl sm:bottom-6 sm:left-5 sm:right-auto sm:max-w-sm"
    >
      <button
        type="button"
        onClick={handleClose}
        aria-label="Close popup"
        className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white transition hover:bg-harvest"
      >
        <X className="h-5 w-5" />
      </button>

      <div className="flex items-start gap-3 pr-10">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-harvest text-forest-dark">
          <Sparkles className="h-5 w-5" />
        </span>
        <div>
          <h4 className="font-heading text-sm font-extrabold text-white">
            Need Bulk Pricing or Sample Box?
          </h4>
          <p className="mt-1 text-xs leading-relaxed text-cream/85">
            Lock today’s FOB factory quote or order our $99 5-SKU DHL R&amp;D Sample Box.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                handleClose();
                setSampleModalOpen(true);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-harvest px-4 py-2 text-xs font-extrabold text-forest-dark"
            >
              <Package className="h-3.5 w-3.5" />
              $99 Sample Kit
            </button>
            <Link
              to="/bulk-quote"
              onClick={handleClose}
              className="inline-flex min-h-[40px] items-center rounded-full border border-white/30 px-4 py-2 text-xs font-bold text-white hover:bg-white/15"
            >
              FOB Calculator
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
