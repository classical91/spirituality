// Data behind the Sacred Moral Atlas reference tables: Infernal Codex table
// rows, angelology source classification, the timeline table, and the prayer
// reference table.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { angels } from '../angels.js';
import {
  angelSourceProfile,
  CANON_STATUS,
  CANON_TRADITIONS,
  classifyText,
  INTERPRETIVE,
  summarizeStanding,
} from '../angelSources.js';
import { SOURCE_LAYERS, TIMELINE_TRACKS } from '../demonologyTaxonomy.js';
import { demonologyArticleIds } from '../demonologyIds.js';
import { DEMONOLOGY_TIMELINE, TIMELINE_PERIODS, timelinePeriod } from '../demonologyTimeline.js';
import { GOETIA_SPIRITS } from '../goetia.js';
import {
  codexEntries,
  CODEX_CATEGORIES,
  documentedSource,
  groupCodexEntries,
  inCodexCategory,
} from '../infernalCodex.js';
import { prayerThemesCategories, prayerTextByTitle } from '../prayerThemes.js';
import { searchEntries } from '../../lib/demonologySearch.js';
import { nextSort, sortRows } from '../../lib/moralAtlas.js';

const ARTICLE_IDS = new Set(demonologyArticleIds);
const byId = (list) => new Map(list.map((e) => [e.id, e]));

