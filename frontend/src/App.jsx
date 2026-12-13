import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QuoteProvider } from './context/QuoteContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import MobileQuickBar from './components/MobileQuickBar';
import CookieConsent from './components/CookieConsent';
import { ScrollProgress, SmoothScroll } from './components/motion';
import HomePage from './pages/HomePage';
import ErrorBoundary from './components/ErrorBoundary';

const QuoteDrawer = lazy(() => import('./components/QuoteDrawer'));
const CartDrawer = lazy(() => import('./components/CartDrawer'));
const SampleKitModal = lazy(() => import('./components/SampleKitModal'));
const CompareDrawer = lazy(() => import('./components/CompareDrawer'));
const WhatsAppButton = lazy(() => import('./components/WhatsAppButton'));

const ProductsPage = lazy(() => import('./pages/ProductsPage'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'));
const ProcessPage = lazy(() => import('./pages/ProcessPage'));
const BulkQuotePage = lazy(() => import('./pages/BulkQuotePage'));
const QualityPage = lazy(() => import('./pages/QualityPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const BuyerPortalPage = lazy(() => import('./pages/BuyerPortalPage'));
const BlogListPage = lazy(() => import('./pages/BlogListPage'));
const BlogDetailPage = lazy(() => import('./pages/BlogDetailPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const AdminContentPage = lazy(() => import('./pages/AdminContentPage'));
const AdminCrmPage = lazy(() => import('./pages/AdminCrmPage'));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage'));
const CategoryPage = lazy(() => import('./pages/CategoryPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const LegalPage = lazy(() => import('./pages/LegalPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const OrderStatusPage = lazy(() => import('./pages/OrderStatusPage'));

function RouteLoader() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-24 text-center text-sm font-bold text-forest">
      Loading page...
    </div>
  );
}

function Shell() {
  // The Admin CRM is a standalone workspace: hide public-site chrome there.
  const { pathname } = useLocation();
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
          <Suspense fallback={<RouteLoader />}>
            <div id="main-content" tabIndex={-1} className="outline-none">
            <ErrorBoundary key={pathname}><Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/products/:slug" element={<ProductDetailPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/category/:slug" element={<CategoryPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/process" element={<ProcessPage />} />
              <Route path="/bulk-quote" element={<BulkQuotePage />} />
              <Route path="/quality" element={<QualityPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/buyer" element={<BuyerPortalPage />} />
              <Route path="/blog" element={<BlogListPage />} />
              <Route path="/blog/:slug" element={<BlogDetailPage />} />
              <Route path="/privacy" element={<LegalPage />} />
              <Route path="/terms" element={<LegalPage />} />
              <Route path="/shipping-returns" element={<LegalPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order/success" element={<OrderStatusPage outcome="success" />} />
              <Route path="/order/failed" element={<OrderStatusPage outcome="failed" />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/admin/content" element={<AdminContentPage />} />
              <Route path="/admin/crm" element={<AdminCrmPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes></ErrorBoundary>
            </div>
          </Suspense>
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

export default function App() {
  return (
    <BrowserRouter>
      <QuoteProvider>
        <CartProvider>
          <Shell />
        </CartProvider>
      </QuoteProvider>
    </BrowserRouter>
  );
}
