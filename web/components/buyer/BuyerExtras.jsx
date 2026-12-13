'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@/components/router-compat';
import { FileDown, FileText, Heart, MessageSquare, Plus, Trash2 } from 'lucide-react';
import { apiRequest, getApiUrl } from '@/lib/client/api';
import { useQuote } from '@/context/QuoteContext';

const when = (v) => new Date(v).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
const tabBtn = (on) =>
  `inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition ${on ? 'bg-forest text-white' : 'bg-cream text-forest hover:bg-forest/10'}`;

function SavedProducts({ products, token }) {
  const { addToBasket, formatPrice } = useQuote();
  const [slugs, setSlugs] = useState([]);
  const [pick, setPick] = useState('');
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    apiRequest('/api/buyer/wishlist', { token })
      .then((r) => setSlugs(r.wishlist || []))
      .catch((e) => setError(e.message || 'Could not load saved products'))
      .finally(() => setLoaded(true));
  }, [token]);

  const save = async (next) => {
    const prev = slugs;
    setSlugs(next);
    try {
      const r = await apiRequest('/api/buyer/wishlist', { method: 'PUT', token, body: { wishlist: next } });
      setSlugs(r.wishlist);
      setError('');
    } catch (e) {
      setSlugs(prev);
      setError(e.message || 'Could not save');
    }
  };

  const bySlug = useMemo(() => Object.fromEntries(products.map((p) => [p.slug, p])), [products]);
  const saved = slugs.map((s) => bySlug[s]).filter(Boolean);
  const available = products.filter((p) => !slugs.includes(p.slug));

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (pick) save([...slugs, pick]).then(() => setPick(''));
        }}
        className="flex flex-wrap gap-2"
      >
        <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Product to save" className="min-w-[220px] flex-1 rounded-xl border border-forest/15 bg-white px-3 py-2 text-xs font-semibold">
          <option value="">Choose a product to save…</option>
          {available.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
        </select>
        <button type="submit" disabled={!pick} className="inline-flex items-center gap-1.5 rounded-full bg-harvest px-4 py-2 text-xs font-extrabold text-forest-dark disabled:opacity-50">
          <Plus className="h-4 w-4" /> Save
        </button>
      </form>
      {error && <p className="mt-2 text-xs font-bold text-red-700">{error}</p>}
      {loaded && saved.length === 0 && (
        <p className="mt-4 rounded-xl bg-cream p-4 text-xs text-charcoal-muted">
          No saved products yet. Save the ones you buy often to find them quickly and add them to a quote in one click.
        </p>
      )}
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {saved.map((p) => (
          <li key={p.slug} className="flex gap-3 rounded-2xl border border-forest/10 bg-cream/40 p-3 text-xs">
            <img src={p.image} alt={p.imageAlt || p.name} loading="lazy" className="h-16 w-16 shrink-0 rounded-xl bg-white object-cover" />
            <div className="min-w-0 flex-1">
              <Link to={`/products/${p.slug}`} className="block truncate font-heading text-sm font-extrabold text-forest hover:underline">{p.name}</Link>
              <div className="text-charcoal-muted">{p.needsReview ? 'Price on request' : `${formatPrice(p.pricePerKg)}/kg`} • MOQ {p.moqKg} kg</div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={() => addToBasket(p, p.moqKg)} className="rounded-full bg-forest px-3 py-1 font-bold text-white">Add to quote</button>
                <a href={getApiUrl(`/api/products/${p.slug}/tds.pdf`)} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-bold text-forest"><FileDown className="h-3 w-3" /> Spec sheet</a>
                <button type="button" aria-label={`Remove ${p.name} from saved`} onClick={() => save(slugs.filter((s) => s !== p.slug))} className="rounded-full p-1 text-red-600 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Documents({ quotes }) {
  const rows = quotes
    .map((q) => ({ q, docs: q.fulfilment?.documents || [] }))
    .filter((r) => r.docs.length);
  return (
    <div className="space-y-3 text-xs">
      {rows.length === 0 && (
        <p className="rounded-xl bg-cream p-4 text-charcoal-muted">
          Documents appear here once your order ships: commercial invoice, packing list, certificate of analysis and more. Product spec sheets are under each saved product.
        </p>
      )}
      {rows.map(({ q, docs }) => (
        <div key={q._id} className="rounded-2xl border border-forest/10 bg-cream/40 p-4">
          <div className="font-heading text-sm font-extrabold text-forest">Order {q.quoteCode}{q.fulfilment?.stage ? ` • ${q.fulfilment.stage}` : ''}</div>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {docs.map((d) => (
              <li key={`${q._id}-${d.url}`}>
                <a href={d.url} target="_blank" rel="noreferrer noopener" className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 font-bold text-forest hover:bg-leaf-light">
                  <FileText className="h-4 w-4 shrink-0" /> <span className="truncate">{d.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Messages({ quotes, token, onRead }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const r = await apiRequest('/api/buyer/messages', { token });
      setMessages(r.messages || []);
      onRead?.();
    } catch (e) {
      setError(e.message || 'Could not load messages');
    }
  }, [token, onRead]);

  useEffect(() => {
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [load]);
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await apiRequest('/api/buyer/messages', { method: 'POST', token, body: { text, reference } });
      setText('');
      setError('');
      await load();
    } catch (err) {
      setError(err.message || 'Could not send');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="text-xs">
      <ul className="max-h-80 space-y-2 overflow-y-auto rounded-2xl bg-cream/50 p-3">
        {messages.length === 0 && <li className="p-2 text-charcoal-muted">Ask the NutraGen export desk about an order, a quote or a product. We reply here.</li>}
        {messages.map((m) => (
          <li key={m._id} className={`max-w-[85%] rounded-2xl px-3 py-2 ${m.from === 'buyer' ? 'ml-auto bg-forest text-white' : 'bg-white text-charcoal shadow-sm'}`}>
            {m.reference && <div className="mb-0.5 text-[10px] font-extrabold opacity-70">Re: {m.reference}</div>}
            <div className="whitespace-pre-wrap font-semibold">{m.text}</div>
            <div className="mt-1 text-[10px] opacity-60">{m.from === 'buyer' ? 'You' : 'NutraGen team'} • {when(m.createdAt)}</div>
          </li>
        ))}
        <li ref={endRef} />
      </ul>
      <form onSubmit={send} className="mt-3 space-y-2">
        {quotes.length > 0 && (
          <select value={reference} onChange={(e) => setReference(e.target.value)} aria-label="Related quote or order" className="w-full rounded-xl border border-forest/15 bg-white px-3 py-2 font-semibold sm:w-72">
            <option value="">General question</option>
            {quotes.map((q) => <option key={q._id} value={q.quoteCode}>About {q.quoteCode}</option>)}
          </select>
        )}
        <div className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Write a message…" aria-label="Message to NutraGen" className="flex-1 rounded-xl border border-forest/15 bg-white px-3 py-2 font-semibold outline-none focus:border-leaf" />
          <button type="submit" disabled={sending || !text.trim()} className="rounded-xl bg-harvest px-5 py-2 font-extrabold text-forest-dark disabled:opacity-60">Send</button>
        </div>
      </form>
      {error && <p className="mt-2 font-bold text-red-700">{error}</p>}
    </div>
  );
}

/** Saved products, document hub and messages for the buyer portal. */
export default function BuyerExtras({ products, quotes }) {
  const { buyerToken } = useQuote();
  const [tab, setTab] = useState('saved');
  const [unread, setUnread] = useState(0);

  const refreshUnread = useCallback(() => {
    apiRequest('/api/buyer/messages/unread', { token: buyerToken })
      .then((r) => setUnread(r.unread || 0))
      .catch(() => {});
  }, [buyerToken]);
  useEffect(() => {
    refreshUnread();
    const id = setInterval(refreshUnread, 60000);
    return () => clearInterval(id);
  }, [refreshUnread]);

  return (
    <section className="rounded-2xl border border-forest/10 bg-white p-5 shadow-soft" aria-label="Saved products, documents and messages">
      <div role="tablist" className="mb-4 flex flex-wrap gap-2">
        <button type="button" role="tab" aria-selected={tab === 'saved'} onClick={() => setTab('saved')} className={tabBtn(tab === 'saved')}><Heart className="h-3.5 w-3.5" /> Saved products</button>
        <button type="button" role="tab" aria-selected={tab === 'docs'} onClick={() => setTab('docs')} className={tabBtn(tab === 'docs')}><FileText className="h-3.5 w-3.5" /> Documents</button>
        <button type="button" role="tab" aria-selected={tab === 'messages'} onClick={() => setTab('messages')} className={tabBtn(tab === 'messages')}>
          <MessageSquare className="h-3.5 w-3.5" /> Messages
          {unread > 0 && tab !== 'messages' && <span className="rounded-full bg-red-600 px-1.5 text-[10px] text-white">{unread}</span>}
        </button>
      </div>
      {tab === 'saved' && <SavedProducts products={products} token={buyerToken} />}
      {tab === 'docs' && <Documents quotes={quotes} />}
      {tab === 'messages' && <Messages quotes={quotes} token={buyerToken} onRead={() => setUnread(0)} />}
    </section>
  );
}
