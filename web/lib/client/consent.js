// Cookie consent + consent-gated analytics (Google Analytics 4 + Microsoft Clarity).
// Set NEXT_PUBLIC_GA_ID (e.g. G-XXXXXXXXXX) and/or NEXT_PUBLIC_CLARITY_ID in the Vercel
// environment to enable tracking.
const KEY = 'nz_cookie_consent';
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID;

export function getConsent() {
  try {
    return localStorage.getItem(KEY); // 'granted' | 'denied' | null
  } catch {
    return null;
  }
}

export function setConsent(value) {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    /* storage blocked: choice applies to this session only */
  }
  if (value === 'granted') loadAnalytics();
  window.dispatchEvent(new CustomEvent('nz:consent', { detail: value }));
}

export function resetConsent() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent('nz:consent', { detail: null }));
}

let loaded = false;
export function loadAnalytics() {
  if (loaded || getConsent() !== 'granted') return;
  loaded = true;

  if (GA_ID) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments); // eslint-disable-line prefer-rest-params
    };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { anonymize_ip: true });
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
    document.head.appendChild(s);
  }

  if (CLARITY_ID) {
    /* eslint-disable */
    (function (c, l, a, r, i, t, y) {
      c[a] =
        c[a] ||
        function () {
          (c[a].q = c[a].q || []).push(arguments);
        };
      t = l.createElement(r);
      t.async = 1;
      t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0];
      y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', CLARITY_ID);
    /* eslint-enable */
  }
}

/** Fire a conversion/engagement event (no-op without consent or GA id). */
export function trackEvent(name, params = {}) {
  if (typeof window.gtag === 'function') window.gtag('event', name, params);
}

export const analyticsConfigured = Boolean(GA_ID || CLARITY_ID);
