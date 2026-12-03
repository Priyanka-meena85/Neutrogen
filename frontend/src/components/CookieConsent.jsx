import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Cookie } from 'lucide-react';
import { getConsent, loadAnalytics, setConsent } from '../lib/consent';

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
      className="fixed inset-x-3 bottom-20 z-50 mx-auto max-w-xl rounded-2xl border border-harvest/40 bg-forest-dark p-4 text-cream shadow-elevated sm:bottom-4 sm:left-4 sm:right-auto"
    >
      <div className="flex items-start gap-3">
        <Cookie className="mt-0.5 h-5 w-5 shrink-0 text-harvest" />
        <p className="text-xs leading-relaxed text-cream/90">
          We use essential cookies to run the site and, with your consent, anonymous analytics to improve it. See our{' '}
          <Link to="/privacy" className="font-bold text-harvest underline">Privacy Policy</Link>.
        </p>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={() => setConsent('denied')} className="rounded-full border border-white/25 px-4 py-1.5 text-xs font-bold text-white hover:bg-white/10">
          Essential only
        </button>
        <button type="button" onClick={() => setConsent('granted')} className="bg-gold-gradient rounded-full px-4 py-1.5 text-xs font-extrabold text-forest-dark hover:brightness-110">
          Accept
        </button>
      </div>
    </div>
  );
}
