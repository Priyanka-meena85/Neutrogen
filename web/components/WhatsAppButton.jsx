'use client';

import { useState } from 'react';
import { Link } from '@/components/router-compat';
import { MessageCircle, Package, PhoneCall, ShoppingBag, X } from 'lucide-react';
import { useQuote } from '@/context/QuoteContext';

export default function WhatsAppButton() {
  const { siteConfig, setSampleModalOpen, setDrawerOpen, basket } = useQuote();
  const [open, setOpen] = useState(false);

  const cleanPhone = String(siteConfig.whatsappNumber || '917984507975').replace(/\D/g, '');
  const message = encodeURIComponent(
    'Hello NutraGen Agro Tech Team, I would like bulk pricing / sample details for Moringa, Ashwagandha & Safed Musli.'
  );

  return (
    <div className="fixed bottom-5 right-5 z-40 hidden flex-col items-end gap-2.5 sm:flex">
      {open && (
        <div className="w-72 rounded-3xl border border-forest/15 bg-white p-4 shadow-2xl">
          <div className="flex items-center justify-between border-b border-forest/10 pb-2.5">
            <div>
              <p className="font-heading text-xs font-extrabold text-forest">
                NutraGen Export Desk
              </p>
              <p className="text-[11px] font-medium text-leaf">
                Live WhatsApp &amp; RFQ Support
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close export desk menu"
              className="rounded-full bg-cream p-1 text-charcoal-muted hover:text-forest"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 space-y-2">
            <a
              href={`https://wa.me/${cleanPhone}?text=${message}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 rounded-2xl bg-[#25D366] px-3.5 py-2.5 text-xs font-extrabold text-white transition hover:brightness-95"
            >
              <MessageCircle className="h-4 w-4 fill-white" />
              <span>Chat on WhatsApp (+{cleanPhone})</span>
            </a>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setSampleModalOpen(true);
              }}
              className="flex w-full items-center gap-2.5 rounded-2xl border border-harvest/30 bg-harvest-light/50 px-3.5 py-2 text-left text-xs font-bold text-forest transition hover:bg-harvest-light"
            >
              <Package className="h-4 w-4 text-harvest" />
              <span>Order $99 5-SKU Sample Kit</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setDrawerOpen(true);
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-forest/15 bg-cream/60 px-3.5 py-2 text-xs font-bold text-forest transition hover:bg-cream"
            >
              <span className="inline-flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-forest" />
                Open Export Quote Basket
              </span>
              <span className="rounded-full bg-forest px-2 py-0.5 text-[10px] font-extrabold text-white">
                {basket.length}
              </span>
            </button>

            <Link
              to="/contact"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-2xl border border-forest/10 px-3.5 py-2 text-xs font-semibold text-charcoal-muted transition hover:border-leaf hover:text-forest"
            >
              <PhoneCall className="h-4 w-4 text-leaf" />
              <span>Book 15-Min Plant Video Tour</span>
            </Link>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open NutraGen Export Desk & WhatsApp"
        title="WhatsApp & Export Support (+91 79845 07975)"
        className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-elevated transition hover:scale-105"
      >
        <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-harvest opacity-75" />
          <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white bg-harvest" />
        </span>
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <MessageCircle className="h-6 w-6 fill-white" />
        )}
      </button>
    </div>
  );
}
