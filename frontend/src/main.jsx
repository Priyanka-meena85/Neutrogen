import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

// Report unexpected browser errors to the API (max 5 per page load) so they show up in Admin > Audit logs.
let reported = 0;
function reportClientError(message) {
  if (reported >= 5 || !import.meta.env.PROD) return;
  reported += 1;
  fetch((import.meta.env.VITE_API_URL || '') + '/api/client-error', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, url: window.location.pathname }),
    keepalive: true,
  }).catch(() => {});
}
window.addEventListener('error', (e) => reportClientError(e.message || 'Unknown error'));
window.addEventListener('unhandledrejection', (e) => reportClientError(String(e.reason?.message || e.reason || 'Unhandled rejection')));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Progressive Web App: register the service worker in production builds only.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        // Once the worker is active, hand it the files this page already loaded so they are available offline.
        navigator.serviceWorker.ready.then((r) => {
          const urls = performance
            .getEntriesByType('resource')
            .map((e) => e.name)
            .filter((u) => u.startsWith(window.location.origin) && /\/(assets|images|icons)\//.test(u));
          r.active?.postMessage({ type: 'CACHE_URLS', urls });
        });
        // Check for a new version whenever the app regains focus.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {});
        });
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              window.dispatchEvent(new CustomEvent('nz:sw-updated'));
            }
          });
        });
      })
      .catch(() => {});

    // New worker took control: reload once so users get the fresh build.
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloaded || !hadController) return;
      reloaded = true;
      window.location.reload();
    });
  });
}
