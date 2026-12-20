import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isWeakAdminPassword } from '../lib/config/env.js';

test('isWeakAdminPassword rejects short passwords', () => {
  assert.equal(isWeakAdminPassword('Short1!'), true);
});

test('isWeakAdminPassword rejects brand-derived passwords regardless of punctuation/case', () => {
  assert.equal(isWeakAdminPassword('NutraGen@2026!!'), true);
  assert.equal(isWeakAdminPassword('neutragen-admin-pass'), true);
});

test('isWeakAdminPassword rejects known weak defaults', () => {
  assert.equal(isWeakAdminPassword('changeme!nutragen2026'), true);
});

test('isWeakAdminPassword accepts a strong, non-brand-derived password', () => {
  assert.equal(isWeakAdminPassword('Tr0ub4dor&3xplicit-Phrase'), false);
});
