import { getTurnstileToken, turnstileEnabled } from './turnstile';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function getApiUrl(path) {
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${API_BASE}${path}`;
}

function readCookie(name) {
  if (typeof document === 'undefined') return '';
  const match = document.cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : '';
}

async function ensureCsrfToken() {
  let csrf = readCookie('nz_csrf_token');
  if (csrf) return csrf;
  try {
    const res = await fetch(getApiUrl('/api/csrf-token'), { credentials: 'include' });
    const data = await res.json();
    csrf = data?.csrfToken || readCookie('nz_csrf_token') || '';
  } catch {
    csrf = '';
  }
  return csrf;
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, token, isFormData = false } = options;
  const headers = {};
  const upperMethod = method.toUpperCase();

  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(upperMethod)) {
    const csrf = await ensureCsrfToken();
    if (csrf) {
      headers['X-CSRF-Token'] = csrf;
    }
  }

  // Public lead forms get a Turnstile token (no-op unless VITE_TURNSTILE_SITE_KEY is set).
  let payload = body;
  const isPublicSubmission =
    upperMethod === 'POST' &&
    !isFormData &&
    body &&
    /^\/api\/(enquiry|quote|sample-kit|plant-tour|custom-blend|resources\/request)$/.test(path);
  if (isPublicSubmission && turnstileEnabled) {
    payload = { ...body, turnstileToken: await getTurnstileToken() };
  }

  const res = await fetch(getApiUrl(path), {
    method: upperMethod,
    headers,
    credentials: 'include',
    body: payload ? (isFormData ? payload : JSON.stringify(payload)) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const message = typeof data === 'object' && data?.error ? data.error : 'Request failed';
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

// Legacy token storage cleanup: authentication relies strictly on HttpOnly cookies
export function clearLegacyStoredTokens() {
  try {
    localStorage.removeItem('nz_admin_jwt_token');
    localStorage.removeItem('nz_buyer_jwt_token');
  } catch {
    // ignore storage access issues
  }
}
