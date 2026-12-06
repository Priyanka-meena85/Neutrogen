import './setup-env.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import { createApp } from '../src/app.js';
import { connectDatabase } from '../src/db/repository.js';
import { seedDatabase } from '../src/seed/seedData.js';
import { env } from '../src/config/env.js';

let server;
let baseUrl;

test.before(async () => {
  await connectDatabase();
  await seedDatabase();
  server = http.createServer(createApp());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

async function adminHeaders() {
  const login = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: env.adminEmail, password: env.adminPassword }),
  });
  const { token } = await login.json();
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

const json = (headers, body, method = 'POST') => ({ method, headers, body: JSON.stringify(body) });

test('CRM routes require an admin session', async () => {
  assert.equal((await fetch(`${baseUrl}/api/admin/crm/customers`)).status, 401);
  assert.equal((await fetch(`${baseUrl}/api/admin/crm/reports`)).status, 401);
});

test('Bulk product tools: export, import, duplicate and bulk price', async () => {
  const headers = await adminHeaders();
  const crm = `${baseUrl}/api/admin/crm`;

  const csv = await (await fetch(`${crm}/products/export.csv`, { headers })).text();
  assert.match(csv, /Okra Powder/);
  assert.ok(csv.replace(/^﻿/, '').startsWith('name,slug,category'));

  const imp = await (
    await fetch(
      `${crm}/products/import`,
      json(headers, {
        rows: [
          { name: 'Test Pumpkin Powder', category: 'Vegetables', form: 'Powder', pricePerKg: '450', shortDescription: 'Pumpkin powder for tests', image: '/images/products/okra-powder.svg', uses: 'Soups|Bakery' },
          { name: 'Okra Powder', slug: 'okra-powder', category: 'Vegetables', form: 'Powder', pricePerKg: '575', shortDescription: 'Fine okra powder rich in fibre', image: '/images/products/okra-powder.svg' },
          { name: 'Bad Row', category: 'Nonsense', form: 'Powder', pricePerKg: '100', shortDescription: 'x'.repeat(20), image: '/a.png' },
        ],
      })
    )
  ).json();
  assert.equal(imp.created, 1);
  assert.equal(imp.updated, 1);
  assert.equal(imp.rejected, 1);

  const list = async () => (await (await fetch(`${baseUrl}/api/products`)).json()).products;
  const pumpkin = (await list()).find((p) => p.slug === 'test-pumpkin-powder');
  assert.ok(pumpkin);

  const dup = await fetch(`${crm}/products/${pumpkin._id}/duplicate`, { method: 'POST', headers });
  assert.equal(dup.status, 201);
  const copy = (await dup.json()).product;
  assert.equal(copy.slug, 'test-pumpkin-powder-copy');
  assert.equal(copy.inStock, false);

  const tooBig = await fetch(`${crm}/products/bulk-price`, json(headers, { ids: [pumpkin._id], mode: 'percent', value: 500 }));
  assert.equal(tooBig.status, 400);
  const noTarget = await fetch(`${crm}/products/bulk-price`, json(headers, { mode: 'percent', value: 5 }));
  assert.equal(noTarget.status, 400);
  const bulk = await fetch(`${crm}/products/bulk-price`, json(headers, { ids: [pumpkin._id], mode: 'percent', value: 10 }));
  assert.equal((await bulk.json()).updated, 1);
  assert.equal((await list()).find((p) => p._id === pumpkin._id).pricePerKg, 495);

  for (const id of [pumpkin._id, copy._id]) {
    await fetch(`${baseUrl}/api/admin/products/${id}`, { method: 'DELETE', headers });
  }
});

