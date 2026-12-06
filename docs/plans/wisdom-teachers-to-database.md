# Plan: Move the Wisdom Teachers out of the code and into a cloud database

**Repo:** `classical91/spirituality` · **Live page:** `/wisdom/teachers` · **Host:** Railway

## Status

- **Done (PR #231):** Steps 1–3 and the backend half of Step 5: the database
  store (`server/wisdomStore.mjs`), the copy script
  (`scripts/seedWisdomTeachers.mjs`, `seed/wisdom-teachers.json`), the API
  (`server/wisdomRoutes.mjs`, wired into `server.mjs`) and its tests
  (`server/wisdom.test.mjs`). Admin auth is a bearer `ADMIN_TOKEN` only, with no
  cookie session yet. Deviation from the plan below: rerunning the seed with
  `--db` only adds missing teachers and never overwrites edits; `--overwrite`
  replaces everything.
- **Still to do:** Step 0 (check the live deploy), the Railway setup (add
  Postgres, set `DATABASE_URL` and `ADMIN_TOKEN`, run the seed), and Step 4,
  switching the page to the API and deleting the hard-coded data.

## Goal

Today all 53 Wisdom Teacher cards are hard-coded in the frontend bundle. Adding or
editing a teacher (for example Viktor Frankl) means a code change and a redeploy.
Move the teacher data into a Postgres database on Railway, serve it through the
existing Node server, and have the page load it from there. After this, teachers
are edited as data, not code.

## What exists today (read these first)

| File | What it holds |
|---|---|
| `src/data/wisdomTeachers.js` | The 53 teacher **cards** (`teachers` array: `id, name, era, tradition, category, lineage, color, essence, core, keyIdeas, practice, bestFor, misunderstanding, complements, relatedTeachers, trap, prompt, books, note?`), plus `categoryNotes`, `categories`, and helpers: `lineages`, `teacherById`, `getTeacher`, `isTeacherId`, `teachersInCategory`, `relatedTeachersOf`, `readingListOf`, `randomTeacher`, `teacherSearchText`, `teacherMatches`, `validateTeachers`. |
| `src/data/wisdomProfiles/<id>.js` (53 files) + `index.js` | The long-form **profile** for each teacher (`overview, context, teachings, distinctions, practiceSteps, cautions, reading, reflectionQuestions, relatedNotes, …`), lazy-loaded per teacher. `index.js` exports `profileIds, hasProfile, cachedProfile, loadProfile, loadAllProfiles, mergeProfile`. About 760 kB in total. |
| `src/data/searchIndex.js` | Site-wide search entries; 31 of them are `portalId: 'wisdomteachers'` rows (one per teacher, but not all 53 are there). |
| `src/WisdomAtlas.jsx` | The page. Imports the card data and helpers synchronously, and profiles through `loadProfile`. |
| `src/data/__tests__/wisdomTeachers.test.js` | Tests for cards, profile modules and search. |
| `server.mjs` | Plain `node:http` server (no Express). Has `/api/daily`, `/api/affirmations`, `/api/cosmic`, `/api/transits`, then serves `dist/`. **No database today.** |

Reference implementation for Postgres on Railway: the sibling repo
`classical91/flashcards` `server.mjs` already uses `pg` with `DATABASE_URL`,
`CREATE TABLE IF NOT EXISTS` at startup, a startup timeout, an
`ALLOW_MEMORY_STORAGE` fallback, and an admin session for writes. Copy its
patterns rather than inventing new ones.

## Step 0: Check the deploy before you change anything

The user reports that Viktor Frankl's card is missing on
`https://spirituality-lite.up.railway.app/wisdom/teachers`, but he is in
`main` (`src/data/wisdomTeachers.js`, id `frankl`, card 27 of 53). Check which
branch or commit the `spirituality-lite` Railway service deploys, and confirm the
"Teachers" count on the live page reads 53. Note the finding in the PR. Do not
start the migration on top of a stale deploy.

## Step 1: Database

1. In Railway, add a Postgres service to the spirituality project and expose
   `DATABASE_URL` to the web service. (The user does this in the dashboard;
   document it in the README.)
2. `npm install pg`.
3. Add `server/db.mjs` that creates the pool from `DATABASE_URL` (SSL as in the
   flashcards repo) and runs this schema at startup:

```sql
CREATE TABLE IF NOT EXISTS wisdom_teachers (
  id          TEXT PRIMARY KEY,            -- 'neville', 'frankl', …
  sort_order  INTEGER NOT NULL,            -- keeps today's display order
  card        JSONB  NOT NULL,             -- the card object, exactly as today
  profile     JSONB,                       -- the long-form profile, or NULL
  published   BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS wisdom_meta (
  key        TEXT PRIMARY KEY,             -- 'categories', 'categoryNotes'
  value      JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

Store each card and profile as JSONB, so the shape stays the same and the frontend
helpers keep working unchanged.

## Step 2: Seed script (one-time migration)

Add `scripts/seedWisdomTeachers.mjs`:

- Import `teachers`, `categories`, `categoryNotes` from the current
  `src/data/wisdomTeachers.js` and every profile with `loadProfile(id)`.
- Run `validateTeachers()` first and abort on any error.
- Upsert each teacher (`INSERT … ON CONFLICT (id) DO UPDATE`) with
  `sort_order` = its index in the array. Upsert `categories` and
  `categoryNotes` into `wisdom_meta`.
- Write `seed/wisdom-teachers.json` (all cards, profiles and meta) as a
  backup and as the fixture for tests and local dev.
- Be idempotent: running it twice changes nothing.
- Add `"seed:wisdom": "node scripts/seedWisdomTeachers.mjs"` to `package.json`.

Run it against Railway once (`railway run npm run seed:wisdom`), then check that
`SELECT count(*) FROM wisdom_teachers` returns 53 and that `frankl` is present.

## Step 3: API in `server.mjs`

Add these routes before the `/api/` 404 catch-all, following the existing
`sendJson` style:

| Method and path | Returns |
|---|---|
| `GET /api/wisdom/teachers` | `{ teachers: [card…], categories, categoryNotes }`, published only, ordered by `sort_order`. Cards only, no profiles (keeps the list small, as today). `Cache-Control: public, max-age=300` and an `ETag` built from max(`updated_at`). |
| `GET /api/wisdom/teachers/:id` | `{ card, profile }`, or 404. |
| `GET /api/wisdom/search-text` | `{ id: flattenedText }` for every teacher, used by the page's "search the full profiles" mode. |
| `PUT /api/wisdom/teachers/:id` | Admin only. Validates the body with the same rules as `validateTeachers` (move those rules to a shared `src/data/wisdomSchema.js` that both server and client import), then upserts. |
| `DELETE /api/wisdom/teachers/:id` | Admin only. Sets `published = false` rather than deleting the row. |

Admin auth: reuse the flashcards repo's admin session pattern (an `ADMIN_PASSWORD`
env var and an HttpOnly cookie on `Path=/api/admin`). Never accept writes without it.

Fallback: if `DATABASE_URL` is unset (local dev) or the database is down, serve
`seed/wisdom-teachers.json` and log a warning, so the page never goes blank.

## Step 4: Frontend

1. Replace `src/data/wisdomTeachers.js` with a thin module:
   - Keep the pure helpers (`teacherSearchText`, `teacherMatches`,
     `relatedTeachersOf`, `readingListOf`, `randomTeacher`, …). Change them to
     take the teacher list as an argument instead of reading a module-level
     constant.
   - Remove the hard-coded `teachers` array, `categories` and `categoryNotes`.
2. Add `src/hooks/useWisdomTeachers.js`: fetches `/api/wisdom/teachers` once,
   caches the result in memory and in `sessionStorage`, and returns
   `{ teachers, categories, categoryNotes, teacherById, status }`.
3. Replace `src/data/wisdomProfiles/index.js` loaders with
   `fetch('/api/wisdom/teachers/:id')`. Keep the same exported function names
   and the same in-memory cache, so `WisdomAtlas.jsx` barely changes.
   `loadAllProfiles` becomes one call to `/api/wisdom/search-text`.
4. `WisdomAtlas.jsx`: use the hook, and show a loading skeleton for the grid
   while `status === 'loading'` and a retry message on error. The "Teachers"
   stat must come from the fetched list (it will then show the real count).
5. `src/data/searchIndex.js`: delete the 31 hard-coded `wis-*` rows. Build the
   wisdom search entries from the fetched teachers (all of them, which also fixes
   the missing 22).
6. Delete the 53 `src/data/wisdomProfiles/<id>.js` files once the API serves the
   profiles.

## Step 5: Tests

- Move `src/data/__tests__/wisdomTeachers.test.js` to run against
  `seed/wisdom-teachers.json`: 53 teachers, unique ids, every
  `relatedTeachers` id exists, every card has a profile, `frankl` is present.
- Add server tests (`node --test`) for each route, using the JSON fallback
  (no database needed in CI): list, single teacher, 404, admin write rejected
  without a session, write accepted with a session.
- `npm run lint`, `npm test` and `npm run build` must pass.

## Step 6: Roll out

1. PR 1: database, seed script, API (frontend still uses the hard-coded data).
   Deploy, run the seed, check the API with curl.
2. PR 2: switch the frontend to the API, delete the hard-coded data and
   profile files.
3. After deploy: the live `/wisdom/teachers` page shows 53 teachers including
   Frankl, the network tab shows `/api/wisdom/teachers`, and editing a card via
   `PUT` changes the page without a redeploy.

## Out of scope (later)

- An admin UI for editing teachers (the `PUT` route is enough for now).
- Concept glossaries per teacher and the "close to Neville / synonym" mapping.
  Plan the schema so a later `wisdom_concepts` table can reference
  `wisdom_teachers.id`.
- Moving other hard-coded atlases (emotions, demonology, …). Use the same pattern
  once this one works.

## Definition of done

- No teacher content left in `src/` (only helpers, schema and the hook).
- `seed/wisdom-teachers.json` is the backup and test fixture; the database is
  the source of truth.
- The live page shows all 53 teachers from the database, Frankl included.
- Lint, tests and build are green.
