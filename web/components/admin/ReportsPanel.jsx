'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/client/api';

const inr = (n) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;

function Bars({ title, rows, valueKey = 'count', format = (v) => v, empty = 'No data in this period.' }) {
  const max = Math.max(1, ...rows.map((r) => r[valueKey]));
  return (
    <section className="rounded-3xl border border-forest/10 bg-white p-5 shadow-soft">
      <h3 className="font-heading text-sm font-extrabold text-forest">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-xs text-charcoal-muted">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {rows.map((r) => (
            <li key={r.label} className="text-xs">
              <div className="flex justify-between gap-3 font-bold text-charcoal">
                <span className="truncate">{r.label}</span>
                <span className="shrink-0 text-forest">{format(r[valueKey])}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-cream">
                <div className="h-full rounded-full bg-leaf" style={{ width: `${Math.max(3, (r[valueKey] / max) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Sales reports: demand by product and country, conversion and monthly trend. */
export default function ReportsPanel({ token }) {
  const [days, setDays] = useState(90);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await apiRequest(`/api/admin/crm/reports?days=${days}`, { token }));
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load reports');
    }
  }, [days, token]);
  useEffect(() => {
    load();
  }, [load]);

  if (error) return <p className="mt-6 text-xs font-bold text-red-700">{error}</p>;
  if (!data) return <p className="mt-6 text-xs font-bold text-forest">Loading reports…</p>;

  const t = data.totals;
  const kpis = [
    ['Enquiries', t.enquiries],
    ['Quotes', t.quotes],
    ['Enquiry → quote', `${t.enquiryToQuotePct}%`],
    ['Quote win rate', `${t.conversionPct}%`],
    ['Approved value', inr(t.approvedValueInr)],
    ['Open quote value', inr(t.pipelineValueInr)],
  ];
  const maxMonth = Math.max(1, ...data.monthly.map((m) => m.enquiries + m.quotes));

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto font-heading text-xl font-extrabold text-forest">Sales reports</h2>
        <label className="text-xs font-bold text-forest">
          Period{' '}
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="rounded-xl border border-forest/15 bg-white px-3 py-2 text-xs">
            {[30, 90, 180, 365].map((d) => <option key={d} value={d}>Last {d} days</option>)}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        {kpis.map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-forest/10 bg-white p-4 shadow-soft">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-charcoal-muted">{k}</div>
            <div className="mt-1 font-heading text-xl font-extrabold text-forest">{v}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Bars title="Most requested products (enquiries)" rows={data.leadsByProduct} />
        <Bars title="Top products by quoted value" rows={data.topProducts.map((p) => ({ label: p.label, count: p.valueInr }))} format={inr} empty="No quotes with items in this period." />
        <Bars title="Leads by country" rows={data.leadsByCountry} empty="Country is known once a customer has a portal account or sample request." />
        <Bars title="Enquiry status" rows={data.leadsByStatus} />
        <Bars title="Quote status" rows={data.quotesByStatus} />
        <section className="rounded-3xl border border-forest/10 bg-white p-5 shadow-soft">
          <h3 className="font-heading text-sm font-extrabold text-forest">Monthly trend</h3>
          {data.monthly.length === 0 ? (
            <p className="mt-3 text-xs text-charcoal-muted">No data in this period.</p>
          ) : (
            <div className="mt-4 flex h-40 items-stretch gap-3" role="img" aria-label="Monthly enquiries and quotes">
              {data.monthly.map((m) => (
                <div key={m.month} className="flex flex-1 flex-col items-center gap-1 text-[10px] font-bold text-charcoal-muted">
                  <div className="flex w-full flex-1 items-end gap-1">
                    <div title={`${m.enquiries} enquiries`} className="flex-1 rounded-t bg-harvest" style={{ height: `${(m.enquiries / maxMonth) * 100}%` }} />
                    <div title={`${m.quotes} quotes`} className="flex-1 rounded-t bg-leaf" style={{ height: `${(m.quotes / maxMonth) * 100}%` }} />
                  </div>
                  {m.month.slice(2)}
                </div>
              ))}
            </div>
          )}
          <div className="mt-3 flex gap-4 text-[11px] font-bold text-charcoal-muted">
            <span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded bg-harvest" /> Enquiries</span>
            <span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded bg-leaf" /> Quotes</span>
          </div>
        </section>
      </div>
    </div>
  );
}
