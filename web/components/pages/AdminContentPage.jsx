'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from '@/components/router-compat';
import {
  Download,
  Eye,
  FolderPlus,
  LayoutList,
  LogOut,
  Menu,
  Newspaper,
  Plus,
  Search,
  Tags,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest, getApiUrl } from '@/lib/client/api';
import SeoHead from '@/components/SeoHead';
import { useAdminSession } from '@/components/admin/useAdminSession';
import BlogSeoEditor from '@/components/admin/BlogSeoEditor';

const NAV = [
  { id: 'posts', label: 'Posts', icon: LayoutList },
  { id: 'categories', label: 'Categories', icon: Tags },
];

function LoginScreen({ session }) {
  const { loginForm, setLoginForm, handleLogin, loginError, loggingIn, mfaChallengeToken, mfaLoginCode, setMfaLoginCode, handleMfaLogin } = session;
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0b1020] px-4">
      <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#121a33] p-8 shadow-2xl">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-400 font-heading text-lg font-extrabold text-white">
            <Newspaper className="h-5 w-5" />
          </div>
          <h1 className="mt-4 font-heading text-lg font-extrabold text-white">NutraGen Content Studio</h1>
          <p className="mt-1 text-xs text-white/50">Blog &amp; article publishing workspace</p>
        </div>
        {mfaChallengeToken ? (
          <form onSubmit={handleMfaLogin} className="mt-6 space-y-3">
            <label className="block text-xs font-bold text-white/70">
              6-digit authenticator code
              <input
                value={mfaLoginCode}
                onChange={(e) => setMfaLoginCode(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400"
                maxLength={6}
                autoFocus
              />
            </label>
            {loginError && <p className="text-xs font-bold text-rose-400">{loginError}</p>}
            <button type="submit" disabled={loggingIn} className="w-full rounded-xl bg-indigo-500 py-2.5 text-sm font-extrabold text-white hover:bg-indigo-400 disabled:opacity-60">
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
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400"
                required
              />
            </label>
            <label className="block text-xs font-bold text-white/70">
              Password
              <input
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm((f) => ({ ...f, password: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400"
                required
              />
            </label>
            {loginError && <p className="text-xs font-bold text-rose-400">{loginError}</p>}
            <button type="submit" disabled={loggingIn} className="w-full rounded-xl bg-indigo-500 py-2.5 text-sm font-extrabold text-white hover:bg-indigo-400 disabled:opacity-60">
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

function PostsPanel({ posts, categories, onCreate, onEdit, onDeleted }) {
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [catFilter, setCatFilter] = useState('All');
  const [deleting, setDeleting] = useState('');

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    return posts.filter((p) => {
      if (typeFilter !== 'All' && (p.type || 'Blog') !== typeFilter) return false;
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      if (query && !`${p.title} ${p.slug}`.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [posts, q, typeFilter, catFilter]);

  const remove = async (id) => {
    setDeleting(id);
    try {
      await apiRequest(`/api/admin/blogs/${id}`, { method: 'DELETE' });
      onDeleted(id);
    } finally {
      setDeleting('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto font-heading text-xl font-extrabold text-white">Posts ({posts.length})</h2>
        <a
          href={getApiUrl('/api/admin/blogs/export.csv')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-white/10"
        >
          <Download className="h-3.5 w-3.5" /> Download CSV
        </a>
        <button
          type="button"
          onClick={onCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-400"
        >
          <Plus className="h-3.5 w-3.5" /> New Post
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#121a33] px-3 py-2 text-xs text-white/70">
          <Search className="h-3.5 w-3.5" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search posts…" className="w-48 bg-transparent outline-none placeholder:text-white/30" />
        </label>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-xl border border-white/10 bg-[#121a33] px-3 py-2 text-xs text-white outline-none">
          {['All', 'Blog', 'Article'].map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="rounded-xl border border-white/10 bg-[#121a33] px-3 py-2 text-xs text-white outline-none">
          <option value="All">All categories</option>
          {categories.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#121a33]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-white/40">
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Title / URL</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Views</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows.length === 0 ? (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-white/40">No posts match.</td></tr>
            ) : (
              rows.map((p, i) => (
                <tr key={p._id} className="text-white/80">
                  <td className="px-4 py-3 tabular-nums text-white/30">{i + 1}</td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-white">{p.title}</div>
                    <div className="font-mono text-[11px] text-white/40">/blog/{p.slug}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${(p.type || 'Blog') === 'Article' ? 'bg-sky-500/20 text-sky-300' : 'bg-indigo-500/20 text-indigo-300'}`}>
                      {p.type || 'Blog'}
                    </span>
                  </td>
                  <td className="px-4 py-3">{p.category}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${p.status === 'Published' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-white/60"><Eye className="h-3.5 w-3.5" /> {p.views || 0}</span>
                  </td>
                  <td className="px-4 py-3 text-white/40">{new Date(p.publishDate || p.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => onEdit(p)} className="rounded-lg bg-white/5 px-3 py-1 font-bold text-white hover:bg-white/10">Edit</button>
                    <button
                      type="button"
                      onClick={() => remove(p._id)}
                      disabled={deleting === p._id}
                      className="ml-2 rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/10 disabled:opacity-50"
                      aria-label={`Delete ${p.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CategoriesPanel({ categories, onChanged }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const add = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError('');
    try {
      await apiRequest('/api/admin/blog-categories', { method: 'POST', body: { name: name.trim() } });
      setName('');
      onChanged();
    } catch (err) {
      setError(err.message || 'Could not add category');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    setError('');
    try {
      await apiRequest(`/api/admin/blog-categories/${id}`, { method: 'DELETE' });
      onChanged();
    } catch (err) {
      setError(err.message || 'Could not delete category');
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="font-heading text-xl font-extrabold text-white">Categories ({categories.length})</h2>

      <form onSubmit={add} className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[#121a33] p-4">
        <FolderPlus className="h-4 w-4 text-white/40" />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New category name…"
          className="flex-1 min-w-[180px] bg-transparent text-sm text-white outline-none placeholder:text-white/30"
        />
        <button type="submit" disabled={saving} className="rounded-xl bg-indigo-500 px-4 py-2 text-xs font-extrabold text-white hover:bg-indigo-400 disabled:opacity-60">
          {saving ? 'Adding…' : 'Add category'}
        </button>
      </form>
      {error && <p className="text-xs font-bold text-rose-400">{error}</p>}

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#121a33]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-white/40">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Posts</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {categories.map((c) => (
              <tr key={c._id} className="text-white/80">
                <td className="px-4 py-3 font-bold text-white">{c.name}</td>
                <td className="px-4 py-3 font-mono text-white/40">{c.slug}</td>
                <td className="px-4 py-3 tabular-nums">{c.postCount}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => remove(c._id)}
                    disabled={c.postCount > 0}
                    title={c.postCount > 0 ? 'Move or delete its posts first' : 'Delete category'}
                    className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminContentPage() {
  const session = useAdminSession(['seo_editor']);
  const { admin, role, authorized, checkingAuth, logout } = session;
  const [tab, setTab] = useState('posts');
  const [menuOpen, setMenuOpen] = useState(false);
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [editingPost, setEditingPost] = useState(null);
  const [creatingPost, setCreatingPost] = useState(false);

  const loadAll = useCallback(async () => {
    const [blogRes, catRes] = await Promise.all([
      apiRequest('/api/admin/blogs'),
      apiRequest('/api/admin/blog-categories'),
    ]);
    setPosts(blogRes.blogs || []);
    setCategories(catRes.categories || []);
  }, []);

  useEffect(() => {
    if (admin) loadAll();
  }, [admin, loadAll]);

  if (checkingAuth) {
    return <div className="flex min-h-screen items-center justify-center bg-[#0b1020] text-sm font-bold text-white/50">Loading Content Studio…</div>;
  }
  if (!admin) return <LoginScreen session={session} />;
  if (!authorized) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#0b1020] px-4 text-center text-white">
        <h1 className="font-heading text-lg font-extrabold">Not authorized</h1>
        <p className="max-w-sm text-sm text-white/50">Your role ({role}) doesn&rsquo;t have access to the Content Studio.</p>
        <Link to="/admin" className="text-xs font-bold text-indigo-400 hover:underline">← Back to Admin Hub</Link>
      </div>
    );
  }

  if (creatingPost || editingPost) {
    return (
      <div className="min-h-screen bg-[#0b1020] px-4 py-8 sm:px-6">
        <SeoHead title="Content Studio | NutraGen Agro Tech" />
        <div className="mx-auto max-w-6xl">
          <BlogSeoEditor
            initialBlog={editingPost}
            categories={categories.map((c) => c.name)}
            onSaved={async () => {
              setCreatingPost(false);
              setEditingPost(null);
              await loadAll();
            }}
            onCancel={() => {
              setCreatingPost(false);
              setEditingPost(null);
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1020] lg:flex">
      <SeoHead title="Content Studio | NutraGen Agro Tech" />

      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/10 bg-[#0e1430] transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-5 py-5">
          <div>
            <div className="font-heading text-base font-extrabold leading-none text-white">Content <span className="text-indigo-400">Studio</span></div>
            <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/30">Blogs &amp; Articles</div>
          </div>
          <button type="button" className="lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close menu">
            <X className="h-5 w-5 text-white" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label="Content Studio sections">
          {NAV.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                setTab(n.id);
                setMenuOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-extrabold transition ${
                tab === n.id ? 'bg-indigo-500 text-white' : 'text-white/60 hover:bg-white/5'
              }`}
            >
              <n.icon className="h-4 w-4" />
              {n.label}
            </button>
          ))}
        </nav>
        <div className="space-y-2 border-t border-white/10 p-4">
          <a href="/admin/crm" className="text-[11px] font-bold text-white/40 hover:text-white/70">CRM Dashboard →</a>
          <Link to="/admin" className="block text-[11px] font-bold text-white/40 hover:text-white/70">Admin Hub →</Link>
          <div className="truncate pt-1 text-[11px] font-bold text-white/50">{admin.email}</div>
          <button type="button" onClick={logout} className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/5 py-2 text-xs font-bold text-white/70 hover:bg-white/10">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>
      {menuOpen && <button type="button" aria-label="Close menu overlay" className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setMenuOpen(false)} />}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/10 bg-[#0b1020]/90 px-4 py-3 backdrop-blur sm:px-6">
          <button type="button" className="rounded-lg border border-white/10 p-2 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu className="h-4 w-4 text-white" />
          </button>
          <h1 className="font-heading text-base font-extrabold text-white">{NAV.find((n) => n.id === tab)?.label}</h1>
        </header>
        <main className="px-4 pb-16 pt-6 sm:px-6">
          {tab === 'posts' && (
            <PostsPanel
              posts={posts}
              categories={categories}
              onCreate={() => setCreatingPost(true)}
              onEdit={setEditingPost}
              onDeleted={(id) => setPosts((prev) => prev.filter((p) => p._id !== id))}
            />
          )}
          {tab === 'categories' && <CategoriesPanel categories={categories} onChanged={loadAll} />}
        </main>
      </div>
    </div>
  );
}
