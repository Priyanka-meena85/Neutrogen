'use client';

import { useState } from 'react';
import { BadgeCheck, CheckCircle2, FileDown, Loader2 } from 'lucide-react';
import { apiRequest, getApiUrl } from '@/lib/client/api';
import { trackEvent } from '@/lib/client/consent';
import { REGISTRATIONS } from '@/lib/client/company';

/** Lead-magnet: the export catalogue is released after a short form (and recorded as a lead). */
export function CatalogueDownload() {
  const [form, setForm] = useState({ name: '', companyName: '', email: '' });
  const [state, setState] = useState({ busy: false, error: '', url: '' });

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: '', url: '' });
    try {
      const res = await apiRequest('/api/resources/request', { method: 'POST', body: { ...form, resource: 'catalogue' } });
      trackEvent('generate_lead', { method: 'catalogue_download' });
      setState({ busy: false, error: '', url: getApiUrl(res.downloadUrl) });
      window.open(getApiUrl(res.downloadUrl), '_blank', 'noopener');
    } catch (err) {
      setState({ busy: false, error: err.message || 'Something went wrong. Please try again.', url: '' });
    }
  };

  return (
    <section className="px-4 py-12 sm:px-6 lg:px-8">
      <div className="bg-emerald-rich gold-frame mx-auto grid max-w-5xl items-center gap-8 rounded-[2rem] px-6 py-10 text-white shadow-elevated sm:px-10 lg:grid-cols-2">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-harvest/50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#F1D98A]">
            <FileDown className="h-3.5 w-3.5" /> Free download
          </span>
          <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">Get the export catalogue</h2>
          <p className="mt-2 text-sm leading-relaxed text-cream/85">
            Every SKU by category with form, MOQ and shelf life, plus how to request pricing, samples and private-label packing. We also email you the link.
          </p>
        </div>

        {state.url ? (
          <div className="rounded-2xl border border-white/15 bg-white/10 p-6 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-[#F1D98A]" />
            <p className="mt-2 font-heading text-base font-extrabold">Your catalogue is ready</p>
            <a href={state.url} target="_blank" rel="noreferrer" className="bg-gold-gradient mt-4 inline-flex rounded-full px-6 py-2.5 text-sm font-extrabold text-forest-dark hover:brightness-110">
              Download PDF
            </a>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <input required value={form.name} onChange={set('name')} placeholder="Your name" aria-label="Your name" className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-cream/60 outline-none focus:border-harvest" />
            <input required value={form.companyName} onChange={set('companyName')} placeholder="Company" aria-label="Company" className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-cream/60 outline-none focus:border-harvest" />
            <input required type="email" value={form.email} onChange={set('email')} placeholder="Work email" aria-label="Work email" className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-cream/60 outline-none focus:border-harvest" />
            {state.error && <p role="alert" className="text-xs font-bold text-red-200">{state.error}</p>}
            <button type="submit" disabled={state.busy} className="bg-gold-gradient inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 font-heading text-sm font-extrabold text-forest-dark hover:brightness-110 disabled:opacity-60">
              {state.busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
              Send me the catalogue
            </button>
            <p className="text-[11px] text-cream/60">We use your details only to send the catalogue and follow up on your enquiry. See our Privacy Policy.</p>
          </form>
        )}
      </div>
    </section>
  );
}

/** Registrations strip: renders only the identifiers filled in lib/company.js. */
export function RegistrationsStrip() {
  const filled = REGISTRATIONS.filter((r) => r.value);
  if (!filled.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h2 className="text-center font-heading text-sm font-extrabold uppercase tracking-widest text-forest/70">Company registrations</h2>
      <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filled.map((r) => (
          <div key={r.label} className="flex items-center gap-3 rounded-2xl border border-harvest/30 bg-white p-4 shadow-sm">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-harvest-light text-harvest-dark">
              <BadgeCheck className="h-5 w-5" />
            </span>
            <div>
              <dt className="text-[11px] font-semibold text-charcoal-muted">{r.label}</dt>
              <dd className="text-sm font-extrabold text-forest">{r.value}</dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}
