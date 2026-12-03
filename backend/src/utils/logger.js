import { env } from '../config/env.js';

const SENSITIVE_KEY_RE = /(password|token|secret|authorization|cookie|hash|apiKey|stripe)/i;

export function redactForLog(value) {
  if (typeof value === 'string') {
    return value
      .replace(/(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi, '$1[REDACTED]')
      .replace(/(sk_(live|test)_[A-Za-z0-9]+)/gi, '[REDACTED_KEY]');
  }
  if (Array.isArray(value)) {
    return value.map(redactForLog);
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = SENSITIVE_KEY_RE.test(k) ? '[REDACTED]' : redactForLog(v);
    }
    return out;
  }
  return value;
}

export function logServerError(context, err) {
  const safeMsg = redactForLog(err?.message || 'Unexpected error');
  if (env.isProd) {
    // Production: log structured code/message only — never dump stack traces, headers, or credentials
    console.error(`[${context}] ${safeMsg}`);
  } else {
    console.error(`[${context}]`, safeMsg);
  }
}

export function logInfo(context, message) {
  console.log(`[${context}] ${redactForLog(message)}`);
}
