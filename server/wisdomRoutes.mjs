// /api/wisdom/* — the Wisdom Teachers, served from the wisdom store.
//
//   GET    /api/wisdom/teachers              published cards + categories
//   GET    /api/wisdom/teachers/:id          { card, profile }
//   GET    /api/wisdom/search-text           { id: lowercase text } for full search
//   PUT    /api/wisdom/teachers/:id          admin: create or replace
//   DELETE /api/wisdom/teachers/:id          admin: hide (the row is kept)
//
// Writes need `Authorization: Bearer <ADMIN_TOKEN>`. With ADMIN_TOKEN unset,
// every write is refused.

import { createHash, timingSafeEqual } from 'node:crypto';
import { WisdomStoreError, isTeacherIdShape } from './wisdomStore.mjs';

const MAX_BODY_BYTES = 1024 * 1024;
const TEACHER_PATH = /^\/api\/wisdom\/teachers\/([^/]+)$/;

function send(response, status, body, headers = {}) {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
    ...headers,
  });
  response.end(payload);
}

/** Public reads: short shared cache plus an ETag, so a repeat visit is a 304. */
function sendCached(request, response, body) {
  const payload = JSON.stringify(body);
  const etag = `"${createHash('sha1').update(payload).digest('base64url')}"`;
  const headers = { 'Cache-Control': 'public, max-age=300', ETag: etag };
  if (request.headers['if-none-match'] === etag) {
    response.writeHead(304, headers);
    response.end();
    return;
  }
  response.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    ...headers,
  });
  response.end(request.method === 'HEAD' ? undefined : payload);
}

function tokensEqual(a, b) {
  const left = createHash('sha256').update(a).digest();
  const right = createHash('sha256').update(b).digest();
  return timingSafeEqual(left, right);
}

function isAdmin(request, adminToken) {
  if (!adminToken) return false;
  const header = request.headers.authorization;
  if (typeof header !== 'string' || !/^Bearer /i.test(header)) return false;
  return tokensEqual(adminToken, header.slice(7).trim());
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new WisdomStoreError(413, 'too_large', 'The request body is over 1 MB.'));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || 'null'));
      } catch {
        reject(new WisdomStoreError(400, 'bad_json', 'The request body is not valid JSON.'));
      }
    });
    request.on('error', reject);
  });
}

async function route(request, response, url, { store, adminToken }) {
  const method = request.method;
  const isRead = method === 'GET' || method === 'HEAD';

  if (url.pathname === '/api/wisdom/teachers') {
    if (!isRead) return send(response, 405, { error: 'method_not_allowed' }, { Allow: 'GET, HEAD' });
    return sendCached(request, response, await store.listTeachers());
  }

  if (url.pathname === '/api/wisdom/search-text') {
    if (!isRead) return send(response, 405, { error: 'method_not_allowed' }, { Allow: 'GET, HEAD' });
    return sendCached(request, response, await store.searchText());
  }

  const match = TEACHER_PATH.exec(url.pathname);
  if (!match) return send(response, 404, { error: 'not_found', message: 'That API route does not exist.' });

  let id = null;
  try { id = decodeURIComponent(match[1]); } catch { /* malformed escape: not a teacher */ }
  if (!isTeacherIdShape(id)) return send(response, 404, { error: 'not_found', message: 'No teacher has that id.' });

  if (isRead) {
    const teacher = await store.getTeacher(id);
    if (!teacher) return send(response, 404, { error: 'not_found', message: 'No teacher has that id.' });
    return sendCached(request, response, teacher);
  }

  if (method !== 'PUT' && method !== 'DELETE') {
    return send(response, 405, { error: 'method_not_allowed' }, { Allow: 'GET, HEAD, PUT, DELETE' });
  }
  if (!isAdmin(request, adminToken)) {
    return send(response, 401, { error: 'unauthorized', message: 'Changing teachers needs the admin token.' });
  }

  if (method === 'DELETE') {
    const hidden = await store.unpublishTeacher(id);
    if (!hidden) return send(response, 404, { error: 'not_found', message: 'No published teacher has that id.' });
    return send(response, 200, { ok: true, id, published: false });
  }

  const body = await readJsonBody(request);
  const result = await store.upsertTeacher(id, body ?? {});
  return send(response, result.created ? 201 : 200, { ok: true, ...result });
}

/** Handles /api/wisdom/* and returns true; returns false for any other path. */
export function handleWisdomRequest(request, response, url, options) {
  if (url.pathname !== '/api/wisdom' && !url.pathname.startsWith('/api/wisdom/')) return false;

  route(request, response, url, options).catch((error) => {
    if (response.headersSent) {
      response.destroy();
      return;
    }
    if (error instanceof WisdomStoreError) {
      send(response, error.status, { error: error.code, message: error.message, problems: error.problems });
      return;
    }
    console.error('Wisdom API request failed:', error);
    send(response, 500, { error: 'server_error', message: 'Something went wrong.' });
  });
  return true;
}
