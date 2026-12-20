import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateCode, createWithUniqueCode } from '../lib/utils/codes.js';

test('generateCode produces a prefixed 6-digit code', () => {
  const code = generateCode('NZO');
  assert.match(code, /^NZO-\d{6}$/);
});

function fakeCollection(existingCodes = []) {
  const created = [];
  return {
    created,
    async findOne({ orderCode }) {
      return existingCodes.includes(orderCode) ? { orderCode } : null;
    },
    async create(payload) {
      created.push(payload);
      return payload;
    },
  };
}

test('createWithUniqueCode inserts with a fresh generated code', async () => {
  const collection = fakeCollection();
  const result = await createWithUniqueCode(collection, 'orderCode', 'NZO', (code) => ({ totalInr: 100 }));
  assert.match(result.orderCode, /^NZO-\d{6}$/);
  assert.equal(collection.created.length, 1);
});

test('createWithUniqueCode retries past a pre-existing collision instead of failing', async () => {
  let attempt = 0;
  const collection = {
    async findOne() {
      attempt += 1;
      // First lookup finds a collision, forcing a retry; the second finds none.
      return attempt === 1 ? { orderCode: 'TAKEN' } : null;
    },
    async create(payload) {
      return payload;
    },
  };
  const result = await createWithUniqueCode(collection, 'orderCode', 'NZO', () => ({}));
  assert.ok(result.orderCode);
  assert.equal(attempt, 2);
});

test('createWithUniqueCode retries on a DB duplicate-key error from a concurrent request', async () => {
  let createCalls = 0;
  const collection = {
    async findOne() {
      return null; // pre-check sees no collision (the race happens between check and write)
    },
    async create() {
      createCalls += 1;
      if (createCalls === 1) {
        const err = new Error('duplicate key');
        err.code = 11000;
        throw err;
      }
      return { ok: true };
    },
  };
  const result = await createWithUniqueCode(collection, 'orderCode', 'NZO', () => ({}));
  assert.deepEqual(result, { ok: true });
  assert.equal(createCalls, 2);
});

test('createWithUniqueCode gives up after exhausting its attempts', async () => {
  const collection = {
    async findOne() {
      return { taken: true };
    },
    async create() {
      throw new Error('should not be called');
    },
  };
  await assert.rejects(() => createWithUniqueCode(collection, 'orderCode', 'NZO', () => ({}), 3));
});
