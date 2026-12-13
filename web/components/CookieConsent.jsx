'use client';

import { useEffect, useState } from 'react';
import { Link, useLocation } from '@/components/router-compat';
import { Cookie } from 'lucide-react';
import { getConsent, loadAnalytics, setConsent } from '@/lib/client/consent';

export default function CookieConsent() {
  const [choice, setChoice] = useState(() => getConsent());
  const { pathname } = useLocation();

  useEffect(() => {
    loadAnalytics();
    const onChange = (e) => setChoice(e.detail);
    window.addEventListener('nz:consent', onChange);
    return () => window.removeEventListener('nz:consent', onChange);
  }, []);

  if (choice || pathname.startsWith('/admin')) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      className="fixed inset-x-3 z-50 mx-auto max-w-md rounded-2xl border border-harvest/40 bg-forest-dark p-3 text-cream shadow-elevated [bottom:calc(5.5rem+env(safe-area-inset-bottom))] sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-sm sm:[bottom:1rem]"
    >
      <div className="flex items-center gap-2.5">
        <Cookie className="h-4 w-4 shrink-0 text-harvest" />
        <p className="text-[11px] leading-snug text-cream/90">
          Essential cookies run the site; consent enables analytics.{' '}
          <Link to="/privacy" className="font-bold text-harvest underline">Privacy Policy</Link>
        </p>
      </div>
      <div className="mt-2 flex justify-end gap-2">
        <button type="button" onClick={() => setConsent('denied')} className="rounded-full border border-white/25 px-3 py-1 text-[11px] font-bold text-white hover:bg-white/10">
          Essential only
        </button>
        <button type="button" onClick={() => setConsent('granted')} className="bg-gold-gradient rounded-full px-3 py-1 text-[11px] font-extrabold text-forest-dark hover:brightness-110">
          Accept
        </button>
      </div>
    </div>
  );
}
