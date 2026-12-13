'use client';

import { Suspense } from 'react';
import { usePathname } from 'next/navigation';
import { QuoteProvider } from '@/context/QuoteContext';
import { CartProvider } from '@/context/CartContext';
import Navbar from '@/components/Navbar';
import MobileQuickBar from '@/components/MobileQuickBar';
import CookieConsent from '@/components/CookieConsent';
import { ScrollProgress, SmoothScroll } from '@/components/motion';
import ErrorBoundary from '@/components/ErrorBoundary';
import QuoteDrawer from '@/components/QuoteDrawer';
import CartDrawer from '@/components/CartDrawer';
import SampleKitModal from '@/components/SampleKitModal';
import CompareDrawer from '@/components/CompareDrawer';
import WhatsAppButton from '@/components/WhatsAppButton';

function Shell({ children }) {
  // The admin workspaces are standalone: hide public-site chrome there, same as the old app.
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin');
  return (
    <div className={`min-h-screen text-charcoal ${isAdmin ? 'bg-[#F3F6F4]' : 'bg-cream pb-20 sm:pb-0'}`}>
      <SmoothScroll />
      {!isAdmin && <ScrollProgress />}
      {!isAdmin && <Navbar />}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-full focus:bg-forest focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>
      <div id="main-content" tabIndex={-1} className="outline-none">
        <ErrorBoundary key={pathname}>{children}</ErrorBoundary>
      </div>
      {!isAdmin && (
        <>
          <CookieConsent />
          <Suspense fallback={null}>
            <QuoteDrawer />
            <CartDrawer />
            <SampleKitModal />
            <CompareDrawer />
          </Suspense>
          <MobileQuickBar />
          <div className="hidden sm:block">
            <Suspense fallback={null}>
              <WhatsAppButton />
            </Suspense>
          </div>
        </>
      )}
    </div>
  );
}

export default function Providers({ children }) {
  return (
    <QuoteProvider>
      <CartProvider>
        <Shell>{children}</Shell>
      </CartProvider>
    </QuoteProvider>
  );
}
