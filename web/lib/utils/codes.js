import crypto from 'crypto';

export function generateCode(prefix) {
  const num = crypto.randomInt(1000, 9999);
  return `${prefix}-${num}`;
}
