'use client';

import { useState } from 'react';
import { BadgeCheck, FileDown, Globe2, Lock, RefreshCw, ShieldCheck, Truck } from 'lucide-react';

const PERKS = [
  { icon: FileDown, title: 'Proforma PDFs on demand', text: 'Every quote, locked at your FX rate, one click away.' },
  { icon: RefreshCw, title: '1-click reorders', text: 'Reload past container orders straight into your quote bag.' },
  { icon: Truck, title: 'Live sample tracking', text: 'Requested → Dispatched → Delivered, with DHL updates.' },
  { icon: ShieldCheck, title: 'Compliance vault', text: 'COA, TDS, organic & phyto documents for every batch.' },
];

const inputCls =
  'w-full rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm text-forest outline-none transition placeholder:text-charcoal-muted/70 focus:border-leaf focus:ring-2 focus:ring-leaf/20';

function pwStrength(pw) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) s++;
  return s;
}

export default function BuyerAuth({ mode, setMode, authError, setAuthError, loginForm, setLoginForm, regForm, setRegForm, onLogin, onRegister }) {
  const [busy, setBusy] = useState(false);
  const strength = pwStrength(regForm.password);
  const strengthMeta = [
    ['Too short', 'bg-red-400'],
    ['Weak', 'bg-red-400'],
    ['Fair', 'bg-harvest'],
    ['Good', 'bg-leaf'],
    ['Strong', 'bg-leaf'],
  ][strength];

  const wrap = (fn) => async (e) => {
    setBusy(true);
    try {
      await fn(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-elevated lg:grid-cols-5">
      <aside className="relative overflow-hidden bg-gradient-to-br from-forest-dark via-forest to-forest-light p-8 text-white lg:col-span-2">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-leaf/30 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-harvest/25 blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-harvest">
            <Globe2 className="h-3.5 w-3.5" /> Importer &amp; Formulator Portal
          </span>
          <h2 className="mt-4 font-heading text-2xl font-extrabold leading-tight sm:text-3xl">
            Run your botanical sourcing from one dashboard.
          </h2>
          <p className="mt-3 text-sm text-cream/80">
            Track container quotes, sample kits and OEM formulations — with spend analytics built for procurement teams.
          </p>
          <ul className="mt-6 space-y-4">
            {PERKS.map((p) => (
              <li key={p.title} className="flex gap-3">
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-harvest">
                  <p.icon className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-sm font-extrabold">{p.title}</span>
                  <span className="block text-xs text-cream/75">{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex items-center gap-2 border-t border-white/15 pt-4 text-[11px] font-semibold text-cream/80">
            <Lock className="h-3.5 w-3.5 text-harvest" /> HttpOnly session cookies · CSRF protected · bank-grade hashing
          </div>
        </div>
      </aside>

      <div className="p-6 sm:p-8 lg:col-span-3">
        <div role="tablist" aria-label="Buyer account" className="flex gap-2 rounded-full bg-cream p-1">
          {[
            ['login', 'Buyer Sign In'],
            ['register', 'Create Importer Account'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => {
                setMode(id);
                setAuthError('');
              }}
              className={`flex-1 rounded-full py-2.5 text-xs font-extrabold transition ${mode === id ? 'bg-forest text-white shadow-soft' : 'text-forest hover:bg-forest/5'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {authError && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
            {authError}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={wrap(onLogin)} className="mt-6 space-y-4">
            <div>
              <h3 className="font-heading text-xl font-extrabold text-forest">Welcome back</h3>
              <p className="mt-1 text-xs text-charcoal-muted">
                Use the business email on your quotes or sample kit requests to sync all history automatically.
              </p>
            </div>
            <label className="block text-xs font-bold text-forest">
              Business email
              <input required type="email" autoComplete="email" placeholder="you@company.com" value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} className={`${inputCls} mt-1.5`} />
            </label>
            <label className="block text-xs font-bold text-forest">
              Password
              <input required type="password" autoComplete="current-password" placeholder="••••••••" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} className={`${inputCls} mt-1.5`} />
            </label>
            <button type="submit" disabled={busy} className="w-full rounded-full bg-harvest py-3.5 font-heading text-sm font-extrabold text-forest-dark shadow-soft transition hover:bg-harvest-dark hover:text-white disabled:opacity-60">
              {busy ? 'Signing in…' : 'Access Buyer Portal'}
            </button>
          </form>
        ) : (
          <form onSubmit={wrap(onRegister)} className="mt-6 space-y-3">
            <div>
              <h3 className="font-heading text-xl font-extrabold text-forest">Open your importer account</h3>
              <p className="mt-1 text-xs text-charcoal-muted">Free for verified B2B buyers. Takes under a minute.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input required aria-label="Full name" placeholder="Full Name *" value={regForm.name} onChange={(e) => setRegForm({ ...regForm, name: e.target.value })} className={inputCls} />
              <input required aria-label="Company name" placeholder="Company Name *" value={regForm.companyName} onChange={(e) => setRegForm({ ...regForm, companyName: e.target.value })} className={inputCls} />
              <input required type="email" aria-label="Business email" placeholder="Business Email *" value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} className={inputCls} />
              <input required aria-label="Phone" placeholder="Phone / WhatsApp *" value={regForm.phone} onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })} className={inputCls} />
            </div>
            <input required aria-label="Country" placeholder="Country (e.g. USA, Germany, UAE) *" value={regForm.country} onChange={(e) => setRegForm({ ...regForm, country: e.target.value })} className={inputCls} />
            <div>
              <input required type="password" autoComplete="new-password" aria-label="Password" placeholder="Password (min 8 chars) *" value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} className={inputCls} />
              {regForm.password && (
                <div className="mt-2 flex items-center gap-2" aria-live="polite">
                  <div className="flex flex-1 gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= strength ? strengthMeta[1] : 'bg-forest/10'}`} />
                    ))}
                  </div>
                  <span className="text-[11px] font-bold text-charcoal-muted">{strengthMeta[0]}</span>
                </div>
              )}
            </div>
            <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-forest py-3.5 font-heading text-sm font-extrabold text-white shadow-soft transition hover:bg-forest-light disabled:opacity-60">
              <BadgeCheck className="h-4 w-4" />
              {busy ? 'Creating account…' : 'Register Importer Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
