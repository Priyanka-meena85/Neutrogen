'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlarmClock, Check, Mail, MessageCircle, Plus, Search, Tag, Trash2, X } from 'lucide-react';
import { apiRequest } from '@/lib/client/api';

const inr = (n) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;
const day = (v) => (v ? new Date(v).toLocaleDateString() : '—');
const input = 'rounded-xl border border-forest/15 bg-cream/60 px-3 py-2 text-xs font-semibold text-forest outline-none focus:border-leaf';

// {{name}} {{company}} {{product}} are filled in from the customer record.
const TEMPLATES = [
  {
    id: 'intro',
    label: 'Thanks for your enquiry',
    subject: 'Your enquiry with NutraGen Agro Tech',
    body: 'Hello {{name}},\n\nThank you for your interest in {{product}}. We would be glad to support {{company}}. Please share your target quantity, packaging and destination country so we can prepare an exact quotation.\n\nBest regards,\nNutraGen Agro Tech Export Desk',
  },
  {
    id: 'quote',
    label: 'Quotation follow-up',
    subject: 'Following up on your quotation',
    body: 'Hello {{name}},\n\nI wanted to follow up on the quotation we shared for {{company}}. Please let us know if you would like any change in quantity, grade or packaging, or if you have questions on the specification.\n\nBest regards,\nNutraGen Agro Tech Export Desk',
  },
  {
    id: 'sample',
    label: 'Sample offer',
    subject: 'Sample of {{product}} for your evaluation',
    body: 'Hello {{name}},\n\nWe can send a sample of {{product}} with a batch COA so your team can evaluate quality before placing a bulk order. Please confirm your shipping address and we will arrange dispatch.\n\nBest regards,\nNutraGen Agro Tech Export Desk',
  },
  {
    id: 'reorder',
    label: 'Reorder check-in',
    subject: 'Ready for your next order?',
    body: 'Hello {{name}},\n\nIt has been a while since your last order for {{company}}. Stock of {{product}} is available. Would you like us to prepare a fresh quotation?\n\nBest regards,\nNutraGen Agro Tech Export Desk',
  },
];

const fill = (text, vars) => text.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] || '');

function waNumber(phone) {
  return String(phone || '').replace(/[^\d]/g, '');
}

