import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QuoteProvider } from './context/QuoteContext';
import Navbar from './components/Navbar';
import QuoteDrawer from './components/QuoteDrawer';
import SampleKitModal from './components/SampleKitModal';
import CompareDrawer from './components/CompareDrawer';
import MobileQuickBar from './components/MobileQuickBar';
import WhatsAppButton from './components/WhatsAppButton';
import HomePage from './pages/HomePage';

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
        <div className="min-h-screen bg-cream text-charcoal">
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
          <QuoteDrawer />
          <SampleKitModal />
          <CompareDrawer />
          <MobileQuickBar />
          <div className="hidden sm:block">
            <WhatsAppButton />
          </div>
        </div>
      </QuoteProvider>
    </BrowserRouter>
  );
}
