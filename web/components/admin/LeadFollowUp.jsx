'use client';

import { useState } from 'react';
import { AlarmClock, Check } from 'lucide-react';
import { apiRequest } from '@/lib/client/api';

const toInputDate = (v) => (v ? new Date(v).toISOString().slice(0, 10) : '');

export function isFollowUpOverdue(enq) {
  return Boolean(enq.followUpAt) && enq.status !== 'Closed' && new Date(enq.followUpAt) < new Date(new Date().toDateString());
}

/** Owner, follow-up date and internal note for one enquiry. Saves on click. */
export default function LeadFollowUp({ enquiry, token, onSaved }) {
  const [assignedTo, setAssignedTo] = useState(enquiry.assignedTo || '');
  const [followUpAt, setFollowUpAt] = useState(toInputDate(enquiry.followUpAt));
  const [adminNote, setAdminNote] = useState(enquiry.adminNote || '');
  const [state, setState] = useState('idle'); // idle | saving | saved | error

  const dirty =
    assignedTo !== (enquiry.assignedTo || '') ||
    followUpAt !== toInputDate(enquiry.followUpAt) ||
    adminNote !== (enquiry.adminNote || '');

  const save = async () => {
    setState('saving');
    try {
      const res = await apiRequest(`/api/admin/enquiries/${enquiry._id}`, {
        method: 'PATCH',
        token,
        body: { assignedTo, adminNote, followUpAt: followUpAt || null },
      });
      onSaved(res.enquiry);
      setState('saved');
    } catch {
      setState('error');
    }
  };

  const overdue = isFollowUpOverdue(enquiry);
  const input = 'w-full rounded-lg border border-forest/15 bg-cream/60 px-2 py-1 text-[11px] font-semibold text-forest outline-none focus:border-leaf';

  return (
    <div className="min-w-[210px] space-y-1.5">
      <input value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} placeholder="Owner (e.g. Priya)" aria-label="Assigned to" className={input} />
      <div className="flex items-center gap-1.5">
        <input type="date" value={followUpAt} onChange={(e) => setFollowUpAt(e.target.value)} aria-label="Follow-up date" className={input} />
        {overdue && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-extrabold text-red-700">
            <AlarmClock className="h-3 w-3" /> Overdue
          </span>
        )}
      </div>
      <textarea value={adminNote} onChange={(e) => setAdminNote(e.target.value)} rows={2} placeholder="Internal note" aria-label="Internal note" className={input} />
      {(dirty || state === 'saved' || state === 'error') && (
        <button type="button" onClick={save} disabled={state === 'saving' || !dirty} className="inline-flex items-center gap-1 rounded-full bg-forest px-3 py-1 text-[11px] font-bold text-white disabled:opacity-60">
          {state === 'saved' && !dirty ? <><Check className="h-3 w-3" /> Saved</> : state === 'saving' ? 'Saving…' : state === 'error' ? 'Retry save' : 'Save'}
        </button>
      )}
    </div>
  );
}
