import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Sparkles, X } from 'lucide-react';
import { useQuote } from '../context/QuoteContext';

export default function SmartFobBanner() {
  const { setSampleModalOpen } = useQuote();
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(true);
    }, 10000);
    return () => clearTimeout(timer);
  }, []);

  if (!visible || dismissed) return null;

  return (
    <div className="fixed bottom-5 left-5 z-30 hidden max-w-sm rounded-3xl border border-forest/20 bg-forest p-4 text-white shadow-elevated sm:block">
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss FOB sheet prompt"
        className="absolute right-3 top-3 rounded-full bg-white/15 p-1 text-white hover:bg-white/25"
      >
        <X className="h-3.5 w-3.5" />
      </button>
      <div className="flex items-start gap-3 pr-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-harvest text-white">
          <Sparkles className="h-4 w-4" />
        </span>
        <div>
          <h4 className="font-heading text-xs font-extrabold text-white">
            Evaluating NutraGen Moringa or Safed Musli?
          </h4>
          <p className="mt-1 text-[11px] text-cream/80">
            Get today’s live FOB USD rate sheet or order a 5-SKU lab sample kit.
          </p>
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setDismissed(true);
                setSampleModalOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-harvest px-3 py-1.5 text-[11px] font-extrabold text-white"
            >
              <Package className="h-3 w-3" />
              $99 Sample Kit
            </button>
            <Link
              to="/bulk-quote"
              onClick={() => setDismissed(true)}
              className="rounded-full border border-white/25 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-white/15"
            >
              FOB Calculator
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
