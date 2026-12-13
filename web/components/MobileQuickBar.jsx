'use client';

import { MessageCircle, Phone } from 'lucide-react';
import { useQuote } from '@/context/QuoteContext';

export default function MobileQuickBar() {
  const { siteConfig } = useQuote();
  const rawPhone = String(siteConfig.contactPhone || siteConfig.whatsappNumber || '919694698030');
  const cleanWaPhone = rawPhone.replace(/\D/g, '') || '919694698030';
  const telHref = `tel:+${cleanWaPhone}`;
  const waUrl = `https://wa.me/${cleanWaPhone}?text=${encodeURIComponent('Hi, I want to enquire')}`;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-forest/15 bg-white/95 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2 shadow-2xl backdrop-blur-md sm:hidden"
      role="region"
      aria-label="Mobile quick contact bar"
    >
      <div className="grid grid-cols-2 gap-2.5">
        <a
          href={telHref}
          className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-forest px-4 py-3 font-heading text-sm font-extrabold text-white shadow-soft active:scale-[0.99]"
        >
          <Phone className="h-5 w-5 text-harvest" />
          <span>Call Now</span>
        </a>

        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-4 py-3 font-heading text-sm font-extrabold text-white shadow-soft active:scale-[0.99]"
        >
          <MessageCircle className="h-5 w-5 fill-white" />
          <span>WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
