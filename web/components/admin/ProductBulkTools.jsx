'use client';

import { useRef, useState } from 'react';
import { Download, Percent, Upload } from 'lucide-react';
import { apiRequest, getApiUrl } from '@/lib/client/api';
import { parseCsv } from '@/lib/client/csv';
import { CATEGORIES } from '@/lib/client/categories';

const btn = 'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition';

/** CSV export/import and bulk price change for the Products tab. */
export default function ProductBulkTools({ token, onChanged }) {
  const fileRef = useRef(null);
  const [msg, setMsg] = useState(null); // { ok, text }
  const [busy, setBusy] = useState(false);
  const [price, setPrice] = useState({ category: '', mode: 'percent', value: '' });

  const exportCsv = async () => {
    setBusy(true);
    try {
      const res = await fetch(getApiUrl('/api/admin/crm/products/export.csv'), {
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Export failed');
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = 'nutragen-products.csv';
      a.click();
      URL.revokeObjectURL(url);
      setMsg({ ok: true, text: 'Catalogue exported. Edit it in Excel, then import it back.' });
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const importCsv = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const rows = parseCsv(await file.text());
      if (!rows.length) throw new Error('The file has no product rows. Use the exported CSV as a template.');
      const res = await apiRequest('/api/admin/crm/products/import', { method: 'POST', token, body: { rows } });
      const first = res.errors?.[0];
      setMsg({
        ok: res.rejected === 0,
        text: `Imported: ${res.created} new, ${res.updated} updated, ${res.rejected} rejected.${first ? ` First problem (line ${first.line}): ${first.error}` : ''}`,
      });
      onChanged?.();
    } catch (err) {
      setMsg({ ok: false, text: err.message || 'Import failed' });
    } finally {
      setBusy(false);
    }
  };

  const applyPrice = async (e) => {
    e.preventDefault();
    if (!price.category) return setMsg({ ok: false, text: 'Choose a category first.' });
    const what = price.mode === 'percent' ? `a ${price.value}% price change` : `a price of INR ${price.value}/kg`;
    if (!window.confirm(`Apply ${what} to every product in "${price.category}"?`)) return;
    setBusy(true);
    try {
      const res = await apiRequest('/api/admin/crm/products/bulk-price', {
        method: 'POST',
        token,
        body: { category: price.category, mode: price.mode, value: Number(price.value) },
      });
      setMsg({ ok: true, text: `Updated prices on ${res.updated} products.` });
      setPrice({ ...price, value: '' });
      onChanged?.();
    } catch (err) {
      setMsg({ ok: false, text: err.message || 'Price update failed' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-3xl border border-forest/10 bg-white p-5 shadow-soft">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="mr-auto font-heading text-sm font-extrabold text-forest">Bulk tools</h3>
        <button type="button" disabled={busy} onClick={exportCsv} className={`${btn} bg-cream text-forest hover:bg-forest/10`}>
          <Download className="h-4 w-4" /> Export CSV
        </button>
        <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className={`${btn} bg-cream text-forest hover:bg-forest/10`}>
          <Upload className="h-4 w-4" /> Import CSV
        </button>
        <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={importCsv} aria-label="Import products CSV" />
      </div>

      <form onSubmit={applyPrice} className="mt-4 flex flex-wrap items-end gap-3 border-t border-forest/10 pt-4">
        <label className="text-[11px] font-bold text-forest">
          Category
          <select value={price.category} onChange={(e) => setPrice({ ...price, category: e.target.value })} className="mt-1 block rounded-xl border border-forest/15 bg-white px-3 py-2 text-xs">
            <option value="">Select…</option>
            {CATEGORIES.map((c) => (
              <option key={c.slug || c.name} value={c.name}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="text-[11px] font-bold text-forest">
          Change
          <select value={price.mode} onChange={(e) => setPrice({ ...price, mode: e.target.value })} className="mt-1 block rounded-xl border border-forest/15 bg-white px-3 py-2 text-xs">
            <option value="percent">By percent (+/−)</option>
            <option value="set">Set price (INR/kg)</option>
          </select>
        </label>
        <label className="text-[11px] font-bold text-forest">
          {price.mode === 'percent' ? 'Percent' : 'INR per kg'}
          <input required type="number" step="any" value={price.value} onChange={(e) => setPrice({ ...price, value: e.target.value })} placeholder={price.mode === 'percent' ? 'e.g. 5 or -10' : 'e.g. 450'} className="mt-1 block w-32 rounded-xl border border-forest/15 px-3 py-2 text-xs" />
        </label>
        <button type="submit" disabled={busy} className={`${btn} bg-harvest text-forest-dark shadow-soft disabled:opacity-60`}>
          <Percent className="h-4 w-4" /> Apply to category
        </button>
      </form>

      {msg && (
        <p role="status" className={`mt-3 rounded-xl px-3 py-2 text-xs font-bold ${msg.ok ? 'bg-leaf-light text-forest' : 'bg-red-50 text-red-700'}`}>
          {msg.text}
        </p>
      )}
      <p className="mt-3 text-[11px] text-charcoal-muted">
        CSV columns: name, slug, category, form, pricePerKg, moqKg, … Lists such as uses use “|” between items. Rows are matched by slug: existing products are updated, new slugs are created.
      </p>
    </div>
  );
}
