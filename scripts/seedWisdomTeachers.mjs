// Copies the Wisdom Teachers out of the code and into the cloud.
//
//   npm run seed:wisdom                          writes seed/wisdom-teachers.json only
//   npm run seed:wisdom -- --db                  also adds any teacher DATABASE_URL lacks
//   npm run seed:wisdom -- --db --overwrite      replaces every database row with the code's copy
//
// The JSON file is the backup, the test fixture, and what the server falls back
// to when there is no database. Without --overwrite, a rerun never touches a
// teacher already in the database, so edits made through the API are kept.

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { teachers, categories, categoryNotes, validateTeachers } from '../src/data/wisdomTeachers.js';
import { loadProfile, mergeProfile } from '../src/data/wisdomProfiles/index.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const seedPath = join(root, 'seed', 'wisdom-teachers.json');

const entries = await Promise.all(teachers.map(async (card, index) => ({
  id: card.id,
  sortOrder: index,
  card,
  profile: await loadProfile(card.id),
})));

const problems = validateTeachers(entries.map((e) => mergeProfile(e.card, e.profile)));
if (problems.length) {
  console.error(`Refusing to seed: ${problems.length} data problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}

const seed = { version: 1, categories, categoryNotes, teachers: entries };
await mkdir(dirname(seedPath), { recursive: true });
await writeFile(seedPath, `${JSON.stringify(seed, null, 2)}\n`);
console.log(`Wrote ${entries.length} teachers to seed/wisdom-teachers.json`);

if (process.argv.includes('--db')) {
  const { createWisdomStore } = await import('../server/wisdomStore.mjs');
  const store = createWisdomStore({ databaseUrl: process.env.DATABASE_URL, required: true });
  await store.ready;
  await store.importSeed(seed, { overwrite: process.argv.includes('--overwrite') });
  const { teachers: stored } = await store.listTeachers();
  console.log(`Database now holds ${stored.length} published teachers.`);
  await store.close();
}
