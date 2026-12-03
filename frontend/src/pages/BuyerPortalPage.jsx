import { useCallback, useEffect, useState } from 'react';
import {
  FileDown,
  FlaskConical,
  LogOut,
  Package,
  RefreshCw,
  ShoppingBag,
  UserCheck,
} from 'lucide-react';
import { apiRequest, getApiUrl } from '../lib/api';
import { useQuote } from '../context/QuoteContext';
import SeoHead from '../components/SeoHead';
import Footer from '../components/Footer';

export default function BuyerPortalPage() {
  const { buyerToken, setBuyerToken, reorderQuoteItems, formatPrice, t } = useQuote();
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
    } catch (err) {
      setAuthError(err.message || 'Registration failed');
    }
  };

  return (
    <main>
      <SeoHead
        title="International B2B Buyer Portal | Neutrazine Agrotec"
        description="Sign in to track your bulk botanical quotes, download official Proforma PDFs, monitor R&D sample dispatches, and trigger 1-click reorders."
      />

      <section className="bg-gradient-to-br from-forest to-forest-dark py-12 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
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

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {checking ? (
          <div className="py-12 text-center text-sm font-bold text-forest">
            Loading buyer account...
          </div>
        ) : !buyer ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-forest/15 bg-white p-8 shadow-elevated">
            <div className="flex gap-2 rounded-full bg-cream p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setAuthError('');
                }}
                className={`flex-1 rounded-full py-2 text-xs font-extrabold transition ${
                  mode === 'login' ? 'bg-forest text-white' : 'text-forest'
                }`}
              >
                Buyer Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setAuthError('');
                }}
                className={`flex-1 rounded-full py-2 text-xs font-extrabold transition ${
                  mode === 'register' ? 'bg-forest text-white' : 'text-forest'
                }`}
              >
                Create Importer Account
              </button>
            </div>

            {authError && (
              <div className="mt-4 rounded-2xl bg-red-50 p-3 text-xs font-semibold text-red-700">
                {authError}
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <p className="text-xs text-charcoal-muted">
                  Use the same business email used on your bulk quotes or sample kit requests to
                  sync all past Proforma PDFs &amp; 1-click reorders automatically.
                </p>
                <input
                  required
                  type="email"
                  placeholder="Business Email *"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  className="w-full rounded-2xl border border-forest/15 bg-cream/40 px-4 py-3 text-sm outline-none focus:border-leaf"
                />
                <input
                  required
                  type="password"
                  placeholder="Password *"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  className="w-full rounded-2xl border border-forest/15 bg-cream/40 px-4 py-3 text-sm outline-none focus:border-leaf"
                />
                <button
                  type="submit"
                  className="w-full rounded-full bg-harvest py-3.5 font-heading text-sm font-extrabold text-white shadow-soft hover:bg-harvest-dark"
                >
                  Access Buyer Portal
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="mt-6 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Full Name *"
                    value={regForm.name}
                    onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                    className="rounded-xl border border-forest/15 bg-cream/40 px-3.5 py-2.5 text-xs"
                  />
                  <input
                    required
                    placeholder="Company Name *"
                    value={regForm.companyName}
                    onChange={(e) => setRegForm({ ...regForm, companyName: e.target.value })}
                    className="rounded-xl border border-forest/15 bg-cream/40 px-3.5 py-2.5 text-xs"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Business Email *"
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    className="rounded-xl border border-forest/15 bg-cream/40 px-3.5 py-2.5 text-xs"
                  />
                  <input
                    required
                    placeholder="Phone / WhatsApp *"
                    value={regForm.phone}
                    onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                    className="rounded-xl border border-forest/15 bg-cream/40 px-3.5 py-2.5 text-xs"
                  />
                </div>
                <input
                  required
                  placeholder="Country (e.g. USA, Germany, UAE) *"
                  value={regForm.country}
                  onChange={(e) => setRegForm({ ...regForm, country: e.target.value })}
                  className="w-full rounded-xl border border-forest/15 bg-cream/40 px-3.5 py-2.5 text-xs"
                />
                <input
                  required
                  type="password"
                  placeholder="Password (min 8 chars) *"
                  value={regForm.password}
                  onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                  className="w-full rounded-xl border border-forest/15 bg-cream/40 px-3.5 py-2.5 text-xs"
                />
                <button
                  type="submit"
                  className="w-full rounded-full bg-forest py-3.5 font-heading text-sm font-extrabold text-white shadow-soft hover:bg-forest-light"
                >
                  Register Importer Account
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold uppercase tracking-wider text-leaf">
                  Welcome Back, {buyer.companyName} ({buyer.country})
                </div>
                {buyer.contractDiscountPct > 0 && (
                  <span className="rounded-full bg-harvest px-3.5 py-1 text-xs font-extrabold text-white">
                    Negotiated Contract Tier: {buyer.contractDiscountPct}% Off Active
                  </span>
                )}
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-4">
                <div className="rounded-2xl bg-cream/70 p-4">
                  <div className="text-xs text-charcoal-muted">Bulk Quotes</div>
                  <div className="mt-1 font-heading text-2xl font-extrabold text-forest">
                    {orders.quotes.length}
                  </div>
                </div>
                <div className="rounded-2xl bg-cream/70 p-4">
                  <div className="text-xs text-charcoal-muted">R&amp;D Sample Kits</div>
                  <div className="mt-1 font-heading text-2xl font-extrabold text-forest">
                    {orders.sampleOrders.length}
                  </div>
                </div>
                <div className="rounded-2xl bg-cream/70 p-4">
                  <div className="text-xs text-charcoal-muted">Custom OEM Blends</div>
                  <div className="mt-1 font-heading text-2xl font-extrabold text-forest">
                    {orders.customBlends.length}
                  </div>
                </div>
                <div className="rounded-2xl bg-cream/70 p-4">
                  <div className="text-xs text-charcoal-muted">Trade Enquiries</div>
                  <div className="mt-1 font-heading text-2xl font-extrabold text-forest">
                    {orders.enquiries.length}
                  </div>
                </div>
              </div>
            </div>

            {/* Past Quotes with 1-Click Reorder */}
            <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
              <div className="flex items-center gap-2 font-heading text-lg font-extrabold text-forest">
                <ShoppingBag className="h-5 w-5 text-harvest" />
                Container &amp; Bulk Quotes (1-Click Reorder)
              </div>
              {orders.quotes.length === 0 ? (
                <p className="mt-3 text-xs text-charcoal-muted">
                  No quotes found for {buyer.email} yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {orders.quotes.map((q) => (
                    <div
                      key={q._id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-forest/10 bg-cream/40 p-4 text-xs"
                    >
                      <div>
                        <div className="font-heading text-sm font-extrabold text-forest">
                          {q.quoteCode} • {q.incoterm || q.destination} ({q.packaging})
                        </div>
                        <div className="mt-1 text-charcoal-muted">
                          {(q.items || [])
                            .map((i) => `${i.productName} (${i.quantityKg}kg)`)
                            .join(', ')}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-leaf-light px-3 py-1 font-bold text-leaf">
                          {q.status} • {formatPrice(q.totalEstimatedInr, 0)}
                        </span>
                        <a
                          href={getApiUrl(
                            `/api/quotes/${q.quoteCode}/proforma.pdf?email=${encodeURIComponent(q.email)}`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-forest/20 bg-white px-3 py-1.5 font-bold text-forest hover:bg-forest hover:text-white"
                        >
                          <FileDown className="h-3.5 w-3.5" />
                          Proforma PDF
                        </a>
                        <button
                          type="button"
                          onClick={() => reorderQuoteItems(q.items, products)}
                          className="inline-flex items-center gap-1 rounded-full bg-harvest px-3.5 py-1.5 font-bold text-white hover:bg-harvest-dark"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          1-Click Reorder
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sample Kits & Custom Blends */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
                <div className="flex items-center gap-2 font-heading text-base font-extrabold text-forest">
                  <Package className="h-4 w-4 text-leaf" />
                  R&amp;D Sample Kits
                </div>
                <div className="mt-4 space-y-2.5 text-xs">
                  {orders.sampleOrders.length === 0 ? (
                    <p className="text-charcoal-muted">No sample kit orders yet.</p>
                  ) : (
                    orders.sampleOrders.map((s) => (
                      <div key={s._id} className="rounded-2xl bg-cream/50 p-3.5">
                        <div className="flex justify-between font-bold text-forest">
                          <span>{s.sampleCode}</span>
                          <span className="text-harvest">{s.status}</span>
                        </div>
                        <div className="mt-1 text-charcoal-muted">
                          {(s.selectedProducts || []).join(' • ')}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
                <div className="flex items-center gap-2 font-heading text-base font-extrabold text-forest">
                  <FlaskConical className="h-4 w-4 text-harvest" />
                  Custom OEM Formulations
                </div>
                <div className="mt-4 space-y-2.5 text-xs">
                  {orders.customBlends.length === 0 ? (
                    <p className="text-charcoal-muted">No custom blend RFQs yet.</p>
                  ) : (
                    orders.customBlends.map((b) => (
                      <div key={b._id} className="rounded-2xl bg-cream/50 p-3.5">
                        <div className="flex justify-between font-bold text-forest">
                          <span>
                            {b.blendCode} ({b.quantityKg} kg)
                          </span>
                          <span className="text-leaf">{b.status}</span>
                        </div>
                        <div className="mt-1 text-charcoal-muted">
                          {(b.components || [])
                            .map((c) => `${c.percentage}% ${c.productName}`)
                            .join(' + ')}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      <Footer latestBlogs={blogs} />
    </main>
  );
}
