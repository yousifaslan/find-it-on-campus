// Integration tests: run the real Express app on a random port with an in-memory database.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

let server, base;
before(() => new Promise((resolve) => {
  const { app } = createApp({ dbPath: ':memory:', seedDemo: false });
  server = app.listen(0, () => { base = `http://localhost:${server.address().port}/api`; resolve(); });
}));
after(() => server.close());

async function call(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) });
  return { status: res.status, data: await res.json() };
}
const login = async (email) => (await call('/auth/login', { method: 'POST', body: { email, password: 'demo1234' } })).data.token;
const day = new Date().toISOString().slice(0, 10);

test('TC-11 login with wrong password is rejected', async () => {
  const r = await call('/auth/login', { method: 'POST', body: { email: 'ayse@campus.edu', password: 'wrong' } });
  assert.equal(r.status, 401);
});
test('TC-12 API requires login', async () => {
  assert.equal((await call('/items')).status, 401);
});
test('TC-13 registration requires KVKK consent', async () => {
  const r = await call('/auth/register', { method: 'POST', body: { name: 'Test', email: 't@campus.edu', password: 'password1' } });
  assert.equal(r.status, 400);
  const ok = await call('/auth/register', { method: 'POST', body: { name: 'Test', email: 't@campus.edu', password: 'password1', kvkkConsent: true } });
  assert.equal(ok.status, 201);
});
test('TC-14 invalid item report is rejected with validation errors', async () => {
  const token = await login('ayse@campus.edu');
  const r = await call('/items', { method: 'POST', token, body: { type: 'lost', title: 'x', category: 'Nope', location: 'Moon', description: 'short', event_date: 'bad' } });
  assert.equal(r.status, 400);
});
test('TC-15 students cannot open the Security Office endpoints', async () => {
  const token = await login('ayse@campus.edu');
  assert.equal((await call('/stats', { token })).status, 403);
  assert.equal((await call('/claims/1/decide', { method: 'POST', token, body: {} })).status, 403);
});

test('TC-16 full flow: report -> auto match -> claim -> decision table -> code handover', async () => {
  const ayse = await login('ayse@campus.edu');
  const security = await login('security@campus.edu');
  const admin = await login('admin@campus.edu');

  const found = (await call('/items', { method: 'POST', token: security, body: { type: 'found', title: 'Black wireless earbuds case', category: 'Electronics', description: 'Black charging case with earbuds, scratch on the lid.', color: 'Black', brand: 'Samsung', location: 'Library', event_date: day } })).data.item;
  const lostRes = (await call('/items', { method: 'POST', token: ayse, body: { type: 'lost', title: 'Black Samsung earbuds', category: 'Electronics', description: 'Black Samsung buds in case, scratch on lid.', color: 'Black', brand: 'Samsung', location: 'Library', event_date: day } })).data;
  assert.equal(lostRes.matchCount, 1);
  assert.equal(lostRes.item.status, 'MATCHED');

  // Hidden details for the public
  const pub = (await call(`/items/${found.id}`, { token: ayse })).data.item;
  assert.equal(pub.details_hidden, true);
  assert.equal(pub.brand, null);

  const notes = (await call('/notifications', { token: ayse })).data;
  assert.match(notes[0].message, /Possible match/);

  const claim = (await call('/claims', { method: 'POST', token: ayse, body: { foundItemId: found.id, lostItemId: lostRes.item.id, proofText: 'Samsung buds, black case with a scratch on the lid' } })).data;
  assert.equal(claim.status, 'pending');
  assert.equal((await call('/claims', { method: 'POST', token: ayse, body: { foundItemId: found.id, proofText: 'trying to claim twice here' } })).status, 409);

  // Staff on high-value item -> NEED_ADMIN, claim stays pending
  const d1 = (await call(`/claims/${claim.id}/decide`, { method: 'POST', token: security, body: { idChecked: true, proofMatches: true } })).data;
  assert.equal(d1.decision.action, 'NEED_ADMIN');
  assert.equal(d1.claim.status, 'pending');

  // Admin approves -> handover code
  const d2 = (await call(`/claims/${claim.id}/decide`, { method: 'POST', token: admin, body: { idChecked: true, proofMatches: true } })).data;
  assert.equal(d2.decision.action, 'APPROVE');
  assert.equal(d2.claim.handover_code, null); // staff never receive the code
  const code = (await call('/claims', { token: ayse })).data.find((c) => c.id === claim.id).handover_code;
  assert.match(code, /^\d{6}$/);

  assert.equal((await call(`/claims/${claim.id}/handover`, { method: 'POST', token: security, body: { code: code === '000000' ? '111111' : '000000' } })).status, 400);
  const done = await call(`/claims/${claim.id}/handover`, { method: 'POST', token: security, body: { code } });
  assert.equal(done.data.status, 'returned');
  assert.equal((await call(`/items/${found.id}`, { token: security })).data.item.status, 'RETURNED');
  assert.equal((await call(`/items/${lostRes.item.id}`, { token: ayse })).data.item.status, 'RETURNED');
});

test('TC-17 rejected claim puts item back so others can claim', async () => {
  const mehmet = await login('mehmet@campus.edu');
  const security = await login('security@campus.edu');
  const found = (await call('/items', { method: 'POST', token: security, body: { type: 'found', title: 'Blue water bottle', category: 'Water Bottle', description: 'Metal bottle with sticker.', location: 'Gym', event_date: day } })).data.item;
  const claim = (await call('/claims', { method: 'POST', token: mehmet, body: { foundItemId: found.id, proofText: 'It is a red plastic bottle' } })).data;
  const d = (await call(`/claims/${claim.id}/decide`, { method: 'POST', token: security, body: { idChecked: true, proofMatches: false } })).data;
  assert.equal(d.decision.action, 'REJECT');
  assert.equal((await call(`/items/${found.id}`, { token: security })).data.item.status, 'OPEN');
});
