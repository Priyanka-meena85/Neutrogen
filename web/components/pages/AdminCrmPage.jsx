'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from '@/components/router-compat';
import {
  AlertTriangle,
  CheckCircle2,
  Contact,
  ExternalLink,
  Gauge,
  Inbox,
  ListTodo,
  LogOut,
  Menu,
  Search,
  Send,
  X,
} from 'lucide-react';
import { apiRequest } from '@/lib/client/api';
import SeoHead from '@/components/SeoHead';
import { useAdminSession } from '@/components/admin/useAdminSession';
import { HBarChart, KpiTile, TrendLine } from '@/components/crm/charts';

const inr = (n) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;
const NAV = [
  { id: 'overview', label: 'Overview', icon: Gauge },
  { id: 'pipeline', label: 'Customers', icon: Contact },
  { id: 'tasks', label: 'Tasks', icon: ListTodo },
  { id: 'messages', label: 'Messages', icon: Inbox },
];

function LoginScreen({ session }) {
  const { loginForm, setLoginForm, handleLogin, loginError, loggingIn, mfaChallengeToken, mfaLoginCode, setMfaLoginCode, handleMfaLogin } = session;
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0b0b0f] px-4">
      <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#141420] p-8 shadow-2xl">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-sky-500 font-heading text-lg font-extrabold text-white">C</div>
          <h1 className="mt-4 font-heading text-lg font-extrabold text-white">NutraGen CRM</h1>
          <p className="mt-1 text-xs text-white/50">Sales &amp; customer intelligence workspace</p>
        </div>
        {mfaChallengeToken ? (
          <form onSubmit={handleMfaLogin} className="mt-6 space-y-3">
            <label className="block text-xs font-bold text-white/70">
              6-digit authenticator code
              <input
                value={mfaLoginCode}
                onChange={(e) => setMfaLoginCode(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-violet-400"
                maxLength={6}
                autoFocus
              />
            </label>
            {loginError && <p className="text-xs font-bold text-rose-400">{loginError}</p>}
            <button type="submit" disabled={loggingIn} className="w-full rounded-xl bg-violet-500 py-2.5 text-sm font-extrabold text-white hover:bg-violet-400 disabled:opacity-60">
              {loggingIn ? 'Verifying…' : 'Verify & sign in'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="mt-6 space-y-3">
            <label className="block text-xs font-bold text-white/70">
              Email
              <input
                type="email"
                value={loginForm.email}
                onChange={(e) => setLoginForm((f) => ({ ...f, email: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-violet-400"
                required
              />
            </label>
            <label className="block text-xs font-bold text-white/70">
              Password
              <input
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm((f) => ({ ...f, password: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-violet-400"
                required
              />
            </label>
            {loginError && <p className="text-xs font-bold text-rose-400">{loginError}</p>}
            <button type="submit" disabled={loggingIn} className="w-full rounded-xl bg-violet-500 py-2.5 text-sm font-extrabold text-white hover:bg-violet-400 disabled:opacity-60">
              {loggingIn ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        )}
        <Link to="/admin" className="mt-6 block text-center text-[11px] font-bold text-white/40 hover:text-white/70">
          ← Back to Admin Hub
        </Link>
      </div>
    </div>
  );
}

function OverviewPanel({ unreadMessages, openTasks }) {
  const [days, setDays] = useState(90);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await apiRequest(`/api/admin/crm/reports?days=${days}`));
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load reports');
    }
  }, [days]);
  useEffect(() => {
    load();
  }, [load]);

  if (error) return <p className="text-sm font-bold text-rose-400">{error}</p>;
  if (!data) return <p className="text-sm font-bold text-white/60">Loading dashboard…</p>;

  const t = data.totals;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto font-heading text-xl font-extrabold text-white">Overview</h2>
        <label className="text-xs font-bold text-white/60">
          Period{' '}
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-xl border border-white/10 bg-[#191919] px-3 py-2 text-xs text-white outline-none"
          >
            {[30, 90, 180, 365].map((d) => (
              <option key={d} value={d}>Last {d} days</option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <KpiTile label="Customers" numeric={t.customers} accent="#338ced" />
        <KpiTile label="Enquiries" numeric={t.enquiries} accent="#e76624" />
        <KpiTile label="Quotes" numeric={t.quotes} accent="#00a888" />
        <KpiTile label="Quote win rate" value={`${t.conversionPct}%`} accent="#d28e05" />
        <KpiTile label="Approved value" value={inr(t.approvedValueInr)} accent="#0aac23" />
        <KpiTile label="Open tasks" numeric={openTasks} accent={openTasks > 0 ? '#eb6263' : '#9887ef'} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <TrendLine
          title="Enquiries per month"
          labels={data.monthly.map((m) => m.month.slice(2))}
          values={data.monthly.map((m) => m.enquiries)}
          accent="#338ced"
        />
        <TrendLine
          title="Quotes per month"
          labels={data.monthly.map((m) => m.month.slice(2))}
          values={data.monthly.map((m) => m.quotes)}
          accent="#00a888"
        />
        <HBarChart title="Leads by status" rows={data.leadsByStatus} />
        <HBarChart title="Quote status" rows={data.quotesByStatus} />
        <HBarChart title="Top products by quoted value" rows={data.topProducts.map((p) => ({ label: p.label, count: p.valueInr }))} format={inr} empty="No quotes with items in this period." />
        <HBarChart title="Leads by country" rows={data.leadsByCountry} empty="Country is known once a customer has a portal account or sample request." />
      </div>

      {unreadMessages > 0 && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-bold text-rose-300">
          <AlertTriangle className="h-4 w-4" /> {unreadMessages} unread buyer message{unreadMessages === 1 ? '' : 's'} waiting in the inbox.
        </div>
      )}
    </div>
  );
}

function PipelinePanel() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('lastActivity');

  useEffect(() => {
    apiRequest('/api/admin/crm/customers')
      .then((res) => setCustomers(res.customers || []))
      .finally(() => setLoading(false));
  }, []);

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    let list = customers;
    if (query) {
      list = list.filter((c) => [c.email, c.name, c.companyName, c.country].some((v) => String(v || '').toLowerCase().includes(query)));
    }
    const sorted = [...list];
    if (sort === 'approvedValueInr') sorted.sort((a, b) => b.approvedValueInr - a.approvedValueInr);
    else if (sort === 'quotes') sorted.sort((a, b) => b.quotes - a.quotes);
    else sorted.sort((a, b) => b.lastActivity.localeCompare(a.lastActivity));
    return sorted;
  }, [customers, q, sort]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto font-heading text-xl font-extrabold text-white">Customers ({customers.length})</h2>
        <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#191919] px-3 py-2 text-xs text-white/70">
          <Search className="h-3.5 w-3.5" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customers…" className="w-48 bg-transparent outline-none placeholder:text-white/30" />
        </label>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-xl border border-white/10 bg-[#191919] px-3 py-2 text-xs text-white outline-none">
          <option value="lastActivity">Sort: Recent activity</option>
          <option value="approvedValueInr">Sort: Approved value</option>
          <option value="quotes">Sort: Quote count</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#191919]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-white/40">
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Country</th>
              <th className="px-4 py-3">Quotes</th>
              <th className="px-4 py-3">Approved value</th>
              <th className="px-4 py-3">Open tasks</th>
              <th className="px-4 py-3">Last activity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-white/40">Loading…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-white/40">No customers match.</td></tr>
            ) : (
              rows.map((c) => (
                <tr key={c.email} className="text-white/80">
                  <td className="px-4 py-3">
                    <div className="font-bold text-white">{c.companyName || c.name || c.email}</div>
                    <div className="text-[11px] text-white/40">{c.email}</div>
                  </td>
                  <td className="px-4 py-3">{c.country || '—'}</td>
                  <td className="px-4 py-3 tabular-nums">{c.quotes}</td>
                  <td className="px-4 py-3 tabular-nums text-emerald-400">{inr(c.approvedValueInr)}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {c.overdueTasks > 0 ? <span className="text-rose-400">{c.openTasks} ({c.overdueTasks} overdue)</span> : c.openTasks}
                  </td>
                  <td className="px-4 py-3 text-white/40">{c.lastActivity ? new Date(c.lastActivity).toLocaleDateString() : '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TasksPanel({ onTasksChanged }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    apiRequest('/api/admin/crm/tasks')
      .then((res) => {
        setTasks(res.tasks || []);
        onTasksChanged?.(res.tasks?.length || 0);
      })
      .finally(() => setLoading(false));
  }, [onTasksChanged]);
  useEffect(() => load(), [load]);

  const markDone = async (id) => {
    setTasks((prev) => prev.filter((t) => t._id !== id));
    try {
      await apiRequest(`/api/admin/crm/items/${id}`, { method: 'PATCH', body: { done: true } });
      onTasksChanged?.((prev) => Math.max(0, (prev || 1) - 1));
    } catch {
      load();
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="font-heading text-xl font-extrabold text-white">Open tasks ({tasks.length})</h2>
      {loading ? (
        <p className="text-sm text-white/50">Loading…</p>
      ) : tasks.length === 0 ? (
        <p className="rounded-2xl border border-white/10 bg-[#191919] p-6 text-center text-sm text-white/50">No open tasks. Nice work.</p>
      ) : (
        <ul className="space-y-2">
          {tasks.map((t) => (
            <li
              key={t._id}
              className={`flex items-center gap-3 rounded-2xl border p-4 ${t.overdue ? 'border-rose-500/30 bg-rose-500/5' : 'border-white/10 bg-[#191919]'}`}
            >
              <button
                type="button"
                onClick={() => markDone(t._id)}
                className="shrink-0 rounded-full border border-white/20 p-1.5 text-white/50 hover:border-emerald-400 hover:text-emerald-400"
                aria-label="Mark task done"
              >
                <CheckCircle2 className="h-4 w-4" />
              </button>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold text-white">{t.text}</div>
                <div className="text-[11px] text-white/40">{t.companyName || t.customerEmail}</div>
              </div>
              {t.dueAt && (
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${t.overdue ? 'bg-rose-500/20 text-rose-300' : 'bg-white/10 text-white/60'}`}>
                  {t.overdue ? 'Overdue' : 'Due'} {new Date(t.dueAt).toLocaleDateString()}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MessagesPanel({ onUnread }) {
  const [threads, setThreads] = useState([]);
  const [active, setActive] = useState('');
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);

  const loadThreads = useCallback(() => {
    apiRequest('/api/admin/crm/messages').then((res) => {
      setThreads(res.threads || []);
      onUnread?.(res.unread || 0);
    });
  }, [onUnread]);
  useEffect(() => loadThreads(), [loadThreads]);

  const openThread = async (email) => {
    setActive(email);
    const res = await apiRequest(`/api/admin/crm/messages/${encodeURIComponent(email)}`);
    setMessages(res.messages || []);
    loadThreads();
  };

  const sendReply = async (e) => {
    e.preventDefault();
    if (!reply.trim()) return;
    setSending(true);
    try {
      await apiRequest(`/api/admin/crm/messages/${encodeURIComponent(active)}`, { method: 'POST', body: { text: reply.trim() } });
      setReply('');
      openThread(active);
    } finally {
      setSending(false);
    }
  };

  const activeThread = threads.find((t) => t.buyerEmail === active);

  return (
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      <div className="rounded-2xl border border-white/10 bg-[#191919]">
        <div className="border-b border-white/10 p-4 font-heading text-sm font-extrabold text-white">Inbox ({threads.length})</div>
        <ul className="max-h-[560px] divide-y divide-white/5 overflow-y-auto">
          {threads.length === 0 && <li className="p-4 text-xs text-white/40">No buyer messages yet.</li>}
          {threads.map((t) => (
            <li key={t.buyerEmail}>
              <button
                type="button"
                onClick={() => openThread(t.buyerEmail)}
                className={`block w-full px-4 py-3 text-left ${active === t.buyerEmail ? 'bg-white/10' : 'hover:bg-white/5'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold text-white">{t.companyName || t.buyerName || t.buyerEmail}</span>
                  {t.unread > 0 && <span className="shrink-0 rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold text-white">{t.unread}</span>}
                </div>
                <div className="mt-0.5 truncate text-[11px] text-white/40">{t.last?.text}</div>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex min-h-[400px] flex-col rounded-2xl border border-white/10 bg-[#191919]">
        {!activeThread ? (
          <div className="flex flex-1 items-center justify-center text-sm text-white/30">Select a conversation</div>
        ) : (
          <>
            <div className="border-b border-white/10 p-4">
              <div className="font-heading text-sm font-extrabold text-white">{activeThread.companyName || activeThread.buyerName}</div>
              <div className="text-[11px] text-white/40">{activeThread.buyerEmail}</div>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m) => (
                <div key={m._id} className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs ${m.from === 'team' ? 'ml-auto bg-violet-500/20 text-white' : 'bg-white/10 text-white/90'}`}>
                  {m.text}
                </div>
              ))}
            </div>
            <form onSubmit={sendReply} className="flex gap-2 border-t border-white/10 p-3">
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Reply to buyer…"
                className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs text-white outline-none placeholder:text-white/30"
              />
              <button type="submit" disabled={sending} className="rounded-xl bg-violet-500 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-violet-400 disabled:opacity-60">
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default function AdminCrmPage() {
  const session = useAdminSession(['export_sales']);
  const { admin, role, authorized, checkingAuth, logout } = session;
  const [tab, setTab] = useState('overview');
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [openTasks, setOpenTasks] = useState(0);

  useEffect(() => {
    if (!admin) return;
    apiRequest('/api/admin/crm/tasks').then((res) => setOpenTasks(res.tasks?.length || 0)).catch(() => {});
    apiRequest('/api/admin/crm/messages').then((res) => setUnread(res.unread || 0)).catch(() => {});
  }, [admin]);

  if (checkingAuth) {
    return <div className="flex min-h-screen items-center justify-center bg-[#0b0b0f] text-sm font-bold text-white/50">Loading CRM…</div>;
  }
  if (!admin) return <LoginScreen session={session} />;
  if (!authorized) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#0b0b0f] px-4 text-center text-white">
        <h1 className="font-heading text-lg font-extrabold">Not authorized</h1>
        <p className="max-w-sm text-sm text-white/50">Your role ({role}) doesn&rsquo;t have access to the CRM workspace.</p>
        <Link to="/admin" className="text-xs font-bold text-violet-400 hover:underline">← Back to Admin Hub</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0b0f] lg:flex">
      <SeoHead title="CRM Dashboard | NutraGen Agro Tech" />

      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/10 bg-[#0f0f16] transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-5 py-5">
          <div>
            <div className="font-heading text-base font-extrabold leading-none text-white">NutraGen <span className="text-violet-400">CRM</span></div>
            <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/30">Sales Intelligence</div>
          </div>
          <button type="button" className="lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close menu">
            <X className="h-5 w-5 text-white" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label="CRM sections">
          {NAV.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                setTab(n.id);
                setMenuOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-extrabold transition ${
                tab === n.id ? 'bg-violet-500 text-white' : 'text-white/60 hover:bg-white/5'
              }`}
            >
              <n.icon className="h-4 w-4" />
              {n.label}
              {n.id === 'messages' && unread > 0 && <span className="ml-auto rounded-full bg-rose-500 px-2 py-0.5 text-[10px] text-white">{unread}</span>}
              {n.id === 'tasks' && openTasks > 0 && <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/70">{openTasks}</span>}
            </button>
          ))}
        </nav>
        <div className="space-y-2 border-t border-white/10 p-4">
          <a href="/admin/content" className="flex items-center gap-1.5 text-[11px] font-bold text-white/40 hover:text-white/70">
            <ExternalLink className="h-3 w-3" /> Content Studio
          </a>
          <Link to="/admin" className="flex items-center gap-1.5 text-[11px] font-bold text-white/40 hover:text-white/70">
            <ExternalLink className="h-3 w-3" /> Admin Hub
          </Link>
          <div className="truncate pt-1 text-[11px] font-bold text-white/50">{admin.email}</div>
          <button type="button" onClick={logout} className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/5 py-2 text-xs font-bold text-white/70 hover:bg-white/10">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>
      {menuOpen && <button type="button" aria-label="Close menu overlay" className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setMenuOpen(false)} />}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/10 bg-[#0b0b0f]/90 px-4 py-3 backdrop-blur sm:px-6">
          <button type="button" className="rounded-lg border border-white/10 p-2 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu className="h-4 w-4 text-white" />
          </button>
          <h1 className="font-heading text-base font-extrabold text-white">{NAV.find((n) => n.id === tab)?.label}</h1>
        </header>
        <main className="px-4 pb-16 pt-6 sm:px-6">
          {session.paymentSandboxActive && (
            <div className="mb-4 rounded-2xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-xs font-extrabold text-amber-300 shadow-sm">
              ⚠ Payments are in sandbox mode — every checkout auto-completes without charging a card until PAYU_MERCHANT_KEY/PAYU_SALT are set.
            </div>
          )}
          {tab === 'overview' && <OverviewPanel unreadMessages={unread} openTasks={openTasks} />}
          {tab === 'pipeline' && <PipelinePanel />}
          {tab === 'tasks' && <TasksPanel onTasksChanged={(v) => setOpenTasks(typeof v === 'function' ? v(openTasks) : v)} />}
          {tab === 'messages' && <MessagesPanel onUnread={setUnread} />}
        </main>
      </div>
    </div>
  );
}
