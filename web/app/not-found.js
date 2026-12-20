import { Link } from '@/components/router-compat';
import { Home, Search } from 'lucide-react';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'Page Not Found',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <>
      <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-20 text-center">
        <span className="font-heading text-7xl font-extrabold text-forest/20">404</span>
        <h1 className="mt-4 font-heading text-2xl font-extrabold text-forest sm:text-3xl">
          This page has wandered off the farm
        </h1>
        <p className="mt-2 max-w-md text-sm text-charcoal-muted">
          The page you're looking for doesn't exist or may have moved. Try one of these instead:
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-xs font-bold text-white"
          >
            <Home className="h-4 w-4" />
            Back to Home
          </Link>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-6 py-3 text-xs font-bold text-forest"
          >
            <Search className="h-4 w-4" />
            Browse Products
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
