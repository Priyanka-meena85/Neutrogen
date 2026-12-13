'use client';

import { CheckCircle2, ExternalLink, FileDown } from 'lucide-react';

const STAGES = ['Confirmed', 'In production', 'Quality check', 'Dispatched', 'In transit', 'Delivered'];

/** Shipment progress, tracking link and shared documents for an order (set by the export desk). */
export default function OrderTimeline({ fulfilment }) {
  if (!fulfilment?.stage) return null;
  const current = Math.max(0, STAGES.indexOf(fulfilment.stage));

  return (
    <div className="basis-full border-t border-forest/10 pt-4">
      <ol className="grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label={`Order progress: ${fulfilment.stage}`}>
        {STAGES.map((s, i) => {
          const done = i <= current;
          return (
            <li key={s} className="flex flex-col items-center text-center">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-extrabold ${done ? 'bg-gold-gradient text-forest-dark' : 'bg-forest/10 text-forest/50'}`}>
                {done && i < current ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
              </span>
              <span className={`mt-1.5 text-[10px] font-bold leading-tight ${i === current ? 'text-forest' : done ? 'text-forest/80' : 'text-charcoal-muted'}`}>{s}</span>
            </li>
          );
        })}
      </ol>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-charcoal-muted">
        {fulfilment.courier && <span><strong className="text-forest">Carrier:</strong> {fulfilment.courier}</span>}
        {fulfilment.trackingNumber && <span><strong className="text-forest">Tracking:</strong> {fulfilment.trackingNumber}</span>}
        {fulfilment.eta && <span><strong className="text-forest">ETA:</strong> {fulfilment.eta}</span>}
        {fulfilment.trackingUrl && (
          <a href={fulfilment.trackingUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 font-extrabold text-leaf hover:underline">
            Track shipment <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      {fulfilment.documents?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {fulfilment.documents.map((d) => (
            <a key={`${d.name}-${d.url}`} href={d.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 rounded-full border border-forest/20 bg-white px-3 py-1 text-[11px] font-bold text-forest hover:bg-forest hover:text-white">
              <FileDown className="h-3 w-3" /> {d.name}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
