import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { teachers, categories, validateTeachers } from '../src/data/wisdomTeachers.js';
import { loadProfile, mergeProfile } from '../src/data/wisdomProfiles/index.js';
import { createWisdomStore } from './wisdomStore.mjs';
import { handleWisdomRequest } from './wisdomRoutes.mjs';

const seedPath = join(dirname(fileURLToPath(import.meta.url)), '..', 'seed', 'wisdom-teachers.json');
const seed = JSON.parse(readFileSync(seedPath, 'utf8'));
const ADMIN = 'test-admin-token';

/** Serve the wisdom routes alone on a random port. */
async function startApi(store) {
  const server = createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    if (!handleWisdomRequest(request, response, url, { store, adminToken: ADMIN })) {
      response.writeHead(418);
      response.end();
    }
  });
  await new Promise((resolve) => server.listen(0, resolve));
  const base = `http://localhost:${server.address().port}`;
  return { base, close: () => new Promise((resolve) => server.close(resolve)) };
}

const auth = { Authorization: `Bearer ${ADMIN}` };

describe('the wisdom seed backup', () => {
  it('holds all 53 teachers, each with a profile, Frankl included', () => {
    assert.equal(seed.teachers.length, 53);
    assert.ok(seed.teachers.some((t) => t.id === 'frankl'));
    for (const t of seed.teachers) assert.ok(t.profile, `${t.id} has no profile`);
  });

  it('passes the same validation as the code', () => {
    const merged = seed.teachers.map((t) => mergeProfile(t.card, t.profile));
    assert.deepEqual(validateTeachers(merged, seed.categories), []);
  });

  it('matches the hard-coded teachers exactly (rerun `npm run seed:wisdom` if this fails)', async () => {
    assert.deepEqual(seed.categories, categories);
    assert.deepEqual(seed.teachers.map((t) => t.card), teachers);
    for (const t of seed.teachers) {
      assert.deepEqual(t.profile, await loadProfile(t.id), `${t.id} profile drifted`);
    }
  });
});

describe('the wisdom API without a database', () => {
  let api;
  before(async () => { api = await startApi(createWisdomStore({ seedPath })); });
  after(() => api.close());

  it('lists every published card in display order, without profiles', async () => {
    const res = await fetch(`${api.base}/api/wisdom/teachers`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.teachers.map((t) => t.id), teachers.map((t) => t.id));
    assert.equal(body.categories.length, categories.length);
    assert.equal(body.teachers[0].overview, undefined);
  });

  it('answers a repeat visit with 304 when nothing changed', async () => {
    const first = await fetch(`${api.base}/api/wisdom/teachers`);
    const etag = first.headers.get('etag');
    assert.ok(etag);
    const again = await fetch(`${api.base}/api/wisdom/teachers`, { headers: { 'If-None-Match': etag } });
    assert.equal(again.status, 304);
  });

  it('returns one teacher with their profile', async () => {
    const res = await fetch(`${api.base}/api/wisdom/teachers/frankl`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.card.name, 'Viktor Frankl');
    assert.ok(Array.isArray(body.profile.overview));
  });

  it('returns 404 for an unknown or malformed id', async () => {
    assert.equal((await fetch(`${api.base}/api/wisdom/teachers/nobody`)).status, 404);
    assert.equal((await fetch(`${api.base}/api/wisdom/teachers/..%2Fetc`)).status, 404);
  });

  it('serves the full-profile search text', async () => {
    const body = await (await fetch(`${api.base}/api/wisdom/search-text`)).json();
    assert.equal(Object.keys(body).length, 53);
    assert.ok(body.frankl.includes('logotherapy'));
  });

  it('refuses writes without the admin token', async () => {
    const res = await fetch(`${api.base}/api/wisdom/teachers/frankl`, { method: 'PUT', body: '{}' });
    assert.equal(res.status, 401);
    const wrong = await fetch(`${api.base}/api/wisdom/teachers/frankl`, {
      method: 'DELETE', headers: { Authorization: 'Bearer nope' },
    });
    assert.equal(wrong.status, 401);
  });

  it('says it is read-only when a write is authorised but there is no database', async () => {
    const res = await fetch(`${api.base}/api/wisdom/teachers/frankl`, {
      method: 'PUT', headers: auth, body: JSON.stringify(seed.teachers.find((t) => t.id === 'frankl')),
    });
    assert.equal(res.status, 503);
    assert.equal((await res.json()).error, 'read_only');
  });

  it('leaves other paths alone', async () => {
    assert.equal((await fetch(`${api.base}/api/daily`)).status, 418);
  });
});

