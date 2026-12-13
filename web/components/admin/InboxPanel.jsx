'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest } from '@/lib/client/api';

const when = (v) => new Date(v).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

/** Buyer message inbox: threads on the left, conversation on the right. */
export default function InboxPanel({ token, onUnread }) {
  const [threads, setThreads] = useState([]);
  const [active, setActive] = useState('');
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const endRef = useRef(null);

  const loadThreads = useCallback(async () => {
    try {
      const res = await apiRequest('/api/admin/crm/messages', { token });
      setThreads(res.threads || []);
      onUnread?.(res.unread || 0);
    } catch (err) {
      setError(err.message || 'Could not load messages');
    }
  }, [token, onUnread]);

  const open = useCallback(async (email) => {
    setActive(email);
    try {
      const res = await apiRequest(`/api/admin/crm/messages/${encodeURIComponent(email)}`, { token });
      setMessages(res.messages || []);
      loadThreads();
    } catch (err) {
      setError(err.message);
    }
  }, [token, loadThreads]);

  useEffect(() => {
    loadThreads();
    const id = setInterval(loadThreads, 30000);
    return () => clearInterval(id);
  }, [loadThreads]);
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !active) return;
    try {
      await apiRequest(`/api/admin/crm/messages/${encodeURIComponent(active)}`, { method: 'POST', token, body: { text } });
      setText('');
      setError('');
      open(active);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mt-6 grid min-h-[420px] gap-4 rounded-3xl border border-forest/10 bg-white p-4 shadow-soft md:grid-cols-[280px_1fr]">
      <div className="space-y-1.5 overflow-y-auto md:max-h-[560px]">
        <h2 className="px-1 font-heading text-lg font-extrabold text-forest">Buyer messages</h2>
        {threads.length === 0 && <p className="px-1 text-xs text-charcoal-muted">No messages yet. Buyers can write to you from the buyer portal.</p>}
        {threads.map((t) => (
          <button key={t.buyerEmail} type="button" onClick={() => open(t.buyerEmail)} className={`w-full rounded-xl px-3 py-2 text-left text-xs transition ${active === t.buyerEmail ? 'bg-leaf-light' : 'bg-cream/60 hover:bg-cream'}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-extrabold text-forest">{t.companyName || t.buyerName || t.buyerEmail}</span>
              {t.unread > 0 && <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-extrabold text-white">{t.unread}</span>}
            </div>
            <div className="truncate text-charcoal-muted">{t.last.from === 'team' ? 'You: ' : ''}{t.last.text}</div>
          </button>
        ))}
      </div>

      <div className="flex min-h-[360px] flex-col rounded-2xl bg-cream/50 p-3">
        {!active ? (
          <p className="m-auto text-xs font-bold text-charcoal-muted">Select a conversation</p>
        ) : (
          <>
            <ul className="flex-1 space-y-2 overflow-y-auto pr-1 md:max-h-[460px]">
              {messages.map((m) => (
                <li key={m._id} className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs ${m.from === 'team' ? 'ml-auto bg-forest text-white' : 'bg-white text-charcoal shadow-sm'}`}>
                  {m.reference && <div className="mb-0.5 text-[10px] font-extrabold opacity-70">Re: {m.reference}</div>}
                  <div className="whitespace-pre-wrap font-semibold">{m.text}</div>
                  <div className="mt-1 text-[10px] opacity-60">{m.from === 'team' ? 'NutraGen team' : m.senderName} • {when(m.createdAt)}</div>
                </li>
              ))}
              <li ref={endRef} />
            </ul>
            <form onSubmit={send} className="mt-3 flex gap-2">
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Type your reply…" aria-label="Reply to buyer" className="flex-1 rounded-xl border border-forest/15 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-leaf" />
              <button type="submit" className="rounded-xl bg-harvest px-5 py-2 text-xs font-extrabold text-forest-dark">Send</button>
            </form>
          </>
        )}
        {error && <p className="mt-2 text-[11px] font-bold text-red-700">{error}</p>}
      </div>
    </div>
  );
}