describe('infernal codex table', () => {
  const flat = (groups) => groups.flatMap((g) => g.entries);

  it('lists every entry exactly once with no filter', () => {
    const rows = flat(groupCodexEntries(codexEntries));
    assert.equal(rows.length, codexEntries.length);
    assert.equal(new Set(rows.map((e) => e.id)).size, codexEntries.length);
  });

  it('never repeats an entry under a category filter (alsoIn regression)', () => {
    // Asmodeus is a Seven Princes card that is also Goetia spirit 32; with the
    // Ars Goetia filter on it used to render twice, under both groups.
    for (const category of CODEX_CATEGORIES) {
      const visible = codexEntries.filter((e) => inCodexCategory(e, category));
      const groups = groupCodexEntries(visible, category);
      const ids = flat(groups).map((e) => e.id);
      assert.equal(new Set(ids).size, ids.length, `duplicate under ${category}`);
      assert.equal(ids.length, visible.length, `lost entries under ${category}`);
      assert.ok(groups.length <= 1);
    }
    const goetia = flat(groupCodexEntries(codexEntries.filter((e) => inCodexCategory(e, 'Ars Goetia')), 'Ars Goetia'));
    assert.ok(goetia.some((e) => e.id === 'asmodeus'));
  });

  it('keeps all 72 Goetic spirits in grimoire order under the Ars Goetia filter', () => {
    const goetia = flat(groupCodexEntries(codexEntries.filter((e) => inCodexCategory(e, 'Ars Goetia')), 'Ars Goetia'))
      .filter((e) => e.goetia);
    assert.deepEqual(goetia.map((e) => e.goetia.n), GOETIA_SPIRITS.map((s) => s.n));
  });

  it('documents a source only where the Codex has one', () => {
    for (const entry of codexEntries) {
      const source = documentedSource(entry);
      if (entry.goetia) {
        assert.match(source, new RegExp(`spirit ${entry.goetia.n} \\(Mathers & Crowley`));
      } else {
        assert.equal(source, '', `${entry.id} has an undocumented source`);
      }
    }
    const notInWeyer = GOETIA_SPIRITS.filter((s) => s.weyer === false).map((s) => s.id);
    assert.deepEqual(notInWeyer.sort(), ['andromalius', 'dantalion', 'seere', 'vassago']);
    for (const id of notInWeyer) {
      assert.match(documentedSource(codexEntries.find((e) => e.id === id)), /not in Weyer/);
    }
    assert.match(documentedSource(codexEntries.find((e) => e.id === 'baal')), /Weyer, "Pseudomonarchia/);
  });

  it('sorts by Goetia number with non-Goetic cards last in both directions', () => {
    const value = (e) => e.goetia?.n ?? null;
    const asc = sortRows(codexEntries, value, 'asc');
    const desc = sortRows(codexEntries, value, 'desc');
    assert.deepEqual(asc.slice(0, 3).map((e) => e.goetia.n), [1, 2, 3]);
    assert.deepEqual(desc.slice(0, 3).map((e) => e.goetia.n), [72, 71, 70]);
    assert.equal(asc[71].goetia.n, 72);
    assert.equal(asc[72].goetia, undefined);
    assert.equal(desc[72].goetia, undefined);
  });

  it('composes search and sorting, and resets to search rank', () => {
    const fields = ['name', 'aliases', 'title', 'explanation', 'tradition', 'tags'];
    const results = searchEntries(codexEntries, 'duke', fields);
    assert.ok(results.length > 5);
    const name = (e) => e.name;
    let sort = nextSort(null, 'name');
    const sorted = sortRows(results, name, sort.direction);
    assert.deepEqual(new Set(sorted), new Set(results), 'sorting must not add or drop rows');
    const names = sorted.map(name);
    assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base', numeric: true })));
    sort = nextSort(nextSort(sort, 'name'), 'name');
    assert.equal(sort, null, 'third click returns to the search ranking');
  });

  it('finds aliases and accented names in the table data', () => {
    const fields = ['name', 'aliases', 'title', 'explanation', 'tradition', 'tags'];
    assert.equal(searchEntries(codexEntries, 'Bael', fields)[0].id, 'baal');
    assert.equal(searchEntries(codexEntries, 'yokai', fields)[0].id, 'yokai');
    assert.equal(searchEntries(codexEntries, 'Yōkai', fields)[0].id, 'yokai');
    assert.equal(searchEntries(codexEntries, 'ifrit', fields)[0].name, 'ʿIfrīt');
    assert.equal(searchEntries(codexEntries, 'zzqx', fields).length, 0);
  });

  it('links each table row to a real Atlas article', () => {
    for (const entry of codexEntries) {
      if (entry.article) assert.ok(ARTICLE_IDS.has(entry.article), `${entry.id} → ${entry.article}`);
    }
  });
});

describe('angelology source classification', () => {
  const profiles = byId(angels.map((a) => ({ id: a.id, ...angelSourceProfile(a) })));

  it('classifies every cited text', () => {
    for (const angel of angels) {
      assert.deepEqual(profiles.get(angel.id).unclassified, [], `${angel.id} has unclassified sources`);
    }
  });

  it('has no orphaned verse fragments in place of a citation', () => {
    for (const angel of angels) {
      for (const text of angel.texts) {
        assert.doesNotMatch(text, /^[\d–:\s-]+$/, `${angel.id}: "${text}" has no book name`);
      }
    }
  });

  it('uses only SOURCE_LAYERS layers and known traditions and statuses', () => {
    for (const angel of angels) {
      const p = profiles.get(angel.id);
      for (const c of p.citations) {
        assert.ok(SOURCE_LAYERS[c.layer], `${angel.id}: ${c.text}`);
        for (const [tradition, status] of Object.entries(c.canon)) {
          assert.ok(CANON_TRADITIONS.includes(tradition), tradition);
          assert.ok(CANON_STATUS[status], status);
        }
      }
    }
  });

  it('never claims canonical standing from an unspecific citation', () => {
    for (const text of ['Hadith traditions', 'Kabbalistic literature', 'Avesta', 'Midrash', 'Sufi mystical literature']) {
      const c = classifyText(text);
      assert.ok(c, text);
      assert.equal(c.specific, false, text);
      assert.deepEqual(c.canon, {}, text);
    }
  });

  it('keeps canonical status tradition-specific', () => {
    const raphael = Object.fromEntries(profiles.get('raphael').standing.map((s) => [s.tradition, s.status]));
    assert.equal(raphael.Catholic, 'deuterocanon');
    assert.equal(raphael['Eastern Orthodox'], 'deuterocanon');
    assert.equal(raphael['Ethiopian Orthodox'], 'scripture');
    assert.equal(raphael.Protestant, 'apocrypha');
    assert.equal(raphael.Judaism, undefined, 'Tobit is not in the Hebrew Bible');

    const raguel = profiles.get('raguel').standing.map((s) => s.tradition);
    assert.deepEqual(raguel, ['Ethiopian Orthodox'], '1 Enoch is scripture only in the Ethiopian canon');

    assert.equal(summarizeStanding(profiles.get('michael')), 'Scripture: Judaism, Christianity, Islam');
    assert.equal(summarizeStanding(profiles.get('raziel')), 'No canonical text among the cited sources');
  });

  it('gives interpretive scripture citations no standing in any tradition', () => {
    const metatron = profiles.get('metatron');
    assert.deepEqual(metatron.interpretive, ['Genesis 5:24'], 'Genesis 5:24 names Enoch, not Metatron');
    assert.deepEqual(
      metatron.standing.map((s) => [s.tradition, s.status]),
      [['Judaism', 'tradition']],
      'only the Talmud, which names him, gives standing — and the Church never read Genesis 5:24 as Metatron'
    );
    assert.equal(profiles.get('azrael').standing.length, 0, 'the Quran names the Angel of Death, not Azrael');
    assert.match(summarizeStanding(profiles.get('azrael')), /^Scripture cited only by interpretation \(Quran 32:11/);
    const enochIslam = profiles.get('enoch-ascension').standing.find((s) => s.tradition === 'Islam');
    assert.equal(enochIslam, undefined, 'the Quran names Idris');
    // Gabriel is named in Quran 2:97, so 16:102 being interpretive does not
    // remove his standing.
    assert.equal(profiles.get('gabriel').standing.find((s) => s.tradition === 'Islam').status, 'scripture');
    for (const angel of angels) {
      for (const s of profiles.get(angel.id).standing) {
        for (const text of s.basis) {
          assert.ok(!INTERPRETIVE[angel.id]?.[text], `${angel.id}: standing rests on interpretive ${text}`);
        }
      }
    }
  });

  it('keeps every interpretive note attached to a citation that exists', () => {
    const angelById = byId(angels);
    for (const [id, notes] of Object.entries(INTERPRETIVE)) {
      assert.ok(angelById.has(id), id);
      for (const text of Object.keys(notes)) {
        assert.ok(angelById.get(id).texts.includes(text), `${id}: "${text}" is not cited`);
      }
    }
  });
});

describe('timeline table', () => {
  it('names a source and a valid source layer for every row', () => {
    for (const row of DEMONOLOGY_TIMELINE) {
      assert.ok(row.source && row.source.length > 5, row.text);
      assert.ok(SOURCE_LAYERS[row.layer], `${row.era}: ${row.layer}`);
      assert.ok(TIMELINE_TRACKS.includes(row.track));
    }
  });

  it('puts every row in exactly one period bucket', () => {
    for (const row of DEMONOLOGY_TIMELINE) {
      const matches = TIMELINE_PERIODS.filter((p) => row.start >= p.from && row.start <= p.to);
      assert.equal(matches.length, 1, row.era);
      assert.equal(timelinePeriod(row.start), matches[0].id);
    }
    assert.equal(timelinePeriod(-1200), 'before-1000-bce');
    assert.equal(timelinePeriod(1589), '1500-1799');
  });

  it('sorts chronologically by start year, not by the era label', () => {
    const asc = sortRows(DEMONOLOGY_TIMELINE, (t) => t.start, 'asc').map((t) => t.start);
    assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
    assert.equal(asc[0], -2000);
  });
});

describe('prayer reference table', () => {
  const themes = prayerThemesCategories.flatMap((c) => c.themes.map((t) => ({ ...t, category: c.label })));

  it('has prayers for every theme, and no prayer without a theme', () => {
    const titles = new Set(themes.map((t) => t.title));
    assert.equal(titles.size, themes.length, 'theme titles must be unique row keys');
    for (const t of themes) assert.ok(prayerTextByTitle[t.title]?.length >= 1, t.title);
    for (const title of Object.keys(prayerTextByTitle)) assert.ok(titles.has(title), title);
  });

  it('cites scripture only for the Beatitudes, the fruits and Philippians 4:7', () => {
    const cited = themes.filter((t) => t.scripture);
    for (const t of cited) {
      if (t.category === 'The Beatitudes') assert.match(t.scripture, /^Matthew 5:(3|4|5|6|7|8|9|10)$/);
      else if (t.category === 'Fruits of the Spirit') assert.equal(t.scripture, 'Galatians 5:22–23');
      else assert.deepEqual([t.title, t.scripture], ['Peace That Passes Understanding', 'Philippians 4:7']);
    }
    assert.equal(cited.filter((t) => t.category === 'The Beatitudes').length, 8);
    assert.equal(cited.filter((t) => t.category === 'Fruits of the Spirit').length, 9);
  });
});