// Needs a real, disposable Postgres: TEST_DATABASE_URL=postgres://… npm test.
// Every table it touches is dropped first, so never point it at production.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe('the wisdom API on Postgres', { skip: !testDatabaseUrl && 'TEST_DATABASE_URL is not set' }, () => {
  let api;
  let store;
  before(async () => {
    const admin = new pg.Pool({ connectionString: testDatabaseUrl });
    await admin.query('DROP TABLE IF EXISTS wisdom_teachers, wisdom_meta');
    await admin.end();
    store = createWisdomStore({ databaseUrl: testDatabaseUrl, required: true, seedPath });
    await store.ready;
    await store.importSeed(seed);
    api = await startApi(store);
  });
  after(async () => {
    await api.close();
    await store.close();
  });

  const frankl = () => structuredClone(seed.teachers.find((t) => t.id === 'frankl'));

  it('serves what was seeded', async () => {
    const body = await (await fetch(`${api.base}/api/wisdom/teachers`)).json();
    assert.equal(body.teachers.length, 53);
  });

  it('saves an edit and shows it at once', async () => {
    const entry = frankl();
    entry.card.essence = 'Edited through the API.';
    const res = await fetch(`${api.base}/api/wisdom/teachers/frankl`, {
      method: 'PUT', headers: auth, body: JSON.stringify(entry),
    });
    assert.equal(res.status, 200);
    const body = await (await fetch(`${api.base}/api/wisdom/teachers/frankl`)).json();
    assert.equal(body.card.essence, 'Edited through the API.');
  });

  it('keeps that edit when the seed is imported again', async () => {
    await store.importSeed(seed);
    const body = await store.getTeacher('frankl');
    assert.equal(body.card.essence, 'Edited through the API.');
  });

  it('rejects a teacher that fails validation, with the reasons', async () => {
    const res = await fetch(`${api.base}/api/wisdom/teachers/frankl`, {
      method: 'PUT', headers: auth, body: JSON.stringify({ card: { id: 'frankl', name: 'Half a card' } }),
    });
    assert.equal(res.status, 422);
    assert.ok((await res.json()).problems.length > 0);
  });

  it('rejects a body whose card id does not match the URL', async () => {
    const res = await fetch(`${api.base}/api/wisdom/teachers/someone-else`, {
      method: 'PUT', headers: auth, body: JSON.stringify(frankl()),
    });
    assert.equal(res.status, 400);
  });

  it('adds a new teacher at the end', async () => {
    const entry = frankl();
    entry.card = { ...entry.card, id: 'new-teacher', name: 'New Teacher', relatedTeachers: [] };
    entry.profile = { ...entry.profile, relatedNotes: {} };
    delete entry.sortOrder; // no position given, so it goes last
    const res = await fetch(`${api.base}/api/wisdom/teachers/new-teacher`, {
      method: 'PUT', headers: auth, body: JSON.stringify(entry),
    });
    assert.equal(res.status, 201);
    const body = await (await fetch(`${api.base}/api/wisdom/teachers`)).json();
    assert.equal(body.teachers.at(-1).id, 'new-teacher');
  });

  it('hides a teacher on DELETE and restores them on overwrite', async () => {
    const res = await fetch(`${api.base}/api/wisdom/teachers/frankl`, { method: 'DELETE', headers: auth });
    assert.equal(res.status, 200);
    assert.equal((await fetch(`${api.base}/api/wisdom/teachers/frankl`)).status, 404);
    await store.importSeed(seed, { overwrite: true });
    const body = await store.getTeacher('frankl');
    assert.equal(body.card.essence, seed.teachers.find((t) => t.id === 'frankl').card.essence);
  });
});
