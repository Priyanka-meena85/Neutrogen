// Cloudflare Turnstile (invisible bot check). Inactive unless NEXT_PUBLIC_TURNSTILE_SITE_KEY is set.
// Enable the matching server check by setting TURNSTILE_SECRET_KEY in Vercel — set both together.
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let scriptPromise = null;
function loadScript() {
  if (window.turnstile) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SCRIPT;
      s.async = true;
      s.onload = resolve;
      s.onerror = () => {
        scriptPromise = null;
        reject(new Error('Bot check failed to load'));
      };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

export const turnstileEnabled = Boolean(SITE_KEY);

/** Resolves with a one-time token ('' when Turnstile is not configured). */
export async function getTurnstileToken() {
  if (!SITE_KEY) return '';
  await loadScript();
  return new Promise((resolve, reject) => {
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;bottom:12px;right:12px;z-index:70';
    document.body.appendChild(host);
    const cleanup = (id) => {
      try {
        window.turnstile.remove(id);
      } catch {
        /* already removed */
      }
      host.remove();
    };
    const id = window.turnstile.render(host, {
      sitekey: SITE_KEY,
      appearance: 'interaction-only', // visible only if Cloudflare needs the visitor to interact
      callback: (token) => {
        cleanup(id);
        resolve(token);
      },
      'error-callback': () => {
        cleanup(id);
        reject(new Error('Bot verification failed. Please retry.'));
      },
    });
  });
}
