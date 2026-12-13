'use client';

import { useCallback, useEffect, useState } from 'react';
import { LogOut, UserCheck } from 'lucide-react';
import { apiRequest } from '@/lib/client/api';
import BuyerAuth from '@/components/buyer/BuyerAuth';
import BuyerDashboard from '@/components/buyer/BuyerDashboard';
import { useQuote } from '@/context/QuoteContext';
import SeoHead from '@/components/SeoHead';
import Footer from '@/components/Footer';

export default function BuyerPortalPage() {
  const { buyerToken, setBuyerToken, t } = useQuote();
  const [buyer, setBuyer] = useState(null);
  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState('login');
  const [authError, setAuthError] = useState('');

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    name: '',
    companyName: '',
    email: '',
    phone: '',
    country: 'United States',
    password: '',
  });

  const [orders, setOrders] = useState({
    quotes: [],
    sampleOrders: [],
    customBlends: [],
    enquiries: [],
  });
  const [products, setProducts] = useState([]);
  const [blogs, setBlogs] = useState([]);

  const fetchBuyerData = useCallback(async (tok) => {
    const [meRes, ordRes, prodRes] = await Promise.all([
      apiRequest('/api/buyer/me', { token: tok }),
      apiRequest('/api/buyer/orders', { token: tok }),
      apiRequest('/api/products'),
    ]);
    setBuyer(meRes.buyer);
    setOrders(ordRes);
    setProducts(prodRes.products || []);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    apiRequest('/api/blogs?limit=3')
      .then((res) => setBlogs(res.blogs || []))
      .catch(() => {});

    apiRequest('/api/buyer/session', { token: buyerToken })
      .then((sess) => {
        if (!sess?.authenticated) {
          setBuyer(null);
          return null;
        }
        return fetchBuyerData(buyerToken);
      })
      .catch(() => {
        setBuyerToken('');
        setBuyer(null);
      })
      .finally(() => setChecking(false));
  }, [buyerToken, fetchBuyerData, setBuyerToken]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await apiRequest('/api/buyer/login', {
        method: 'POST',
        body: loginForm,
      });
      setBuyerToken(res.token);
      setBuyer(res.buyer);
      fetchBuyerData(res.token).catch(() => {});
    } catch (err) {
      setAuthError(err.message || 'Sign in failed');
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await apiRequest('/api/buyer/register', {
        method: 'POST',
        body: regForm,
      });
      setBuyerToken(res.token);
      setBuyer(res.buyer);
      fetchBuyerData(res.token).catch(() => {});
    } catch (err) {
      setAuthError(err.message || 'Registration failed');
    }
  };

  return (
    <main>
      <SeoHead
        title="International B2B Buyer Portal | NutraGen Agro Tech"
        description="Sign in to track your bulk botanical quotes, download official Proforma PDFs, monitor R&D sample dispatches, and trigger 1-click reorders."
      />

      <section className="relative overflow-hidden bg-gradient-to-br from-forest-dark via-forest to-forest-light py-10 text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-leaf/25 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold text-harvest">
                <UserCheck className="h-3.5 w-3.5" />
                Importer &amp; Formulator Account
              </span>
              <h1 className="mt-2 font-heading text-3xl font-extrabold sm:text-4xl">
                {t('buyerHeading')}
              </h1>
            </div>
            {buyer && (
              <button
                type="button"
                onClick={async () => {
                  await apiRequest('/api/buyer/logout', { method: 'POST' }).catch(() => {});
                  setBuyerToken('');
                  setBuyer(null);
                  setMode('login');
                  setLoginForm({ email: '', password: '' });
                  setRegForm({
                    name: '',
                    companyName: '',
                    email: '',
                    phone: '',
                    country: 'United States',
                    password: '',
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white/25"
              >
                <LogOut className="h-4 w-4" />
                Sign Out ({buyer.email})
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {checking ? (
          <div role="status" className="py-16 text-center text-sm font-bold text-forest">
            Loading buyer account...
          </div>
        ) : !buyer ? (
          <BuyerAuth
            mode={mode}
            setMode={setMode}
            authError={authError}
            setAuthError={setAuthError}
            loginForm={loginForm}
            setLoginForm={setLoginForm}
            regForm={regForm}
            setRegForm={setRegForm}
            onLogin={handleLogin}
            onRegister={handleRegister}
          />
        ) : (
          <BuyerDashboard buyer={buyer} orders={orders} products={products} />
        )}
      </section>

      <Footer latestBlogs={blogs} />
    </main>
  );
}
