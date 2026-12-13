'use client';

import { useState } from 'react';
import { Plus, Trash2, Truck } from 'lucide-react';
import { apiRequest } from '@/lib/client/api';

export const FULFILMENT_STAGES = ['Confirmed', 'In production', 'Quality check', 'Dispatched', 'In transit', 'Delivered'];

/** Update shipment progress, tracking and shareable documents for one quote/order. */
export default function FulfilmentEditor({ quote, token, onSaved }) {
  const f = quote.fulfilment || {};
  const [stage, setStage] = useState(f.stage || 'Confirmed');
  const [courier, setCourier] = useState(f.courier || '');
  const [trackingNumber, setTrackingNumber] = useState(f.trackingNumber || '');
  const [trackingUrl, setTrackingUrl] = useState(f.trackingUrl || '');
  const [eta, setEta] = useState(f.eta || '');
  const [documents, setDocuments] = useState(f.documents || []);
  const [state, setState] = useState({ busy: false, msg: '' });

  const save = async () => {
    setState({ busy: true, msg: '' });
    try {
      const res = await apiRequest(`/api/admin/quotes/${quote._id}/fulfilment`, {
        method: 'PUT',
        token,
        body: { stage, courier, trackingNumber, trackingUrl, eta, documents },
      });
      onSaved(res.quote);
      setState({ busy: false, msg: 'Saved — visible to the buyer in their portal.' });
    } catch (err) {
      setState({ busy: false, msg: err.message || 'Could not save' });
    }
  };

  const setDoc = (i, key, value) => setDocuments((docs) => docs.map((d, idx) => (idx === i ? { ...d, [key]: value } : d)));
  const input = 'w-full rounded-lg border border-forest/15 bg-white px-2 py-1.5 text-[11px] font-semibold text-forest outline-none focus:border-leaf';

  return (
    <details className="group rounded-xl border border-forest/10 bg-cream/50 p-2 open:bg-white">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[11px] font-extrabold text-forest">
        <Truck className="h-3.5 w-3.5 text-harvest-dark" />
        {f.stage || 'Set shipment'}
      </summary>
      <div className="mt-2 grid min-w-[240px] gap-1.5">
        <select value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Shipment stage" className={input}>
          {FULFILMENT_STAGES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <input value={courier} onChange={(e) => setCourier(e.target.value)} placeholder="Courier / shipping line" aria-label="Courier" className={input} />
        <input value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} placeholder="Tracking / BL number" aria-label="Tracking number" className={input} />
        <input value={trackingUrl} onChange={(e) => setTrackingUrl(e.target.value)} placeholder="Tracking link (https://…)" aria-label="Tracking link" className={input} />
        <input value={eta} onChange={(e) => setEta(e.target.value)} placeholder="ETA (e.g. 12 Jan 2027)" aria-label="ETA" className={input} />
        <div className="text-[10px] font-bold uppercase tracking-wider text-charcoal-muted">Documents for buyer</div>
        {documents.map((d, i) => (
          <div key={i} className="flex gap-1">
            <input value={d.name} onChange={(e) => setDoc(i, 'name', e.target.value)} placeholder="Name (COA)" aria-label="Document name" className={input} />
            <input value={d.url} onChange={(e) => setDoc(i, 'url', e.target.value)} placeholder="https://link" aria-label="Document link" className={input} />
            <button type="button" onClick={() => setDocuments((docs) => docs.filter((_, idx) => idx !== i))} aria-label="Remove document" className="rounded-lg p-1 text-red-600 hover:bg-red-50">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {documents.length < 12 && (
          <button type="button" onClick={() => setDocuments((docs) => [...docs, { name: '', url: '' }])} className="inline-flex w-fit items-center gap-1 text-[11px] font-bold text-leaf">
            <Plus className="h-3 w-3" /> Add document link
          </button>
        )}
        <button type="button" onClick={save} disabled={state.busy} className="mt-1 rounded-full bg-forest px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-60">
          {state.busy ? 'Saving…' : 'Save shipment update'}
        </button>
        {state.msg && <p role="status" className="text-[11px] font-semibold text-charcoal-muted">{state.msg}</p>}
      </div>
    </details>
  );
}