function Detail({ email, token, onClose, onChanged }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [task, setTask] = useState({ text: '', dueAt: '' });
  const [tag, setTag] = useState('');
  const [tpl, setTpl] = useState(TEMPLATES[0].id);
  const [reply, setReply] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await apiRequest(`/api/admin/crm/customers/${encodeURIComponent(email)}`, { token }));
    } catch (err) {
      setError(err.message || 'Could not load customer');
    }
  }, [email, token]);
  useEffect(() => {
    load();
  }, [load]);

  const post = async (body) => {
    await apiRequest('/api/admin/crm/items', { method: 'POST', token, body: { customerEmail: email, ...body } });
    await load();
    onChanged();
  };
  const patch = async (id, body) => {
    await apiRequest(`/api/admin/crm/items/${id}`, { method: 'PATCH', token, body });
    await load();
    onChanged();
  };
  const remove = async (id) => {
    await apiRequest(`/api/admin/crm/items/${id}`, { method: 'DELETE', token });
    await load();
    onChanged();
  };
  const sendReply = async () => {
    if (!reply.trim()) return;
    try {
      await apiRequest(`/api/admin/crm/messages/${encodeURIComponent(email)}`, { method: 'POST', token, body: { text: reply } });
      setReply('');
      await load();
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  if (error && !data) return <div className="p-6 text-xs font-bold text-red-700">{error}</div>;
  if (!data) return <div className="p-6 text-xs font-bold text-forest">Loading…</div>;

  const c = data.customer;
  const lastProduct = data.enquiries[0]?.productInterest || data.quotes[0]?.items?.[0]?.productName || 'our products';
  const template = TEMPLATES.find((t) => t.id === tpl);
  const vars = { name: c.name || 'there', company: c.companyName || 'your company', product: lastProduct };
  const subject = fill(template.subject, vars);
  const body = fill(template.body, vars);
  const notes = data.items.filter((i) => i.type === 'note');
  const tasks = data.items.filter((i) => i.type === 'task');
  const tags = data.items.filter((i) => i.type === 'tag');

  const logContact = (channel) =>
    apiRequest('/api/admin/crm/items', {
      method: 'POST',
      token,
      body: { customerEmail: email, type: 'note', text: `Sent "${template.label}" by ${channel}` },
    })
      .then(load)
      .then(onChanged)
      .catch(() => {});

  return (
    <div className="space-y-5 p-5 text-xs text-charcoal">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-heading text-lg font-extrabold text-forest">{c.companyName || c.name || c.email}</h3>
          <p className="font-semibold text-charcoal-muted">{[c.name, c.email, c.phone, c.country].filter(Boolean).join(' • ')}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close customer" className="rounded-lg p-1 hover:bg-forest/10"><X className="h-5 w-5" /></button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[['Enquiries', c.enquiries], ['Quotes', c.quotes], ['Approved value', inr(c.approvedValueInr)], ['Samples', c.samples]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-cream p-3"><div className="text-[10px] font-bold uppercase text-charcoal-muted">{k}</div><div className="font-heading text-base font-extrabold text-forest">{v}</div></div>
        ))}
      </div>

      <section>
        <h4 className="mb-2 flex items-center gap-1.5 font-extrabold text-forest"><Tag className="h-3.5 w-3.5" /> Tags</h4>
        <div className="flex flex-wrap items-center gap-1.5">
          {tags.map((t) => (
            <span key={t._id} className="inline-flex items-center gap-1 rounded-full bg-leaf-light px-2.5 py-1 font-bold text-forest">
              {t.text}
              <button type="button" aria-label={`Remove tag ${t.text}`} onClick={() => remove(t._id)}><X className="h-3 w-3" /></button>
            </span>
          ))}
          <form onSubmit={(e) => { e.preventDefault(); if (tag.trim()) post({ type: 'tag', text: tag.trim() }).then(() => setTag('')); }} className="flex gap-1">
            <input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Add tag (e.g. Priority)" maxLength={30} aria-label="New tag" className={`${input} w-40`} />
            <button type="submit" className="rounded-xl bg-forest px-3 text-white" aria-label="Add tag"><Plus className="h-3.5 w-3.5" /></button>
          </form>
        </div>
      </section>

      <section>
        <h4 className="mb-2 flex items-center gap-1.5 font-extrabold text-forest"><AlarmClock className="h-3.5 w-3.5" /> Tasks &amp; reminders</h4>
        <ul className="space-y-1.5">
          {tasks.map((t) => {
            const overdue = !t.done && t.dueAt && new Date(t.dueAt) < new Date(new Date().toDateString());
            return (
              <li key={t._id} className="flex items-center gap-2 rounded-xl bg-cream/70 px-3 py-2">
                <button type="button" aria-label={t.done ? 'Mark as open' : 'Mark as done'} onClick={() => patch(t._id, { done: !t.done })} className={`flex h-5 w-5 items-center justify-center rounded border ${t.done ? 'border-leaf bg-leaf text-white' : 'border-forest/30 bg-white'}`}>{t.done && <Check className="h-3 w-3" />}</button>
                <span className={`flex-1 font-semibold ${t.done ? 'text-charcoal-muted line-through' : ''}`}>{t.text}</span>
                {t.dueAt && <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${overdue ? 'bg-red-100 text-red-700' : 'bg-white text-forest'}`}>{overdue ? 'Overdue • ' : ''}{day(t.dueAt)}</span>}
                <button type="button" aria-label="Delete task" onClick={() => remove(t._id)} className="text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
              </li>
            );
          })}
        </ul>
        <form onSubmit={(e) => { e.preventDefault(); if (task.text.trim()) post({ type: 'task', text: task.text.trim(), dueAt: task.dueAt || null }).then(() => setTask({ text: '', dueAt: '' })); }} className="mt-2 flex flex-wrap gap-2">
          <input value={task.text} onChange={(e) => setTask({ ...task, text: e.target.value })} placeholder="e.g. Send price list" aria-label="New task" className={`${input} min-w-[180px] flex-1`} />
          <input type="date" value={task.dueAt} onChange={(e) => setTask({ ...task, dueAt: e.target.value })} aria-label="Task due date" className={input} />
          <button type="submit" className="rounded-xl bg-forest px-4 py-2 font-extrabold text-white">Add task</button>
        </form>
      </section>

      <section>
        <h4 className="mb-2 font-extrabold text-forest">Notes</h4>
        <form onSubmit={(e) => { e.preventDefault(); if (note.trim()) post({ type: 'note', text: note.trim() }).then(() => setNote('')); }} className="flex gap-2">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note about this customer…" aria-label="New note" className={`${input} flex-1`} />
          <button type="submit" className="rounded-xl bg-forest px-4 py-2 font-extrabold text-white">Save</button>
        </form>
        <ul className="mt-2 space-y-1.5">
          {notes.map((n) => (
            <li key={n._id} className="flex gap-2 rounded-xl bg-cream/70 px-3 py-2">
              <div className="flex-1"><div className="font-semibold">{n.text}</div><div className="text-[10px] text-charcoal-muted">{day(n.createdAt)}{n.createdBy ? ` • ${n.createdBy}` : ''}</div></div>
              <button type="button" aria-label="Delete note" onClick={() => remove(n._id)} className="text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h4 className="mb-2 font-extrabold text-forest">Follow up by email or WhatsApp</h4>
        <select value={tpl} onChange={(e) => setTpl(e.target.value)} aria-label="Message template" className={`${input} w-full`}>
          {TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
        <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-xl bg-cream/70 p-3 font-sans text-[11px]">{body}</pre>
        <div className="mt-2 flex flex-wrap gap-2">
          <a href={`mailto:${c.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`} onClick={() => logContact('email')} className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 font-extrabold text-white"><Mail className="h-3.5 w-3.5" /> Open email</a>
          {waNumber(c.phone) && (
            <a href={`https://wa.me/${waNumber(c.phone)}?text=${encodeURIComponent(body)}`} target="_blank" rel="noreferrer noopener" onClick={() => logContact('WhatsApp')} className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 font-extrabold text-white"><MessageCircle className="h-3.5 w-3.5" /> Open WhatsApp</a>
          )}
        </div>
        <p className="mt-1 text-[10px] text-charcoal-muted">Opens your own email app or WhatsApp with the text filled in. Sending is logged as a note.</p>
      </section>

      <section>
        <h4 className="mb-2 font-extrabold text-forest">Portal messages {c.hasPortal ? '' : '(no portal account yet)'}</h4>
        <ul className="space-y-1.5">
          {data.messages.map((m) => (
            <li key={m._id} className={`rounded-xl px-3 py-2 ${m.from === 'team' ? 'ml-8 bg-leaf-light' : 'mr-8 bg-cream'}`}>
              <div className="text-[10px] font-extrabold text-forest">{m.from === 'team' ? 'NutraGen team' : m.senderName || 'Buyer'} • {day(m.createdAt)}{m.reference ? ` • ${m.reference}` : ''}</div>
              <div className="font-semibold">{m.text}</div>
            </li>
          ))}
        </ul>
        {c.hasPortal && (
          <div className="mt-2 flex gap-2">
            <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Reply in the buyer portal…" aria-label="Reply message" className={`${input} flex-1`} />
            <button type="button" onClick={sendReply} className="rounded-xl bg-forest px-4 py-2 font-extrabold text-white">Send</button>
          </div>
        )}
        {error && <p className="mt-1 text-[11px] font-bold text-red-700">{error}</p>}
      </section>

      <section>
        <h4 className="mb-2 font-extrabold text-forest">History</h4>
        <ul className="space-y-1">
          {data.enquiries.map((e) => <li key={e._id}>📨 Enquiry {e.enquiryCode} — {e.productInterest}, {e.quantity} ({e.status}) • {day(e.createdAt)}</li>)}
          {data.quotes.map((q) => <li key={q._id}>🧾 Quote {q.quoteCode} — {inr(q.totalEstimatedInr)} ({q.status}) • {day(q.createdAt)}</li>)}
          {data.samples.map((s) => <li key={s._id}>📦 Sample {s.sampleCode} ({s.status}) • {day(s.createdAt)}</li>)}
          {data.blends.map((b) => <li key={b._id}>🧪 Blend {b.blendCode} ({b.status}) • {day(b.createdAt)}</li>)}
        </ul>
      </section>
    </div>
  );
}

/** Customer list (merged from enquiries, quotes, samples and portal accounts) with a detail drawer. */
export default function CustomersPanel({ token }) {
  const [customers, setCustomers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [selected, setSelected] = useState('');

  const load = useCallback(async () => {
    try {
      const [c, t] = await Promise.all([
        apiRequest('/api/admin/crm/customers', { token }),
        apiRequest('/api/admin/crm/tasks', { token }),
      ]);
      setCustomers(c.customers || []);
      setTasks(t.tasks || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load customers');
    } finally {
      setLoading(false);
    }
  }, [token]);
  useEffect(() => {
    load();
  }, [load]);

  const allTags = useMemo(() => [...new Set(customers.flatMap((c) => c.tags))].sort(), [customers]);
  const shown = customers.filter((c) => {
    const hay = `${c.name} ${c.companyName} ${c.email} ${c.country}`.toLowerCase();
    return (!q || hay.includes(q.toLowerCase())) && (!tagFilter || c.tags.includes(tagFilter));
  });
  const overdue = tasks.filter((t) => t.overdue);

  return (
    <div className="mt-6 space-y-5">
      <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-soft">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="mr-auto font-heading text-xl font-extrabold text-forest">Customers ({customers.length})</h2>
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-charcoal-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, company, email…" aria-label="Search customers" className={`${input} pl-8`} />
          </label>
          {allTags.length > 0 && (
            <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)} aria-label="Filter by tag" className={input}>
              <option value="">All tags</option>
              {allTags.map((t) => <option key={t}>{t}</option>)}
            </select>
          )}
        </div>

        {tasks.length > 0 && (
          <div className="mt-4 rounded-2xl bg-cream/70 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-forest"><AlarmClock className="h-4 w-4" /> Open tasks ({tasks.length}{overdue.length ? `, ${overdue.length} overdue` : ''})</h3>
            <ul className="mt-2 grid gap-1.5 text-xs sm:grid-cols-2">
              {tasks.slice(0, 6).map((t) => (
                <li key={t._id}>
                  <button type="button" onClick={() => setSelected(t.customerEmail)} className="flex w-full items-center gap-2 rounded-lg bg-white px-3 py-2 text-left hover:bg-leaf-light">
                    <span className="flex-1 font-semibold">{t.text} <span className="text-charcoal-muted">— {t.companyName || t.customerEmail}</span></span>
                    {t.dueAt && <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${t.overdue ? 'bg-red-100 text-red-700' : 'bg-cream text-forest'}`}>{day(t.dueAt)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {error && <p className="mt-3 text-xs font-bold text-red-700">{error}</p>}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-forest/10 text-[10px] font-extrabold uppercase tracking-wider text-charcoal-muted">
                <th className="py-2 pr-4">Customer</th><th className="py-2 pr-4">Country</th><th className="py-2 pr-4">Activity</th><th className="py-2 pr-4">Approved value</th><th className="py-2 pr-4">Tasks</th><th className="py-2">Last activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {loading && <tr><td colSpan={6} className="py-6 text-center font-bold text-forest">Loading customers…</td></tr>}
              {!loading && shown.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-charcoal-muted">No customers yet. They appear automatically from enquiries, quotes and sample requests.</td></tr>}
              {shown.map((c) => (
                <tr key={c.email} onClick={() => setSelected(c.email)} className="cursor-pointer hover:bg-cream/60">
                  <td className="py-3 pr-4">
                    <button type="button" onClick={() => setSelected(c.email)} className="text-left font-bold text-forest">{c.companyName || c.name || c.email}</button>
                    <div className="text-[11px] text-charcoal-muted">{c.email}</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {c.hasPortal && <span className="rounded-full bg-leaf-light px-2 py-0.5 text-[10px] font-extrabold text-forest">Portal</span>}
                      {c.tags.map((t) => <span key={t} className="rounded-full bg-harvest/30 px-2 py-0.5 text-[10px] font-extrabold text-forest-dark">{t}</span>)}
                      {c.unreadMessages > 0 && <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-extrabold text-red-700">{c.unreadMessages} new message{c.unreadMessages > 1 ? 's' : ''}</span>}
                    </div>
                  </td>
                  <td className="py-3 pr-4">{c.country || '—'}</td>
                  <td className="py-3 pr-4">{c.enquiries} enq • {c.quotes} quotes • {c.samples} samples</td>
                  <td className="py-3 pr-4 font-extrabold">{inr(c.approvedValueInr)}</td>
                  <td className="py-3 pr-4">{c.openTasks > 0 ? <span className={c.overdueTasks ? 'font-extrabold text-red-700' : 'font-bold'}>{c.openTasks} open{c.overdueTasks ? ` (${c.overdueTasks} overdue)` : ''}</span> : '—'}</td>
                  <td className="py-3">{day(c.lastActivity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setSelected('')}>
          <aside role="dialog" aria-label="Customer record" className="h-full w-full max-w-xl overflow-y-auto bg-white shadow-elevated" onClick={(e) => e.stopPropagation()}>
            <Detail email={selected} token={token} onClose={() => setSelected('')} onChanged={load} />
          </aside>
        </div>
      )}
    </div>
  );
}
