import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createDb, notesRepository } from '../src/db.js';
import { createApp } from '../src/app.js';

let server;
let base;

before(async () => {
  const app = createApp({ repo: notesRepository(createDb(':memory:')) });
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}/api/notes`;
});

after(() => server.close());

const send = (method, url, body) =>
  fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

test('full CRUD lifecycle', async () => {
  // Create
  let res = await send('POST', base, { title: '  Groceries ', content: 'Milk, eggs' });
  assert.equal(res.status, 201);
  const created = await res.json();
  assert.equal(created.title, 'Groceries', 'title is trimmed');
  assert.ok(created.id && created.createdAt && created.updatedAt);

  // Read one
  res = await fetch(`${base}/${created.id}`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), created);

  // Read all
  res = await fetch(base);
  assert.equal((await res.json()).length, 1);

  // Update
  res = await send('PUT', `${base}/${created.id}`, { title: 'Groceries', content: 'Milk, eggs, bread' });
  assert.equal(res.status, 200);
  const updated = await res.json();
  assert.equal(updated.content, 'Milk, eggs, bread');
  assert.equal(updated.createdAt, created.createdAt);

  // Delete
  res = await send('DELETE', `${base}/${created.id}`);
  assert.equal(res.status, 204);
  res = await fetch(`${base}/${created.id}`);
  assert.equal(res.status, 404);
});

test('search matches title or content, and treats % literally', async () => {
  await send('POST', base, { title: 'Meeting', content: 'Discuss roadmap' });
  await send('POST', base, { title: 'Ideas', content: '100% better onboarding' });

  let res = await fetch(`${base}?search=roadmap`);
  assert.deepEqual((await res.json()).map((n) => n.title), ['Meeting']);

  res = await fetch(`${base}?search=${encodeURIComponent('%')}`);
  assert.deepEqual((await res.json()).map((n) => n.title), ['Ideas']);
});

test('validation errors return 400 with a message', async () => {
  for (const body of [{}, { title: '   ' }, { title: 'x'.repeat(121) }, { title: 'ok', content: 5 }]) {
    const res = await send('POST', base, body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.ok((await res.json()).error);
  }

  const res = await fetch(base, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{not json',
  });
  assert.equal(res.status, 400);
});

test('bad and missing ids', async () => {
  assert.equal((await fetch(`${base}/abc`)).status, 400);
  assert.equal((await fetch(`${base}/99999`)).status, 404);
  assert.equal((await send('PUT', `${base}/99999`, { title: 'x' })).status, 404);
  assert.equal((await send('DELETE', `${base}/99999`)).status, 404);
});
