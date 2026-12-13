'use client';

import { useMemo, useState } from 'react';
import { Building2, Mail, Phone, Search } from 'lucide-react';

const LEAD_COLUMNS = [
  { id: 'New', color: '#C9A227' },
  { id: 'Contacted', color: '#4F9C7C' },
  { id: 'Qualified', color: '#2A8F65' },
  { id: 'Closed', color: '#0B3D2E' },
];
const QUOTE_COLUMNS = [
  { id: 'Pending', color: '#C9A227' },
  { id: 'Quoted', color: '#4F9C7C' },
  { id: 'Approved', color: '#2A8F65' },
];

const usd = (inr) => `$${Math.round(Number(inr || 0) * 0.0119).toLocaleString('en-US')}`;

function ageLabel(iso) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return d <= 0 ? 'today' : `${d}d`;
}

export default function PipelineBoard({ enquiries, quotes, onMoveEnquiry, onMoveQuote }) {
  const [mode, setMode] = useState('leads');
  const [query, setQuery] = useState('');
  const [dragId, setDragId] = useState('');
  const [overCol, setOverCol] = useState('');
  const [busy, setBusy] = useState('');

  const isLeads = mode === 'leads';
  const columns = isLeads ? LEAD_COLUMNS : QUOTE_COLUMNS;
  const rows = isLeads ? enquiries : quotes;
  const q = query.trim().toLowerCase();

  const grouped = useMemo(() => {
    const filtered = rows.filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q));
    return Object.fromEntries(columns.map((c) => [c.id, filtered.filter((r) => r.status === c.id)]));
  }, [rows, columns, q]);

  const move = async (id, status) => {
    const row = rows.find((r) => r._id === id);
    if (!row || row.status === status) return;
    setBusy(id);
    try {
      await (isLeads ? onMoveEnquiry(id, status) : onMoveQuote(id, status));
    } finally {
      setBusy('');
    }
  };

  const total = (col) => (isLeads ? grouped[col].length : usd(grouped[col].reduce((a, r) => a + Number(r.totalEstimatedInr || 0), 0)));

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-extrabold text-forest">Sales pipeline</h2>
          <p className="text-xs text-charcoal-muted">Drag cards between stages or use the quick buttons. Changes are audit-logged.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-forest/15 bg-white p-1 text-xs font-extrabold">
            {[
              ['leads', 'Leads'],
              ['quotes', 'Quotes'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={`rounded-full px-4 py-1.5 ${mode === id ? 'bg-forest text-white' : 'text-forest'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 rounded-full border border-forest/15 bg-white px-3 py-1.5 text-xs">
            <Search className="h-3.5 w-3.5 text-charcoal-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company, email, product…"
              className="w-48 bg-transparent outline-none"
              aria-label="Search pipeline"
            />
          </label>
        </div>
      </div>

      <div className={`mt-4 grid gap-4 ${isLeads ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {columns.map((col) => (
          <div
            key={col.id}
            onDragOver={(e) => {
              e.preventDefault();
              setOverCol(col.id);
            }}
            onDragLeave={() => setOverCol('')}
            onDrop={(e) => {
              e.preventDefault();
              setOverCol('');
              move(dragId || e.dataTransfer.getData('text/plain'), col.id);
              setDragId('');
            }}
            className={`flex min-h-[320px] flex-col rounded-2xl border bg-white/70 p-3 transition ${overCol === col.id ? 'border-leaf bg-leaf-light/50' : 'border-forest/10'}`}
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="flex items-center gap-2 text-xs font-extrabold text-forest">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: col.color }} />
                {col.id}
                <span className="rounded-full bg-forest/10 px-2 py-0.5 text-[10px]">{grouped[col.id].length}</span>
              </span>
              {!isLeads && <span className="text-[11px] font-extrabold text-charcoal-muted">{total(col.id)}</span>}
            </div>
            <div className="flex-1 space-y-2.5">
              {grouped[col.id].map((r) => (
                <article
                  key={r._id}
                  draggable
                  onDragStart={(e) => {
                    setDragId(r._id);
                    e.dataTransfer.setData('text/plain', r._id);
                  }}
                  onDragEnd={() => setDragId('')}
                  className={`cursor-grab rounded-xl border border-forest/10 bg-white p-3 shadow-sm transition hover:shadow-soft active:cursor-grabbing ${busy === r._id ? 'opacity-50' : ''}`}
                  style={{ borderLeft: `3px solid ${col.color}` }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-forest">
                      <Building2 className="h-3.5 w-3.5 text-charcoal-muted" />
                      {r.companyName}
                    </div>
                    <span className="shrink-0 text-[10px] font-semibold text-charcoal-muted">{ageLabel(r.createdAt)}</span>
                  </div>
                  {isLeads ? (
                    <>
                      <div className="mt-1 text-[11px] font-semibold text-charcoal">
                        {r.productInterest} • {r.quantity}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-3 text-[10px] text-charcoal-muted">
                        <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" />{r.email}</span>
                        <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{r.phone}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="mt-1 font-heading text-lg font-extrabold text-forest">{usd(r.totalEstimatedInr)}</div>
                      <div className="text-[11px] text-charcoal-muted">
                        {r.quoteCode} • {(r.items || []).length} items • {r.destination}
                      </div>
                    </>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1">
                    {columns
                      .filter((c) => c.id !== r.status)
                      .map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => move(r._id, c.id)}
                          className="rounded-full border border-forest/15 px-2 py-0.5 text-[10px] font-bold text-forest hover:bg-forest hover:text-white"
                        >
                          → {c.id}
                        </button>
                      ))}
                  </div>
                </article>
              ))}
              {grouped[col.id].length === 0 && (
                <div className="rounded-xl border border-dashed border-forest/15 p-4 text-center text-[11px] font-semibold text-charcoal-muted">
                  Drop cards here
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
