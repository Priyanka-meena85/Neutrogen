import crypto from 'crypto';
import { env } from '../config/env.js';

export const RESOURCES = {
  catalogue: { label: 'Export product catalogue (PDF)', path: '/api/resources/catalogue.pdf' },
};

export function signResourceToken(resource) {
  const exp = Date.now() + 24 * 60 * 60 * 1000;
  const sig = crypto.createHmac('sha256', env.jwtSecret).update(`${resource}.${exp}`).digest('hex');
  return `${exp}.${sig}`;
}

export function verifyResourceToken(resource, token) {
  const [exp, sig] = String(token || '').split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = crypto.createHmac('sha256', env.jwtSecret).update(`${resource}.${exp}`).digest('hex');
  return sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}