test('Customer records, notes, tasks, tags and reports', async () => {
  const headers = await adminHeaders();
  const crm = `${baseUrl}/api/admin/crm`;
  const email = `crm-${crypto.randomBytes(3).toString('hex')}@example.com`;

  await fetch(`${baseUrl}/api/enquiry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Rita Buyer', companyName: 'Rita Foods', phone: '+49 123 4567', email, productInterest: 'Tomato Powder', quantity: '100 kg', message: 'hello there' }),
  });
  const customers = (await (await fetch(`${crm}/customers`, { headers })).json()).customers;
  assert.ok(customers.find((c) => c.email === email));

  const note = await fetch(`${crm}/items`, json(headers, { customerEmail: email, type: 'note', text: 'Wants samples first' }));
  assert.equal(note.status, 201);
  const task = (await (await fetch(`${crm}/items`, json(headers, { customerEmail: email, type: 'task', text: 'Send price list', dueAt: '2020-01-01' }))).json()).item;
  await fetch(`${crm}/items`, json(headers, { customerEmail: email, type: 'tag', text: 'Priority' }));
  const badType = await fetch(`${crm}/items`, json(headers, { customerEmail: email, type: 'bogus', text: 'x' }));
  assert.equal(badType.status, 400);

  const tasks = (await (await fetch(`${crm}/tasks`, { headers })).json()).tasks;
  assert.equal(tasks.find((t) => t._id === task._id).overdue, true);
  const detail = await (await fetch(`${crm}/customers/${encodeURIComponent(email)}`, { headers })).json();
  assert.equal(detail.customer.openTasks, 1);
  assert.deepEqual(detail.customer.tags, ['Priority']);
  assert.equal(detail.items.length, 3);

  const done = await fetch(`${crm}/items/${task._id}`, json(headers, { done: true }, 'PATCH'));
  assert.equal(done.status, 200);

  const report = await (await fetch(`${crm}/reports?days=30`, { headers })).json();
  assert.ok(report.totals.enquiries >= 1);
  assert.ok(report.leadsByProduct.find((p) => p.label === 'Tomato Powder'));
});

test('Buyer wishlist and two-way messaging', async () => {
  const headers = await adminHeaders();
  const crm = `${baseUrl}/api/admin/crm`;
  const email = `buyer-${crypto.randomBytes(3).toString('hex')}@importer.example`;

  const reg = await fetch(`${baseUrl}/api/buyer/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Rita Buyer', companyName: 'Rita Foods', email, phone: '+49 123 4567', country: 'Germany', password: 'BuyerStrongPass123' }),
  });
  assert.equal(reg.status, 201);
  const bh = { 'Content-Type': 'application/json', Authorization: `Bearer ${(await reg.json()).token}` };

  const wl = await (await fetch(`${baseUrl}/api/buyer/wishlist`, json(bh, { wishlist: ['tomato-powder', 'not-a-product'] }, 'PUT'))).json();
  assert.deepEqual(wl.wishlist, ['tomato-powder']);
  assert.deepEqual((await (await fetch(`${baseUrl}/api/buyer/wishlist`, { headers: bh })).json()).wishlist, ['tomato-powder']);

  const sent = await fetch(`${baseUrl}/api/buyer/messages`, json(bh, { text: '<b>Need</b> COA for tomato', reference: 'QT-NOTMINE' }));
  assert.equal(sent.status, 201);
  const msg = (await sent.json()).message;
  assert.equal(msg.reference, '');
  assert.equal(msg.text.includes('<b>'), false);
  assert.equal((await fetch(`${baseUrl}/api/buyer/messages`, json(bh, { text: '   ' }))).status, 400);

  const inbox = await (await fetch(`${crm}/messages`, { headers })).json();
  assert.equal(inbox.threads.find((t) => t.buyerEmail === email).unread, 1);
  const reply = await fetch(`${crm}/messages/${encodeURIComponent(email)}`, json(headers, { text: 'COA attached to your order.' }));
  assert.equal(reply.status, 201);

  assert.equal((await (await fetch(`${baseUrl}/api/buyer/messages/unread`, { headers: bh })).json()).unread, 1);
  const thread = await (await fetch(`${baseUrl}/api/buyer/messages`, { headers: bh })).json();
  assert.equal(thread.messages.length, 2);
  assert.equal((await (await fetch(`${baseUrl}/api/buyer/messages/unread`, { headers: bh })).json()).unread, 0);

  const noAccount = await fetch(`${crm}/messages/nobody@example.com`, json(headers, { text: 'hello' }));
  assert.equal(noAccount.status, 404);

  // A buyer can never read another buyer's thread: the buyer endpoint only returns their own email's messages
  const otherReg = await fetch(`${baseUrl}/api/buyer/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Other', companyName: 'Other Co', email: `other-${crypto.randomBytes(3).toString('hex')}@importer.example`, phone: '+1 415 555 0102', country: 'USA', password: 'OtherStrongPass123' }),
  });
  const oh = { Authorization: `Bearer ${(await otherReg.json()).token}` };
  assert.equal((await (await fetch(`${baseUrl}/api/buyer/messages`, { headers: oh })).json()).messages.length, 0);
});
