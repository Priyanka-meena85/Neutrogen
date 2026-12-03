import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QuoteProvider } from './context/QuoteContext';
import Navbar from './components/Navbar';
import MobileQuickBar from './components/MobileQuickBar';
import HomePage from './pages/HomePage';

const QuoteDrawer = lazy(() => import('./components/QuoteDrawer'));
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

function RouteLoader() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-24 text-center text-sm font-bold text-forest">
      Loading page...
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <QuoteProvider>
        <div className="min-h-screen bg-cream pb-20 text-charcoal sm:pb-0">
          <Navbar />
          <Suspense fallback={<RouteLoader />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/products/:slug" element={<ProductDetailPage />} />
              <Route path="/process" element={<ProcessPage />} />
              <Route path="/bulk-quote" element={<BulkQuotePage />} />
              <Route path="/quality" element={<QualityPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/buyer" element={<BuyerPortalPage />} />
              <Route path="/blog" element={<BlogListPage />} />
              <Route path="/blog/:slug" element={<BlogDetailPage />} />
              <Route path="/admin" element={<AdminPage />} />
            </Routes>
          </Suspense>
          <Suspense fallback={null}>
            <QuoteDrawer />
            <SampleKitModal />
            <CompareDrawer />
          </Suspense>
          <MobileQuickBar />
          <div className="hidden sm:block">
            <Suspense fallback={null}>
              <WhatsAppButton />
            </Suspense>
          </div>
        </div>
      </QuoteProvider>
    </BrowserRouter>
  );
}
