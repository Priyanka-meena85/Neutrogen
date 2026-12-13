'use client';

import LeadFollowUp from '@/components/admin/LeadFollowUp';
import FulfilmentEditor from '@/components/admin/FulfilmentEditor';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookText,
  Contact,
  Copy,
  Download,
  Eye,
  FileDown,
  FileSpreadsheet,
  FlaskConical,
  Kanban,
  Lock,
  Menu,
  MessageSquare,
  LineChart,
  LogOut,
  Mail,
  Package,
  Plane,
  Plus,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  apiRequest,
  clearLegacyStoredTokens,
  getApiUrl,
} from '@/lib/client/api';
import SeoHead from '@/components/SeoHead';
import { CATEGORIES } from '@/lib/client/categories';
import BlogSeoEditor from '@/components/admin/BlogSeoEditor';
import GlobalSeoPanel from '@/components/admin/GlobalSeoPanel';
import AdminDashboard from '@/components/admin/AdminDashboard';
import PipelineBoard from '@/components/admin/PipelineBoard';
import ProductBulkTools from '@/components/admin/ProductBulkTools';
import CustomersPanel from '@/components/admin/CustomersPanel';
import ReportsPanel from '@/components/admin/ReportsPanel';
import InboxPanel from '@/components/admin/InboxPanel';

const ALL_TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3, roles: ['super_admin', 'export_sales', 'seo_editor'] },
  { id: 'pipeline', label: 'Pipeline', icon: Kanban, roles: ['super_admin', 'export_sales'] },
  { id: 'customers', label: 'Customers', icon: Contact, roles: ['super_admin', 'export_sales'] },
  { id: 'inbox', label: 'Messages', icon: MessageSquare, roles: ['super_admin', 'export_sales'] },
  { id: 'reports', label: 'Reports', icon: LineChart, roles: ['super_admin', 'export_sales'] },
  { id: 'enquiries', label: 'Enquiries', icon: Mail, roles: ['super_admin', 'export_sales'] },
  { id: 'quotes', label: 'Quotes', icon: FileSpreadsheet, roles: ['super_admin', 'export_sales'] },
  { id: 'samples', label: 'Sample Kits', icon: Plane, roles: ['super_admin', 'export_sales'] },
  { id: 'blends', label: 'OEM Blends', icon: FlaskConical, roles: ['super_admin', 'export_sales'] },
  { id: 'tours', label: 'Plant Tours', icon: Video, roles: ['super_admin', 'export_sales'] },
  { id: 'products', label: 'Products', icon: Package, roles: ['super_admin', 'export_sales'] },
  { id: 'blogs', label: 'Blogs & SEO', icon: BookText, roles: ['super_admin', 'seo_editor'] },
  { id: 'settings', label: 'Settings', icon: Settings, roles: ['super_admin', 'export_sales', 'seo_editor'] },
];

