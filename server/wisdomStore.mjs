// Where the Wisdom Teachers live once they leave the code.
//
// Postgres when DATABASE_URL is set; otherwise (local dev, CI, or a database
// that will not answer at startup) the read-only backup in
// seed/wisdom-teachers.json, so the page never goes blank. Each teacher is one
// row holding its card and its profile as JSONB, in the exact shape the
// frontend already renders.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { teacherSearchText, validateTeachers } from '../src/data/wisdomTeachers.js';
import { mergeProfile } from '../src/data/wisdomProfiles/index.js';

const defaultSeedPath = join(dirname(fileURLToPath(import.meta.url)), '..', 'seed', 'wisdom-teachers.json');

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS wisdom_teachers (
    id          TEXT PRIMARY KEY,
    sort_order  INTEGER NOT NULL,
    card        JSONB NOT NULL,
    profile     JSONB,
    published   BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS wisdom_meta (
    key        TEXT PRIMARY KEY,
    value      JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
`;

// How long a read is reused before asking the database again. Writes through
// this process clear it at once; the TTL only matters with several instances.
const CACHE_MS = 60_000;

const ID_PATTERN = /^[a-z0-9-]{1,64}$/;

export class WisdomStoreError extends Error {
  constructor(status, code, message, problems) {
    super(message);
    this.status = status;
    this.code = code;
    this.problems = problems;
  }
}

export function isTeacherIdShape(id) {
  return typeof id === 'string' && ID_PATTERN.test(id);
}

function readSeed(seedPath) {
  return JSON.parse(readFileSync(seedPath, 'utf8'));
}

/** Snapshot of everything, in the seed file's shape. */
function snapshotFromSeed(seed) {
  return {
    categories: seed.categories,
    categoryNotes: seed.categoryNotes,
    teachers: [...seed.teachers]
      .filter((t) => t.published !== false)
      .sort((a, b) => a.sortOrder - b.sortOrder),
  };
}

/**
 * @param {object} options
 * @param {string} [options.databaseUrl]  Postgres connection string.
 * @param {object} [options.pool]         A ready pg-compatible pool (tests).
 * @param {boolean} [options.required]    Throw instead of falling back to the seed.
 * @param {string} [options.seedPath]     Backup JSON to fall back to.
 */
export function createWisdomStore({ databaseUrl, pool: givenPool, required = false, seedPath = defaultSeedPath } = {}) {
  let pool = givenPool ?? (databaseUrl
    ? new pg.Pool({ connectionString: databaseUrl, connectionTimeoutMillis: 5000, query_timeout: 8000 })
    : null);
  let kind = pool ? 'postgres' : 'seed';
  let cached = null;
  let cachedAt = 0;

  const ready = (async () => {
    if (!pool) {
      if (required) throw new Error('DATABASE_URL is not set.');
      return;
    }
    try {
      await pool.query(SCHEMA);
    } catch (error) {
      if (required) throw error;
      console.error('Wisdom store: database unavailable, serving the seed backup read-only.', error.message);
      pool.end?.().catch(() => {});
      pool = null;
      kind = 'seed';
    }
  })();

  async function snapshot() {
    await ready;
    if (cached && Date.now() - cachedAt < CACHE_MS) return cached;

    if (!pool) {
      cached = snapshotFromSeed(readSeed(seedPath));
    } else {
      const [rows, meta] = await Promise.all([
        pool.query('SELECT id, sort_order, card, profile, published FROM wisdom_teachers ORDER BY sort_order, id'),
        pool.query('SELECT key, value FROM wisdom_meta'),
      ]);
      const metaByKey = Object.fromEntries(meta.rows.map((r) => [r.key, r.value]));
      cached = {
        categories: metaByKey.categories ?? [],
        categoryNotes: metaByKey.categoryNotes ?? {},
        allTeachers: rows.rows.map((r) => ({
          id: r.id, sortOrder: r.sort_order, card: r.card, profile: r.profile, published: r.published,
        })),
      };
      cached.teachers = cached.allTeachers.filter((t) => t.published);
    }
    cachedAt = Date.now();
    return cached;
  }

  function requireWritable() {
    if (!pool) {
      throw new WisdomStoreError(503, 'read_only', 'There is no database connected, so teachers cannot be changed.');
    }
  }

  function invalidate() {
    cached = null;
  }

  return {
    ready,
    get kind() { return kind; },

    /** Published cards (no profiles), in display order, plus the category metadata. */
    async listTeachers() {
      const snap = await snapshot();
      return {
        teachers: snap.teachers.map((t) => t.card),
        categories: snap.categories,
        categoryNotes: snap.categoryNotes,
      };
    },

    /** One published teacher's card and profile, or null. */
    async getTeacher(id) {
      const snap = await snapshot();
      const entry = snap.teachers.find((t) => t.id === id);
      return entry ? { card: entry.card, profile: entry.profile ?? null } : null;
    },

    /** id -> the lowercase text the page's full-profile search matches against. */
    async searchText() {
      const snap = await snapshot();
      return Object.fromEntries(snap.teachers.map((t) => [t.id, teacherSearchText(mergeProfile(t.card, t.profile))]));
    },

    /** Create or replace a teacher. Validated against the whole library first. */
    async upsertTeacher(id, { card, profile = null, sortOrder } = {}) {
      requireWritable();
      if (!isTeacherIdShape(id)) throw new WisdomStoreError(400, 'bad_id', 'Teacher ids are lowercase letters, digits and dashes.');
      if (!card || typeof card !== 'object' || Array.isArray(card)) {
        throw new WisdomStoreError(400, 'bad_body', 'Send { "card": {…}, "profile": {…} }.');
      }
      if (card.id !== id) throw new WisdomStoreError(400, 'id_mismatch', 'card.id must match the teacher id in the URL.');
      if (profile !== null && (typeof profile !== 'object' || Array.isArray(profile))) {
        throw new WisdomStoreError(400, 'bad_body', 'profile must be an object or null.');
      }

      const snap = await snapshot();
      const others = snap.teachers.filter((t) => t.id !== id);
      const merged = [...others.map((t) => mergeProfile(t.card, t.profile)), mergeProfile(card, profile)];
      const problems = validateTeachers(merged, snap.categories);
      if (problems.length) {
        throw new WisdomStoreError(422, 'invalid_teacher', 'The teacher did not pass validation.', problems);
      }

      const existing = snap.allTeachers.find((t) => t.id === id);
      const order = Number.isInteger(sortOrder)
        ? sortOrder
        : existing?.sortOrder ?? Math.max(-1, ...snap.allTeachers.map((t) => t.sortOrder)) + 1;

      await pool.query(
        `INSERT INTO wisdom_teachers (id, sort_order, card, profile, published, updated_at)
         VALUES ($1, $2, $3, $4, TRUE, now())
         ON CONFLICT (id) DO UPDATE
           SET sort_order = EXCLUDED.sort_order, card = EXCLUDED.card,
               profile = EXCLUDED.profile, published = TRUE, updated_at = now()`,
        [id, order, JSON.stringify(card), profile === null ? null : JSON.stringify(profile)],
      );
      invalidate();
      return { id, sortOrder: order, created: !existing };
    },

    /** Hide a teacher from the page. The row is kept so it can be restored. */
    async unpublishTeacher(id) {
      requireWritable();
      const result = await pool.query(
        'UPDATE wisdom_teachers SET published = FALSE, updated_at = now() WHERE id = $1 AND published',
        [id],
      );
      invalidate();
      return result.rowCount > 0;
    },

    /**
     * Load a seed file into the database (used by the seed script). Adds only
     * teachers the database does not have yet, so edits made through the API
     * survive a rerun. overwrite: true replaces every row with the seed's copy
     * and republishes hidden teachers.
     */
    async importSeed(seed, { overwrite = false } = {}) {
      requireWritable();
      const client = pool.connect ? await pool.connect() : pool;
      try {
        await client.query('BEGIN');
        for (const t of seed.teachers) {
          await client.query(
            `INSERT INTO wisdom_teachers (id, sort_order, card, profile, published, updated_at)
             VALUES ($1, $2, $3, $4, TRUE, now())
             ON CONFLICT (id) ${overwrite
               ? `DO UPDATE SET sort_order = EXCLUDED.sort_order, card = EXCLUDED.card,
                    profile = EXCLUDED.profile, published = TRUE, updated_at = now()`
               : 'DO NOTHING'}`,
            [t.id, t.sortOrder, JSON.stringify(t.card), t.profile ? JSON.stringify(t.profile) : null],
          );
        }
        for (const [key, value] of [['categories', seed.categories], ['categoryNotes', seed.categoryNotes]]) {
          await client.query(
            `INSERT INTO wisdom_meta (key, value, updated_at) VALUES ($1, $2, now())
             ON CONFLICT (key) ${overwrite ? 'DO UPDATE SET value = EXCLUDED.value, updated_at = now()' : 'DO NOTHING'}`,
            [key, JSON.stringify(value)],
          );
        }
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally {
        client.release?.();
      }
      invalidate();
    },

    async close() {
      await pool?.end?.();
    },
  };
}
