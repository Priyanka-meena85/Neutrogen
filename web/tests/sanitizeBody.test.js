import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripDangerousKeys } from '../lib/utils/sanitize.js';

test('stripDangerousKeys strips Mongo operator keys from a request body', () => {
  const clean = stripDangerousKeys({ email: 'buyer@example.com', $where: 'return true', filter: { $ne: null } });
  assert.deepEqual(clean, { email: 'buyer@example.com', filter: {} });
});

test('stripDangerousKeys strips prototype-pollution keys', () => {
  const clean = stripDangerousKeys(JSON.parse('{"name":"ok","__proto__":{"polluted":true},"constructor":{"x":1}}'));
  assert.deepEqual(clean, { name: 'ok' });
  assert.equal({}.polluted, undefined);
});

test('stripDangerousKeys recurses into nested objects and arrays', () => {
  const clean = stripDangerousKeys({ items: [{ qty: 1, $gt: 0 }], nested: { deep: { $or: [] } } });
  assert.deepEqual(clean, { items: [{ qty: 1 }], nested: { deep: {} } });
});

test('stripDangerousKeys leaves ordinary bodies untouched', () => {
  const body = { orderCode: 'NZO-123456', items: [{ productId: 'abc', qty: 2 }] };
  assert.deepEqual(stripDangerousKeys(body), body);
});

test('stripDangerousKeys passes through non-object values unchanged', () => {
  assert.equal(stripDangerousKeys(null), null);
  assert.equal(stripDangerousKeys('plain string'), 'plain string');
});
