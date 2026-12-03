import { MessageCircle, Package, ShoppingBag } from 'lucide-react';
import { useQuote } from '../context/QuoteContext';

export default function MobileQuickBar() {
  const { basket, setDrawerOpen, setSampleModalOpen, siteConfig } = useQuote();
  const cleanPhone = String(siteConfig.whatsappNumber || '919876543210').replace(/\D/g, '');
  const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    'Hello Neutrazine Export Desk, I would like bulk pricing or COA details for Organic Moringa / Ashwagandha.'
  )}`;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-forest/15 bg-white/95 px-3 py-2 backdrop-blur-md sm:hidden">
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setSampleModalOpen(true)}
          className="inline-flex items-center justify-center gap-1 rounded-full bg-leaf-light py-2 text-[11px] font-extrabold text-forest"
        >
          <Package className="h-3.5 w-3.5 text-leaf" />
          Sample Kit
        </button>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex items-center justify-center gap-1 rounded-full bg-harvest py-2 text-[11px] font-extrabold text-white"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          Quote ({basket.length})
        </button>

        <a
          href={waUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-1 rounded-full bg-[#25D366] py-2 text-[11px] font-extrabold text-white"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          WhatsApp
        </a>
      </div>
    </div>
  );
}
