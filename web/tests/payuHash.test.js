import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import { computePayuForwardHash, verifyPayuReverseHash } from '../lib/utils/payuHash.js';

const base = {
  key: 'testkey',
  txnid: 'NZO-100200',
  amount: '999.00',
  productinfo: 'NutraGen Agro Retail Order',
  firstname: 'Priya',
  email: 'buyer@example.com',
  salt: 'testsalt',
};

test('verifyPayuReverseHash accepts a correctly computed reverse hash', () => {
  const emptyUdfs = new Array(10).fill('');
  const hash = crypto
    .createHash('sha512')
    .update(
      [base.salt, 'success', ...emptyUdfs, base.email, base.firstname, base.productinfo, base.amount, base.txnid, base.key].join(
        '|'
      )
    )
    .digest('hex');
  const body = { status: 'success', email: base.email, firstname: base.firstname, productinfo: base.productinfo, amount: base.amount, txnid: base.txnid, hash };
  assert.equal(verifyPayuReverseHash(body, base.salt, base.key), true);
});

test('verifyPayuReverseHash rejects a forged payload with no matching hash', () => {
  const body = { status: 'success', email: base.email, firstname: base.firstname, productinfo: base.productinfo, amount: base.amount, txnid: base.txnid, hash: 'deadbeef' };
  assert.equal(verifyPayuReverseHash(body, base.salt, base.key), false);
});

test('verifyPayuReverseHash rejects a tampered amount even with an otherwise-valid-looking hash', () => {
  const emptyUdfs = new Array(10).fill('');
  const hash = crypto
    .createHash('sha512')
    .update(
      [base.salt, 'success', ...emptyUdfs, base.email, base.firstname, base.productinfo, base.amount, base.txnid, base.key].join(
        '|'
      )
    )
    .digest('hex');
  const tamperedBody = { status: 'success', email: base.email, firstname: base.firstname, productinfo: base.productinfo, amount: '1.00', txnid: base.txnid, hash };
  assert.equal(verifyPayuReverseHash(tamperedBody, base.salt, base.key), false);
});

test('computePayuForwardHash is deterministic for identical inputs', () => {
  const a = computePayuForwardHash(base);
  const b = computePayuForwardHash(base);
  assert.equal(a, b);
});