export default function AdminPage() {
  // Session authentication relies on HttpOnly cookie (never persisted in localStorage)
  const [token, setToken] = useState('');
  const [admin, setAdmin] = useState(null);
  const [paymentSandboxActive, setPaymentSandboxActive] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [mfaChallengeToken, setMfaChallengeToken] = useState('');
  const [mfaLoginCode, setMfaLoginCode] = useState('');
  const [mfaSetup, setMfaSetup] = useState(null);
  const [mfaVerifyCode, setMfaVerifyCode] = useState('');
  const [mfaDisablePw, setMfaDisablePw] = useState('');
  const [mfaMsg, setMfaMsg] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [sampleOrders, setSampleOrders] = useState([]);
  const [customBlends, setCustomBlends] = useState([]);
  const [plantTours, setPlantTours] = useState([]);
  const [liveAlert, setLiveAlert] = useState('');
  const [products, setProducts] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [blogCategories, setBlogCategories] = useState([]);
  const [inboxUnread, setInboxUnread] = useState(0);
  const [seo, setSeo] = useState(null);
  const [teamUsers, setTeamUsers] = useState([]);
  const [buyersList, setBuyersList] = useState([]);

  const [editingBlog, setEditingBlog] = useState(null);
  const [creatingBlog, setCreatingBlog] = useState(false);

  const [editingProduct, setEditingProduct] = useState(null);
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [productForm, setProductForm] = useState({
    name: '',
    botanicalName: '',
    hsCode: '1211.90',
    activeCompounds: '100% Pure Organic',
    category: 'Organic Botanicals',
    form: 'Powder',
    shortDescription: '',
    description: '',
    image: 'https://images.unsplash.com/photo-1557844352-761f2565b576?auto=format&fit=crop&w=900&q=80',
    imageAlt: '',
    shelfLife: '24 Months',
    moqKg: 50,
    pricePerKg: 450,
    moisturePercent: '< 4.8%',
    meshOrSize: '100 Mesh',
    rehydrationRatio: '1 : 8',
    inStock: true,
  });

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [contactForm, setContactForm] = useState({
    contactPhone: '',
    contactEmail: '',
    whatsappNumber: '',
    officeAddress: '',
    gstPlaceholder: '',
    cinPlaceholder: '',
  });
  const [contactMsg, setContactMsg] = useState('');

  const [teamForm, setTeamForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'export_sales',
  });
  const [teamMsg, setTeamMsg] = useState('');

  const role = admin?.role || 'super_admin';

  const visibleTabs = useMemo(
    () => ALL_TABS.filter((tab) => role === 'super_admin' || tab.roles.includes(role)),
    [role]
  );

  const loadAllAdminData = useCallback(async (authToken, userRole) => {
    const canSales = userRole === 'super_admin' || userRole === 'export_sales';
    const canSeo = userRole === 'super_admin' || userRole === 'seo_editor';
    const isSuper = userRole === 'super_admin';

    const [statsRes, enqRes, quoteRes, sampleRes, blendRes, tourRes, prodRes, blogRes, blogCatRes, seoRes, usersRes, buyersRes] =
      await Promise.all([
        apiRequest('/api/admin/stats', { token: authToken }),
        canSales ? apiRequest('/api/admin/enquiries', { token: authToken }) : Promise.resolve({ enquiries: [] }),
        canSales ? apiRequest('/api/admin/quotes', { token: authToken }) : Promise.resolve({ quotes: [] }),
        canSales ? apiRequest('/api/admin/sample-kits', { token: authToken }) : Promise.resolve({ sampleOrders: [] }),
        canSales ? apiRequest('/api/admin/custom-blends', { token: authToken }) : Promise.resolve({ customBlends: [] }),
        canSales ? apiRequest('/api/admin/plant-tours', { token: authToken }) : Promise.resolve({ plantTours: [] }),
        canSales ? apiRequest('/api/admin/products', { token: authToken }) : Promise.resolve({ products: [] }),
        canSeo ? apiRequest('/api/admin/blogs', { token: authToken }) : Promise.resolve({ blogs: [] }),
        canSeo ? apiRequest('/api/admin/blog-categories', { token: authToken }) : Promise.resolve({ categories: [] }),
        canSeo ? apiRequest('/api/admin/seo', { token: authToken }) : Promise.resolve({ seo: null }),
        isSuper ? apiRequest('/api/admin/users', { token: authToken }) : Promise.resolve({ users: [] }),
        isSuper ? apiRequest('/api/admin/buyers', { token: authToken }) : Promise.resolve({ buyers: [] }),
      ]);

    setStats(statsRes.stats);
    setAuditLogs(statsRes.recentAuditLogs || []);
    setEnquiries(enqRes.enquiries || []);
    setQuotes(quoteRes.quotes || []);
    setSampleOrders(sampleRes.sampleOrders || []);
    setCustomBlends(blendRes.customBlends || []);
    setPlantTours(tourRes.plantTours || []);
    setProducts(prodRes.products || []);
    setBlogs(blogRes.blogs || []);
    setBlogCategories((blogCatRes.categories || []).map((c) => c.name));
    setTeamUsers(usersRes.users || []);
    setBuyersList(buyersRes.buyers || []);
    setSeo(seoRes.seo);
    if (seoRes.seo) {
      setContactForm({
        contactPhone: seoRes.seo.contactPhone || '',
        contactEmail: seoRes.seo.contactEmail || '',
        whatsappNumber: seoRes.seo.whatsappNumber || '',
        officeAddress: seoRes.seo.officeAddress || '',
        gstPlaceholder: seoRes.seo.gstPlaceholder || '',
        cinPlaceholder: seoRes.seo.cinPlaceholder || '',
      });
    }
  }, []);

  useEffect(() => {
    clearLegacyStoredTokens();
    apiRequest('/api/admin/session', { token })
      .then((res) => {
        if (!res?.authenticated || !res?.admin) {
          setAdmin(null);
          return null;
        }
        setAdmin(res.admin);
        setPaymentSandboxActive(Boolean(res.paymentSandboxActive));
        return loadAllAdminData(token, res.admin.role);
      })
      .catch(() => {
        setToken('');
        setAdmin(null);
      })
      .finally(() => setCheckingAuth(false));
  }, [token, loadAllAdminData]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await apiRequest('/api/admin/login', {
        method: 'POST',
        body: loginForm,
      });
      if (res.mfaRequired && res.mfaChallengeToken) {
        setMfaChallengeToken(res.mfaChallengeToken);
        return;
      }
      setToken(res.token || '');
      setAdmin(res.admin);
    } catch (err) {
      setLoginError(err.message || 'Invalid credentials');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleMfaLogin = async (e) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await apiRequest('/api/admin/login/mfa', {
        method: 'POST',
        body: { mfaChallengeToken, code: mfaLoginCode },
      });
      setMfaChallengeToken('');
      setMfaLoginCode('');
      setToken(res.token || '');
      setAdmin(res.admin);
    } catch (err) {
      setLoginError(err.message || 'Invalid 6-digit MFA code');
    } finally {
      setLoggingIn(false);
    }
  };

  useEffect(() => {
    if (!admin) return undefined;
    const streamUrl = getApiUrl('/api/admin/stream');
    const es = new EventSource(streamUrl, { withCredentials: true });
    es.onmessage = (e) => {
      try {
        const evt = JSON.parse(e.data);
        if (evt.type && evt.type !== 'CONNECTED') {
          setLiveAlert(evt.summary);
          loadAllAdminData(token, admin.role).catch(() => {});
          setTimeout(() => setLiveAlert(''), 6000);
        }
      } catch {}
    };
    return () => es.close();
  }, [admin, token, loadAllAdminData]);

  useEffect(() => {
    if (!admin || !['super_admin', 'export_sales'].includes(admin.role)) return;
    apiRequest('/api/admin/crm/messages', { token })
      .then((res) => setInboxUnread(res.unread || 0))
      .catch(() => {});
  }, [admin, token, liveAlert]);

  const refreshAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const res = await apiRequest('/api/admin/analytics', { token });
      setAnalytics(res);
    } catch {
      // keep last good snapshot
    } finally {
      setAnalyticsLoading(false);
    }
  }, [token]);

  // Real-time data: poll KPIs every 20s while the tab is visible
  useEffect(() => {
    if (!admin) return undefined;
    refreshAnalytics();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') refreshAnalytics();
    }, 20000);
    return () => clearInterval(timer);
  }, [admin, refreshAnalytics]);

  // Security: auto sign-out after 20 minutes of inactivity
  useEffect(() => {
    if (!admin) return undefined;
    let timer;
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        await apiRequest('/api/admin/logout', { method: 'POST' }).catch(() => {});
        setToken('');
        setAdmin(null);
        setLoginError('Signed out automatically after 20 minutes of inactivity.');
      }, 20 * 60 * 1000);
    };
    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, arm, { passive: true }));
    arm();
    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, arm));
    };
  }, [admin]);

  const handleLogout = async () => {
    await apiRequest('/api/admin/logout', { method: 'POST' }).catch(() => {});
    setToken('');
    setAdmin(null);
  };

  const handleExportCsv = async () => {
    const res = await fetch(getApiUrl('/api/admin/enquiries/export'), {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'neutrazine-enquiries.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBackup = async () => {
    const res = await fetch(getApiUrl('/api/admin/backup'), {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      window.alert('Backup failed. Please sign in again and retry.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neutrazine-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateEnquiryStatus = async (id, status) => {
    const res = await apiRequest(`/api/admin/enquiries/${id}`, {
      method: 'PATCH',
      body: { status },
      token,
    });
    setEnquiries((prev) => prev.map((e) => (e._id === id ? res.enquiry : e)));
  };

  const deleteEnquiry = async (id) => {
    if (!window.confirm('Delete this enquiry permanently?')) return;
    await apiRequest(`/api/admin/enquiries/${id}`, { method: 'DELETE', token });
    setEnquiries((prev) => prev.filter((e) => e._id !== id));
  };

  const updateQuoteStatus = async (id, status) => {
    const res = await apiRequest(`/api/admin/quotes/${id}`, {
      method: 'PATCH',
      body: { status },
      token,
    });
    setQuotes((prev) => prev.map((q) => (q._id === id ? res.quote : q)));
  };

  const updateSampleStatus = async (id, status) => {
    const res = await apiRequest(`/api/admin/sample-kits/${id}`, {
      method: 'PATCH',
      body: { status },
      token,
    });
    setSampleOrders((prev) => prev.map((s) => (s._id === id ? res.sampleOrder : s)));
  };

  const updateBlendStatus = async (id, status) => {
    const res = await apiRequest(`/api/admin/custom-blends/${id}`, {
      method: 'PATCH',
      body: { status },
      token,
    });
    setCustomBlends((prev) => prev.map((b) => (b._id === id ? res.customBlend : b)));
  };

  const updateTourStatus = async (id, status) => {
    const res = await apiRequest(`/api/admin/plant-tours/${id}`, {
      method: 'PATCH',
      body: { status },
      token,
    });
    setPlantTours((prev) => prev.map((t) => (t._id === id ? res.plantTour : t)));
  };

  const openProductEditor = (prod) => {
    if (prod) {
      setEditingProduct(prod);
      setProductForm({
        name: prod.name,
        botanicalName: prod.botanicalName || '',
        hsCode: prod.hsCode || '1211.90',
        activeCompounds: prod.activeCompounds || '100% Pure Organic',
        category: prod.category,
        form: prod.form,
        shortDescription: prod.shortDescription,
        description: prod.description,
        image: prod.image,
        imageAlt: prod.imageAlt,
        shelfLife: prod.shelfLife,
        moqKg: prod.moqKg,
        pricePerKg: prod.pricePerKg,
        moisturePercent: prod.moisturePercent,
        meshOrSize: prod.meshOrSize,
        rehydrationRatio: prod.rehydrationRatio,
        inStock: Boolean(prod.inStock),
      });
    } else {
      setEditingProduct(null);
      setProductForm({
        name: '',
        botanicalName: '',
        hsCode: '1211.90',
        activeCompounds: '100% Pure Organic',
        category: 'Organic Botanicals',
        form: 'Powder',
        shortDescription: '',
        description: '',
        image: 'https://images.unsplash.com/photo-1557844352-761f2565b576?auto=format&fit=crop&w=900&q=80',
        imageAlt: '',
        shelfLife: '24 Months',
        moqKg: 50,
        pricePerKg: 450,
        moisturePercent: '< 4.8%',
        meshOrSize: '100 Mesh',
        rehydrationRatio: '1 : 8',
        inStock: true,
      });
    }
    setProductFormOpen(true);
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    const payload = {
      ...productForm,
      imageAlt: productForm.imageAlt || `${productForm.name} by NutraGen Agro Tech`,
      uses: editingProduct?.uses || ['Capsules & Tablets', 'Functional Beverages'],
      packagingOptions: editingProduct?.packagingOptions || ['500g', '1kg', '5kg', '25kg Bulk'],
      applications: editingProduct?.applications || ['Capsules & Tablets'],
      gradeOptions: editingProduct?.gradeOptions || [],
    };

    if (editingProduct) {
      await apiRequest(`/api/admin/products/${editingProduct._id}`, {
        method: 'PUT',
        body: payload,
        token,
      });
    } else {
      await apiRequest('/api/admin/products', {
        method: 'POST',
        body: payload,
        token,
      });
    }
    setProductFormOpen(false);
    await loadAllAdminData(token, role);
  };

  const deleteProduct = async (id) => {
    if (!window.confirm('Delete this product from catalog?')) return;
    await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE', token });
    setProducts((prev) => prev.filter((p) => p._id !== id));
  };

  const duplicateProduct = async (id) => {
    await apiRequest(`/api/admin/crm/products/${id}/duplicate`, { method: 'POST', token });
    await loadAllAdminData(token, role);
  };

  const deleteBlog = async (id) => {
    if (!window.confirm('Delete this blog article permanently?')) return;
    await apiRequest(`/api/admin/blogs/${id}`, { method: 'DELETE', token });
    setBlogs((prev) => prev.filter((b) => b._id !== id));
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwMsg('');
    try {
      const res = await apiRequest('/api/admin/settings/password', {
        method: 'PUT',
        body: pwForm,
        token,
      });
      setStoredAdminToken(res.token);
      setToken(res.token);
      setPwForm({ currentPassword: '', newPassword: '' });
      setPwMsg('Password rotated successfully. Prior sessions invalidated.');
    } catch (err) {
      setPwMsg(err.message || 'Failed to update password');
    }
  };

  const handleContactSave = async (e) => {
    e.preventDefault();
    setContactMsg('');
    try {
      const res = await apiRequest('/api/admin/settings/contact', {
        method: 'PUT',
        body: contactForm,
        token,
      });
      setSeo(res.seo);
      setContactMsg('Company contact details updated!');
    } catch (err) {
      setContactMsg(err.message || 'Failed to update contact details');
    }
  };

  const handleCreateTeamUser = async (e) => {
    e.preventDefault();
    setTeamMsg('');
    try {
      const res = await apiRequest('/api/admin/users', {
        method: 'POST',
        body: teamForm,
        token,
      });
      setTeamUsers((prev) => [res.user, ...prev]);
      setTeamForm({ name: '', email: '', password: '', role: 'export_sales' });
      setTeamMsg(`Added ${res.user.email} (${res.user.role})`);
    } catch (err) {
      setTeamMsg(err.message || 'Failed to create team user');
    }
  };

  const deleteTeamUser = async (id) => {
    if (!window.confirm('Revoke this team member account?')) return;
    await apiRequest(`/api/admin/users/${id}`, { method: 'DELETE', token });
    setTeamUsers((prev) => prev.filter((u) => u._id !== id));
  };

  const updateBuyerContractDiscount = async (buyerId, contractDiscountPct) => {
    const res = await apiRequest(`/api/admin/buyers/${buyerId}`, {
      method: 'PATCH',
      body: { contractDiscountPct: Number(contractDiscountPct) },
      token,
    });
    setBuyersList((prev) => prev.map((b) => (b._id === buyerId ? res.buyer : b)));
  };

  if (checkingAuth) {
    return (
      <div className="py-24 text-center text-sm font-bold text-forest">
        Verifying admin session...
      </div>
    );
  }

  if (!admin) {
    return (
      <main className="flex min-h-[82vh] items-center justify-center px-4 py-12">
        <SeoHead title="Admin Login | NutraGen Agro Tech Pvt. Ltd." />
        <div className="w-full max-w-md rounded-3xl border border-forest/15 bg-white p-8 shadow-elevated">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest text-harvest">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-heading text-xl font-extrabold text-forest">
                NutraGen Admin &amp; SEO CMS
              </h1>
              <p className="text-xs text-charcoal-muted">JWT + Role-Based Access Control</p>
            </div>
          </div>

          {mfaChallengeToken ? (
            <form onSubmit={handleMfaLogin} className="mt-6 space-y-4">
              {loginError && (
                <div className="rounded-2xl bg-red-50 p-3 text-xs font-semibold text-red-700">
                  {loginError}
                </div>
              )}
              <div className="rounded-2xl bg-leaf-light/60 p-3.5 text-xs font-semibold text-forest">
                Two-Factor Authentication (TOTP) is active for <strong>{loginForm.email}</strong>.
              </div>
              <div>
                <label className="text-xs font-bold text-forest">6-Digit Authenticator Code</label>
                <input
                  required
                  maxLength={6}
                  value={mfaLoginCode}
                  onChange={(e) => setMfaLoginCode(e.target.value)}
                  placeholder="123456"
                  className="mt-1.5 w-full rounded-2xl border border-forest/15 bg-cream/40 px-4 py-3 text-center font-mono text-lg font-extrabold tracking-widest outline-none focus:border-leaf"
                />
              </div>
              <button
                type="submit"
                disabled={loggingIn}
                className="w-full rounded-full bg-forest py-3.5 font-heading text-sm font-extrabold text-white shadow-soft"
              >
                {loggingIn ? 'Verifying 2FA...' : 'Verify & Open Dashboard'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMfaChallengeToken('');
                  setMfaLoginCode('');
                }}
                className="w-full text-center text-xs font-bold text-charcoal-muted hover:text-forest"
              >
                Back to Email Login
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              {loginError && (
                <div className="rounded-2xl bg-red-50 p-3 text-xs font-semibold text-red-700">
                  {loginError}
                </div>
              )}
              <div>
                <label className="text-xs font-bold text-forest">Admin Email</label>
                <input
                  required
                  type="email"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  placeholder="admin@nutragenagrotech.com"
                  className="mt-1.5 w-full rounded-2xl border border-forest/15 bg-cream/40 px-4 py-3 text-sm outline-none focus:border-leaf"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-forest">Password</label>
                <input
                  required
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="Enter admin password"
                  className="mt-1.5 w-full rounded-2xl border border-forest/15 bg-cream/40 px-4 py-3 text-sm outline-none focus:border-leaf"
                />
              </div>
              <button
                type="submit"
                disabled={loggingIn}
                className="w-full rounded-full bg-forest py-3.5 font-heading text-sm font-extrabold text-white shadow-soft transition hover:bg-forest-light disabled:opacity-60"
              >
                {loggingIn ? 'Authenticating...' : 'Sign In Securely'}
              </button>
            </form>
          )}
        </div>
      </main>
    );
  }

  const activeLabel = visibleTabs.find((t) => t.id === activeTab)?.label || 'Dashboard';
  const goTab = (id) => {
    setActiveTab(id);
    setCreatingBlog(false);
    setEditingBlog(null);
    setMenuOpen(false);
  };

  return (
    <div className="min-h-screen lg:flex">
      <SeoHead title="Admin CRM | NutraGen Agro Tech" />

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-gradient-to-b from-forest-dark to-forest text-white shadow-elevated transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center justify-between px-5 py-5">
          <div>
            <div className="font-heading text-lg font-extrabold leading-none">NutraGen <span className="text-harvest">CRM</span></div>
            <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-cream/60">Export Command Center</div>
          </div>
          <button type="button" className="lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Admin sections">
          {visibleTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => goTab(tab.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-extrabold transition ${
                activeTab === tab.id ? 'bg-harvest text-forest-dark shadow-soft' : 'text-cream/80 hover:bg-white/10'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {tab.id === 'inbox' && inboxUnread > 0 && (
                <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-red-600">{inboxUnread}</span>
              )}
              {tab.id === 'enquiries' && analytics?.kpis?.newEnquiries > 0 && (
                <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-harvest-dark">{analytics.kpis.newEnquiries}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="space-y-2 border-t border-white/10 px-4 pt-4">
          <div className="text-[10px] font-extrabold uppercase tracking-widest text-cream/40">Workspaces</div>
          {(role === 'super_admin' || role === 'seo_editor') && (
            <a href="/admin/content" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-[11px] font-bold text-cream/80 hover:bg-white/10">
              <BookText className="h-3.5 w-3.5 text-harvest" /> Content Studio ↗
            </a>
          )}
          {(role === 'super_admin' || role === 'export_sales') && (
            <a href="/admin/crm" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-[11px] font-bold text-cream/80 hover:bg-white/10">
              <LineChart className="h-3.5 w-3.5 text-harvest" /> CRM Dashboard ↗
            </a>
          )}
        </div>
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-2 text-[11px] font-bold text-cream/80">
            <ShieldCheck className="h-4 w-4 text-harvest" />
            <span className="truncate">{admin.email}</span>
          </div>
          <div className="mt-1 text-[10px] font-extrabold uppercase tracking-wider text-harvest">{role.replace('_', ' ')}</div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-2 text-xs font-bold hover:bg-white/20"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>
      {menuOpen && <button type="button" aria-label="Close menu overlay" className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setMenuOpen(false)} />}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-forest/10 bg-white/90 px-4 py-3 backdrop-blur sm:px-6">
          <button type="button" className="rounded-lg border border-forest/15 p-2 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu className="h-4 w-4 text-forest" />
          </button>
          <h1 className="font-heading text-lg font-extrabold text-forest">{activeLabel}</h1>
          <span className="ml-auto hidden items-center gap-2 rounded-full bg-leaf-light px-3 py-1 text-[11px] font-extrabold text-forest sm:inline-flex">
            <span className="h-2 w-2 rounded-full bg-leaf" /> Secure session • auto sign-out 20 min
          </span>
        </header>

        <main className="px-4 pb-12 pt-2 sm:px-6">
      {paymentSandboxActive && (
        <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-extrabold text-amber-800 shadow-sm">
          ⚠ Payments are in sandbox mode — no real PayU merchant key/salt is configured, so every checkout auto-completes without charging a card. Add PAYU_MERCHANT_KEY and PAYU_SALT before taking real orders.
        </div>
      )}
      {liveAlert && (
        <div className="mt-4 rounded-2xl border border-leaf/30 bg-leaf-light px-4 py-3 text-xs font-extrabold text-forest shadow-sm">
          ● Live Feed Alert: {liveAlert}
        </div>
      )}

      {/* DASHBOARD */}
      {activeTab === 'dashboard' && (
        <AdminDashboard
          data={analytics}
          role={role}
          loading={analyticsLoading}
          onRefresh={refreshAnalytics}
          onNavigate={goTab}
          auditLogs={auditLogs}
        />
      )}

      {/* PIPELINE */}
      {activeTab === 'pipeline' && (
        <PipelineBoard
          enquiries={enquiries}
          quotes={quotes}
          onMoveEnquiry={updateEnquiryStatus}
          onMoveQuote={updateQuoteStatus}
        />
      )}

      {activeTab === 'customers' && <CustomersPanel token={token} />}
      {activeTab === 'inbox' && <InboxPanel token={token} onUnread={setInboxUnread} />}
      {activeTab === 'reports' && <ReportsPanel token={token} />}

      {/* ENQUIRIES */}
      {activeTab === 'enquiries' && (
        <div className="mt-6 rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-xl font-extrabold text-forest">
              Customer Enquiries ({enquiries.length})
            </h2>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2 text-xs font-bold text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            {admin?.role === 'super_admin' && (
              <button
                type="button"
                onClick={handleBackup}
                className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-4 py-2 text-xs font-bold text-forest hover:border-harvest"
              >
                <Download className="h-3.5 w-3.5" />
                Download full backup
              </button>
            )}
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-forest/10 text-charcoal-muted">
                  <th className="py-3 pr-4">ID</th>
                  <th className="py-3 pr-4">Contact</th>
                  <th className="py-3 pr-4">Company</th>
                  <th className="py-3 pr-4">Product &amp; Qty</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Follow-up</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10">
                {enquiries.map((enq) => (
                  <tr key={enq._id}>
                    <td className="py-3 pr-4 font-extrabold text-harvest">{enq.enquiryCode}</td>
                    <td className="py-3 pr-4">
                      <div className="font-bold text-forest">{enq.name}</div>
                      <div className="text-charcoal-muted">
                        {enq.email} • {enq.phone}
                      </div>
                    </td>
                    <td className="py-3 pr-4 font-semibold">{enq.companyName}</td>
                    <td className="py-3 pr-4">
                      <div>{enq.productInterest}</div>
                      <div className="text-charcoal-muted">{enq.quantity}</div>
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={enq.status}
                        onChange={(e) => updateEnquiryStatus(enq._id, e.target.value)}
                        className="rounded-xl border border-forest/15 bg-cream/60 px-2.5 py-1 font-bold text-forest"
                      >
                        <option value="New">New</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Qualified">Qualified</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </td>
                    <td className="py-3 pr-4 align-top">
                      <LeadFollowUp
                        key={`${enq._id}-${enq.updatedAt || ''}`}
                        enquiry={enq}
                        token={token}
                        onSaved={(u) => setEnquiries((prev) => prev.map((e) => (e._id === u._id ? u : e)))}
                      />
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteEnquiry(enq._id)}
                        className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                        aria-label="Delete enquiry"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {enquiries.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-charcoal-muted">
                      No enquiries submitted yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* QUOTES */}
      {activeTab === 'quotes' && (
        <div className="mt-6 rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
          <h2 className="font-heading text-xl font-extrabold text-forest">
            Bulk Quote Requests ({quotes.length})
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-forest/10 text-charcoal-muted">
                  <th className="py-3 pr-4">Quote ID</th>
                  <th className="py-3 pr-4">Company</th>
                  <th className="py-3 pr-4">Items</th>
                  <th className="py-3 pr-4">Incoterm / Pack</th>
                  <th className="py-3 pr-4">Est. Total</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Shipment</th>
                  <th className="py-3 text-right">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10">
                {quotes.map((q) => (
                  <tr key={q._id}>
                    <td className="py-3 pr-4 font-extrabold text-harvest">{q.quoteCode}</td>
                    <td className="py-3 pr-4">
                      <div className="font-bold text-forest">{q.companyName}</div>
                      <div className="text-charcoal-muted">
                        {q.contactName} • {q.email}
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      {(q.items || []).map((it, idx) => (
                        <div key={`${it.productId}-${idx}`}>
                          {it.productName} ({it.grade || 'Raw'}): <strong>{it.quantityKg}kg</strong>
                        </div>
                      ))}
                    </td>
                    <td className="py-3 pr-4">
                      {q.incoterm || q.destination} • {q.packaging}
                    </td>
                    <td className="py-3 pr-4 font-extrabold text-forest">
                      ₹{(q.totalEstimatedInr || 0).toLocaleString('en-IN')} ({q.currency || 'USD'})
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={q.status}
                        onChange={(e) => updateQuoteStatus(q._id, e.target.value)}
                        className="rounded-xl border border-forest/15 bg-cream/60 px-2.5 py-1 font-bold text-forest"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Quoted">Quoted</option>
                        <option value="Approved">Approved</option>
                      </select>
                    </td>
                    <td className="py-3 pr-4 align-top">
                      <FulfilmentEditor
                        key={`${q._id}-${q.updatedAt || ''}`}
                        quote={q}
                        token={token}
                        onSaved={(u) => setQuotes((prev) => prev.map((x) => (x._id === u._id ? u : x)))}
                      />
                    </td>
                    <td className="py-3 text-right">
                      <a
                        href={getApiUrl(
                          `/api/quotes/${q.quoteCode}/proforma.pdf?email=${encodeURIComponent(q.email)}`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-cream px-2.5 py-1 font-bold text-forest hover:bg-forest hover:text-white"
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        PDF
                      </a>
                    </td>
                  </tr>
                ))}
                {quotes.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-charcoal-muted">
                      No bulk quote requests yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SAMPLE KITS */}
      {activeTab === 'samples' && (
        <div className="mt-6 rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
          <h2 className="font-heading text-xl font-extrabold text-forest">
            International R&amp;D Sample Kit Orders ({sampleOrders.length})
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-forest/10 text-charcoal-muted">
                  <th className="py-3 pr-4">Sample ID</th>
                  <th className="py-3 pr-4">Buyer / Country</th>
                  <th className="py-3 pr-4">Selected Botanicals</th>
                  <th className="py-3 pr-4">Address</th>
                  <th className="py-3 pr-4">Payment / Tracking</th>
                  <th className="py-3 pr-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10">
                {sampleOrders.map((s) => (
                  <tr key={s._id}>
                    <td className="py-3 pr-4 font-extrabold text-harvest">{s.sampleCode}</td>
                    <td className="py-3 pr-4">
                      <div className="font-bold text-forest">{s.companyName}</div>
                      <div className="text-charcoal-muted">
                        {s.contactName} • {s.country} • {s.email}
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      {(s.selectedProducts || []).map((p) => (
                        <span
                          key={p}
                          className="mb-1 mr-1 inline-block rounded-full bg-leaf-light px-2 py-0.5 text-[10px] font-bold text-forest"
                        >
                          {p}
                        </span>
                      ))}
                    </td>
                    <td className="py-3 pr-4 max-w-xs text-charcoal-muted">{s.shippingAddress}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          s.paymentStatus === 'Paid'
                            ? 'bg-leaf-light text-leaf'
                            : 'bg-harvest-light text-harvest-dark'
                        }`}
                      >
                        {s.paymentStatus || 'Pending'} ($99)
                      </span>
                      {s.trackingNumber && (
                        <div className="mt-1 font-mono text-[10px] text-forest">
                          {s.trackingNumber}
                        </div>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={s.status}
                        onChange={(e) => updateSampleStatus(s._id, e.target.value)}
                        className="rounded-xl border border-forest/15 bg-cream/60 px-2.5 py-1 font-bold text-forest"
                      >
                        <option value="Requested">Requested</option>
                        <option value="Dispatched">Dispatched</option>
                        <option value="Delivered">Delivered</option>
                      </select>
                    </td>
                  </tr>
                ))}
                {sampleOrders.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-charcoal-muted">
                      No R&amp;D sample kit orders yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* OEM BLENDS */}
      {activeTab === 'blends' && (
        <div className="mt-6 rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
          <h2 className="font-heading text-xl font-extrabold text-forest">
            Custom OEM Formulations ({customBlends.length})
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-forest/10 text-charcoal-muted">
                  <th className="py-3 pr-4">Blend ID</th>
                  <th className="py-3 pr-4">Brand / Contact</th>
                  <th className="py-3 pr-4">Formula Ratios</th>
                  <th className="py-3 pr-4">Format &amp; Qty</th>
                  <th className="py-3 pr-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10">
                {customBlends.map((b) => (
                  <tr key={b._id}>
                    <td className="py-3 pr-4 font-extrabold text-harvest">{b.blendCode}</td>
                    <td className="py-3 pr-4">
                      <div className="font-bold text-forest">{b.companyName}</div>
                      <div className="text-charcoal-muted">
                        {b.contactName} • {b.email}
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      {(b.components || []).map((c, i) => (
                        <div key={i}>
                          {c.percentage}% {c.productName}
                        </div>
                      ))}
                    </td>
                    <td className="py-3 pr-4">
                      <div>{b.format}</div>
                      <div className="text-charcoal-muted">
                        {b.packaging} • {b.quantityKg} kg
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={b.status}
                        onChange={(e) => updateBlendStatus(b._id, e.target.value)}
                        className="rounded-xl border border-forest/15 bg-cream/60 px-2.5 py-1 font-bold text-forest"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Formulating">Formulating</option>
                        <option value="Quoted">Quoted</option>
                      </select>
                    </td>
                  </tr>
                ))}
                {customBlends.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-charcoal-muted">
                      No custom OEM blend requests yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PLANT TOURS */}
      {activeTab === 'tours' && (
        <div className="mt-6 rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
          <h2 className="font-heading text-xl font-extrabold text-forest">
            Video Plant Audit Bookings ({plantTours.length})
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-forest/10 text-charcoal-muted">
                  <th className="py-3 pr-4">Tour ID</th>
                  <th className="py-3 pr-4">Company / Buyer</th>
                  <th className="py-3 pr-4">Facility</th>
                  <th className="py-3 pr-4">Date &amp; Slot</th>
                  <th className="py-3 pr-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10">
                {plantTours.map((t) => (
                  <tr key={t._id}>
                    <td className="py-3 pr-4 font-extrabold text-harvest">{t.tourCode}</td>
                    <td className="py-3 pr-4">
                      <div className="font-bold text-forest">{t.companyName}</div>
                      <div className="text-charcoal-muted">
                        {t.contactName} • {t.phone} • {t.email}
                      </div>
                    </td>
                    <td className="py-3 pr-4">{t.facility}</td>
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-forest">{t.preferredDate}</div>
                      <div className="text-charcoal-muted">{t.preferredSlot}</div>
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={t.status}
                        onChange={(e) => updateTourStatus(t._id, e.target.value)}
                        className="rounded-xl border border-forest/15 bg-cream/60 px-2.5 py-1 font-bold text-forest"
                      >
                        <option value="Requested">Requested</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </td>
                  </tr>
                ))}
                {plantTours.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-charcoal-muted">
                      No video plant tour requests yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PRODUCTS */}
      {activeTab === 'products' && (
        <div className="mt-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xl font-extrabold text-forest">
              Products Catalog ({products.length})
            </h2>
            <button
              type="button"
              onClick={() => openProductEditor(null)}
              className="inline-flex items-center gap-1.5 rounded-full bg-harvest px-5 py-2.5 text-xs font-extrabold text-forest-dark shadow-soft"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </button>
          </div>

          <ProductBulkTools token={token} onChanged={() => loadAllAdminData(token, role)} />

          {productFormOpen && (
            <form
              onSubmit={saveProduct}
              className="grid gap-4 rounded-3xl border border-forest/15 bg-white p-6 shadow-soft sm:grid-cols-3"
            >
              <input
                required
                placeholder="Product Name *"
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                className="rounded-xl border border-forest/15 px-3.5 py-2 text-xs"
              />
              <input
                placeholder="Botanical Name (e.g. Moringa oleifera)"
                value={productForm.botanicalName}
                onChange={(e) => setProductForm({ ...productForm, botanicalName: e.target.value })}
                className="rounded-xl border border-forest/15 px-3.5 py-2 text-xs"
              />
              <input
                placeholder="Export HS Code (e.g. 1211.90.29)"
                value={productForm.hsCode}
                onChange={(e) => setProductForm({ ...productForm, hsCode: e.target.value })}
                className="rounded-xl border border-forest/15 px-3.5 py-2 text-xs"
              />
              <select
                value={productForm.category}
                onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                className="rounded-xl border border-forest/15 px-3.5 py-2 text-xs font-bold"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={productForm.form}
                onChange={(e) => setProductForm({ ...productForm, form: e.target.value })}
                className="rounded-xl border border-forest/15 px-3.5 py-2 text-xs font-bold"
              >
                <option value="Powder">Powder</option>
                <option value="Capsules">Capsules</option>
                <option value="Flakes">Flakes</option>
                <option value="Extract">Extract</option>
                <option value="Whole / Cut">Whole / Cut</option>
              </select>
              <input
                placeholder="Active Compounds (e.g. >2.5% Withanolides)"
                value={productForm.activeCompounds}
                onChange={(e) => setProductForm({ ...productForm, activeCompounds: e.target.value })}
                className="rounded-xl border border-forest/15 px-3.5 py-2 text-xs"
              />
              <input
                required
                type="number"
                placeholder="Price/kg (INR)"
                value={productForm.pricePerKg}
                onChange={(e) => setProductForm({ ...productForm, pricePerKg: Number(e.target.value) })}
                className="rounded-xl border border-forest/15 px-3.5 py-2 text-xs"
              />
              <input
                required
                type="number"
                placeholder="MOQ (kg)"
                value={productForm.moqKg}
                onChange={(e) => setProductForm({ ...productForm, moqKg: Number(e.target.value) })}
                className="rounded-xl border border-forest/15 px-3.5 py-2 text-xs"
              />
              <label className="flex items-center gap-2 text-xs font-bold text-forest">
                <input
                  type="checkbox"
                  checked={productForm.inStock}
                  onChange={(e) => setProductForm({ ...productForm, inStock: e.target.checked })}
                />
                In Stock
              </label>
              <input
                required
                placeholder="Short Description *"
                value={productForm.shortDescription}
                onChange={(e) => setProductForm({ ...productForm, shortDescription: e.target.value })}
                className="rounded-xl border border-forest/15 px-3.5 py-2 text-xs sm:col-span-3"
              />
              <textarea
                required
                rows={2}
                placeholder="Full Description *"
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                className="rounded-xl border border-forest/15 px-3.5 py-2 text-xs sm:col-span-3"
              />
              <div className="flex gap-2 sm:col-span-3">
                <button
                  type="submit"
                  className="rounded-full bg-forest px-5 py-2 text-xs font-extrabold text-white"
                >
                  {editingProduct ? 'Update Product' : 'Create Product'}
                </button>
                <button
                  type="button"
                  onClick={() => setProductFormOpen(false)}
                  className="rounded-full border border-forest/15 px-5 py-2 text-xs font-bold"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-forest/10 text-charcoal-muted">
                  <th className="py-3 pr-4">Product</th>
                  <th className="py-3 pr-4">Category / HS</th>
                  <th className="py-3 pr-4">Price/kg</th>
                  <th className="py-3 pr-4">MOQ</th>
                  <th className="py-3 pr-4">Stock</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10">
                {products.map((p) => (
                  <tr key={p._id}>
                    <td className="py-3 pr-4 font-bold text-forest">
                      <div>{p.name}</div>
                      {p.botanicalName && (
                        <div className="text-[11px] italic text-leaf">{p.botanicalName}</div>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      {p.category} • {p.hsCode || '—'}{p.needsReview && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">Needs real data</span>}
                    </td>
                    <td className="py-3 pr-4 font-extrabold">₹{p.pricePerKg}</td>
                    <td className="py-3 pr-4">{p.moqKg} kg</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          p.inStock ? 'bg-leaf-light text-leaf' : 'bg-red-50 text-red-600'
                        }`}
                      >
                        {p.inStock ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </td>
                    <td className="py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openProductEditor(p)}
                        className="rounded-lg bg-cream px-3 py-1 font-bold text-forest hover:bg-forest/10"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateProduct(p._id)}
                        className="rounded-lg p-1 text-forest hover:bg-forest/10"
                        aria-label={`Duplicate ${p.name}`}
                        title="Duplicate (saved as hidden copy)"
                      >
                        <Copy className="inline h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProduct(p._id)}
                        className="rounded-lg p-1 text-red-600 hover:bg-red-50"
                        aria-label={`Delete ${p.name}`}
                      >
                        <Trash2 className="inline h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BLOGS & SEO */}
      {activeTab === 'blogs' && (
        <div className="mt-6 space-y-8">
          {creatingBlog || editingBlog ? (
            <BlogSeoEditor
              initialBlog={editingBlog}
              token={token}
              categories={blogCategories}
              onSaved={async () => {
                setCreatingBlog(false);
                setEditingBlog(null);
                await loadAllAdminData(token, role);
              }}
              onCancel={() => {
                setCreatingBlog(false);
                setEditingBlog(null);
              }}
            />
          ) : (
            <>
              <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-xl font-extrabold text-forest">
                      Blog Manager &amp; Per-Article SEO ({blogs.length})
                    </h2>
                    <p className="text-xs text-charcoal-muted">
                      Manage published articles, drafts, scheduled posts, meta tags, and Google SERP previews.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCreatingBlog(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-harvest px-5 py-2.5 text-xs font-extrabold text-forest-dark shadow-soft"
                  >
                    <Plus className="h-4 w-4" />
                    Add New Blog
                  </button>
                </div>

                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-forest/10 text-charcoal-muted">
                        <th className="py-3 pr-4">Title</th>
                        <th className="py-3 pr-4">Category</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 pr-4">Views</th>
                        <th className="py-3 pr-4">Date</th>
                        <th className="py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-forest/10">
                      {blogs.map((b) => (
                        <tr key={b._id}>
                          <td className="py-3 pr-4 font-bold text-forest">
                            <div>{b.title}</div>
                            <div className="text-[11px] font-mono text-charcoal-muted">
                              /blog/{b.slug}
                            </div>
                          </td>
                          <td className="py-3 pr-4">{b.category}</td>
                          <td className="py-3 pr-4">
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-bold ${
                                b.status === 'Published'
                                  ? 'bg-leaf-light text-leaf'
                                  : 'bg-harvest-light text-harvest-dark'
                              }`}
                            >
                              {b.status}
                            </span>
                          </td>
                          <td className="py-3 pr-4 font-semibold">
                            <span className="inline-flex items-center gap-1">
                              <Eye className="h-3.5 w-3.5 text-leaf" />
                              {b.views || 0}
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-charcoal-muted">
                            {new Date(b.publishDate || b.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => setEditingBlog(b)}
                              className="rounded-lg bg-cream px-3 py-1 font-bold text-forest hover:bg-forest/10"
                            >
                              Edit &amp; SEO
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteBlog(b._id)}
                              className="rounded-lg p-1 text-red-600 hover:bg-red-50"
                              aria-label={`Delete ${b.title}`}
                            >
                              <Trash2 className="inline h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {seo && (
                <GlobalSeoPanel
                  initialSeo={seo}
                  token={token}
                  onUpdated={(updated) => setSeo(updated)}
                />
              )}
            </>
          )}
        </div>
      )}

      {/* SETTINGS & RBAC */}
      {activeTab === 'settings' && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {role === 'super_admin' && (
              <form
                onSubmit={handleContactSave}
                className="space-y-4 rounded-3xl border border-forest/10 bg-white p-6 shadow-soft"
              >
                <h2 className="font-heading text-lg font-extrabold text-forest">
                  Company Contact &amp; Statutory Placeholders
                </h2>
                {contactMsg && (
                  <div className="rounded-xl bg-leaf-light p-3 text-xs font-bold text-forest">
                    {contactMsg}
                  </div>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={contactForm.contactPhone}
                    onChange={(e) => setContactForm({ ...contactForm, contactPhone: e.target.value })}
                    placeholder="Phone"
                    className="rounded-xl border border-forest/15 px-3.5 py-2.5 text-xs"
                  />
                  <input
                    value={contactForm.contactEmail}
                    onChange={(e) => setContactForm({ ...contactForm, contactEmail: e.target.value })}
                    placeholder="Email"
                    className="rounded-xl border border-forest/15 px-3.5 py-2.5 text-xs"
                  />
                  <input
                    value={contactForm.whatsappNumber}
                    onChange={(e) => setContactForm({ ...contactForm, whatsappNumber: e.target.value })}
                    placeholder="WhatsApp (with country code)"
                    className="rounded-xl border border-forest/15 px-3.5 py-2.5 text-xs"
                  />
                  <input
                    value={contactForm.gstPlaceholder}
                    onChange={(e) => setContactForm({ ...contactForm, gstPlaceholder: e.target.value })}
                    placeholder="GST Number"
                    className="rounded-xl border border-forest/15 px-3.5 py-2.5 text-xs"
                  />
                  <input
                    value={contactForm.cinPlaceholder}
                    onChange={(e) => setContactForm({ ...contactForm, cinPlaceholder: e.target.value })}
                    placeholder="CIN Number"
                    className="rounded-xl border border-forest/15 px-3.5 py-2.5 text-xs sm:col-span-2"
                  />
                  <textarea
                    rows={2}
                    value={contactForm.officeAddress}
                    onChange={(e) => setContactForm({ ...contactForm, officeAddress: e.target.value })}
                    placeholder="Facility / Office Address"
                    className="rounded-xl border border-forest/15 px-3.5 py-2.5 text-xs sm:col-span-2"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-full bg-forest px-6 py-2.5 text-xs font-extrabold text-white"
                >
                  Update Contact Info
                </button>
              </form>
            )}

            <form
              onSubmit={handlePasswordChange}
              className="space-y-4 rounded-3xl border border-forest/10 bg-white p-6 shadow-soft"
            >
              <h2 className="font-heading text-lg font-extrabold text-forest">
                Rotate Your Admin Password
              </h2>
              <p className="text-xs text-charcoal-muted">
                Minimum 10 characters with uppercase, lowercase, and a digit.
              </p>
              {pwMsg && (
                <div className="rounded-xl bg-cream p-3 text-xs font-bold text-forest">{pwMsg}</div>
              )}
              <input
                required
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                placeholder="Current Password"
                className="w-full rounded-xl border border-forest/15 px-3.5 py-2.5 text-xs"
              />
              <input
                required
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                placeholder="New Strong Password"
                className="w-full rounded-xl border border-forest/15 px-3.5 py-2.5 text-xs"
              />
              <button
                type="submit"
                className="rounded-full bg-harvest px-6 py-2.5 text-xs font-extrabold text-forest-dark"
              >
                Change Password
              </button>
            </form>
          </div>

          {/* Multi-Factor Authentication (TOTP 2FA) Security Panel */}
          <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 font-heading text-lg font-extrabold text-forest">
                  <ShieldCheck className="h-5 w-5 text-leaf" />
                  Multi-Factor Authentication (Authenticator App TOTP)
                </div>
                <p className="mt-1 text-xs text-charcoal-muted">
                  Protect admin logins with Google Authenticator, Authy, or 1Password 6-digit TOTP codes.
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                  admin.mfaEnabled ? 'bg-leaf-light text-leaf' : 'bg-harvest-light text-harvest-dark'
                }`}
              >
                {admin.mfaEnabled ? 'MFA Active ✓' : 'MFA Not Enabled'}
              </span>
            </div>

            {mfaMsg && (
              <div className="mt-3 rounded-xl bg-cream p-3 text-xs font-bold text-forest">{mfaMsg}</div>
            )}

            {!admin.mfaEnabled ? (
              <div className="mt-4 space-y-4">
                {!mfaSetup ? (
                  <button
                    type="button"
                    onClick={async () => {
                      setMfaMsg('');
                      try {
                        const res = await apiRequest('/api/admin/mfa/setup', { method: 'POST', token });
                        setMfaSetup(res);
                      } catch (err) {
                        setMfaMsg(err.message || 'Could not initialize MFA');
                      }
                    }}
                    className="rounded-full bg-forest px-5 py-2.5 text-xs font-extrabold text-white"
                  >
                    Generate Authenticator Secret
                  </button>
                ) : (
                  <div className="space-y-3 rounded-2xl bg-cream/60 p-4 text-xs">
                    <p className="font-bold text-forest">
                      1. Enter this Base32 key into your Authenticator App:
                    </p>
                    <code className="block rounded-xl bg-white p-2.5 font-mono text-sm font-extrabold tracking-widest text-forest">
                      {mfaSetup.secret}
                    </code>
                    <p className="text-[11px] text-charcoal-muted break-all">
                      URI: {mfaSetup.otpauthUrl}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <input
                        value={mfaVerifyCode}
                        onChange={(e) => setMfaVerifyCode(e.target.value)}
                        maxLength={6}
                        placeholder="Enter 6-digit code"
                        className="rounded-xl border border-forest/20 bg-white px-3.5 py-2 font-mono text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          setMfaMsg('');
                          try {
                            await apiRequest('/api/admin/mfa/verify-enable', {
                              method: 'POST',
                              body: { code: mfaVerifyCode },
                              token,
                            });
                            setAdmin((prev) => ({ ...prev, mfaEnabled: true }));
                            setMfaSetup(null);
                            setMfaVerifyCode('');
                            setMfaMsg('MFA enabled successfully! Next login will require your 6-digit code.');
                          } catch (err) {
                            setMfaMsg(err.message || 'Verification failed');
                          }
                        }}
                        className="rounded-full bg-leaf px-5 py-2 text-xs font-extrabold text-white"
                      >
                        Verify &amp; Activate 2FA
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <input
                  type="password"
                  value={mfaDisablePw}
                  onChange={(e) => setMfaDisablePw(e.target.value)}
                  placeholder="Confirm password to disable 2FA"
                  className="rounded-xl border border-forest/15 px-3.5 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    setMfaMsg('');
                    try {
                      await apiRequest('/api/admin/mfa/disable', {
                        method: 'POST',
                        body: { currentPassword: mfaDisablePw },
                        token,
                      });
                      setAdmin((prev) => ({ ...prev, mfaEnabled: false }));
                      setMfaDisablePw('');
                      setMfaMsg('MFA disabled.');
                    } catch (err) {
                      setMfaMsg(err.message || 'Failed to disable MFA');
                    }
                  }}
                  className="rounded-full border border-red-300 bg-red-50 px-4 py-2 text-xs font-bold text-red-700"
                >
                  Disable MFA
                </button>
              </div>
            )}
          </div>

          {role === 'super_admin' && (
            <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
              <div className="flex items-center gap-2 font-heading text-lg font-extrabold text-forest">
                <Users className="h-5 w-5 text-leaf" />
                Team Role-Based Access Control (RBAC)
              </div>
              <p className="mt-1 text-xs text-charcoal-muted">
                Delegate export enquiries &amp; quotes to <code>export_sales</code> or blog/SEO publishing to <code>seo_editor</code>.
              </p>

              {teamMsg && (
                <div className="mt-3 rounded-xl bg-leaf-light px-4 py-2 text-xs font-bold text-forest">
                  {teamMsg}
                </div>
              )}

              <form onSubmit={handleCreateTeamUser} className="mt-4 grid gap-3 sm:grid-cols-5">
                <input
                  required
                  placeholder="Full Name *"
                  value={teamForm.name}
                  onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                  className="rounded-xl border border-forest/15 px-3 py-2 text-xs"
                />
                <input
                  required
                  type="email"
                  placeholder="Team Email *"
                  value={teamForm.email}
                  onChange={(e) => setTeamForm({ ...teamForm, email: e.target.value })}
                  className="rounded-xl border border-forest/15 px-3 py-2 text-xs"
                />
                <input
                  required
                  type="password"
                  placeholder="Strong Password *"
                  value={teamForm.password}
                  onChange={(e) => setTeamForm({ ...teamForm, password: e.target.value })}
                  className="rounded-xl border border-forest/15 px-3 py-2 text-xs"
                />
                <select
                  value={teamForm.role}
                  onChange={(e) => setTeamForm({ ...teamForm, role: e.target.value })}
                  className="rounded-xl border border-forest/15 px-3 py-2 text-xs font-bold text-forest"
                >
                  <option value="export_sales">export_sales</option>
                  <option value="seo_editor">seo_editor</option>
                  <option value="super_admin">super_admin</option>
                </select>
                <button
                  type="submit"
                  className="rounded-full bg-forest px-4 py-2 text-xs font-extrabold text-white"
                >
                  + Add Member
                </button>
              </form>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-forest/10 text-charcoal-muted">
                      <th className="py-2 pr-4">Name</th>
                      <th className="py-2 pr-4">Email</th>
                      <th className="py-2 pr-4">Role</th>
                      <th className="py-2 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-forest/5">
                    {teamUsers.map((u) => (
                      <tr key={u._id}>
                        <td className="py-2.5 pr-4 font-bold text-forest">{u.name}</td>
                        <td className="py-2.5 pr-4">{u.email}</td>
                        <td className="py-2.5 pr-4">
                          <span className="rounded-full bg-cream px-2.5 py-0.5 font-bold text-forest">
                            {u.role}
                          </span>
                        </td>
                        <td className="py-2.5 text-right">
                          {u._id !== admin.id && (
                            <button
                              type="button"
                              onClick={() => deleteTeamUser(u._id)}
                              className="rounded-lg p-1 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {role === 'super_admin' && (
            <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
              <div className="flex items-center gap-2 font-heading text-lg font-extrabold text-forest">
                <ShieldCheck className="h-5 w-5 text-harvest" />
                Registered B2B Buyers &amp; Negotiated Contract Tiers
              </div>
              <p className="mt-1 text-xs text-charcoal-muted">
                Assign annual contract discounts (0%–35%) automatically applied to quotes from verified buyer accounts.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-forest/10 text-charcoal-muted">
                      <th className="py-2 pr-4">Company / Buyer</th>
                      <th className="py-2 pr-4">Email</th>
                      <th className="py-2 pr-4">Country</th>
                      <th className="py-2 pr-4">Contract Discount %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-forest/5">
                    {buyersList.map((b) => (
                      <tr key={b._id}>
                        <td className="py-2.5 pr-4 font-bold text-forest">
                          {b.companyName} ({b.name})
                        </td>
                        <td className="py-2.5 pr-4">{b.email}</td>
                        <td className="py-2.5 pr-4">{b.country}</td>
                        <td className="py-2.5 pr-4">
                          <select
                            value={b.contractDiscountPct || 0}
                            onChange={(e) => updateBuyerContractDiscount(b._id, e.target.value)}
                            className="rounded-xl border border-forest/15 bg-cream/60 px-2.5 py-1 font-bold text-forest"
                          >
                            {[0, 5, 10, 15, 20, 25].map((pct) => (
                              <option key={pct} value={pct}>
                                {pct}% Off
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                    {buyersList.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-charcoal-muted">
                          No registered importer accounts yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
        </main>
      </div>
    </div>
  );
}
