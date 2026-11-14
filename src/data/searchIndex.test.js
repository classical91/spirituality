import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { hinduChakras } from './hinduChakras.js';
import { searchIndex, searchSections } from './searchIndex.js';
import { searchPortals } from './portals.js';
import { demons } from './demonology.js';

describe('search index deep links', () => {
  it('links each chakra result to a chakra the visualizer knows', () => {
    // The visualizer falls back to the Heart chakra for an id it does not
    // know, so a mistyped section opens the wrong chakra instead of failing.
    const ids = new Set(hinduChakras.map((chakra) => chakra.id));
    searchIndex
      .filter((entry) => entry.portalId === 'chakra' && entry.section)
      .forEach((entry) => assert.ok(ids.has(entry.section), `${entry.id} links to unknown chakra "${entry.section}"`));
  });
});

describe('global search normalization', () => {
  // A small fixture keeps the ranking assertions independent of how the real
  // index grows; the real index is checked separately below.
  const fixture = [
    { id: 'tag-only', title: 'Grimoire Spirits', summary: 'Spirits of the Ars Goetia.', tags: ['ronové', 'goetia'] },
    { id: 'summary-only', title: 'Marquises of Hell', summary: 'Ronové teaches rhetoric, says the grimoire.', tags: ['marquis'] },
    { id: 'title', title: 'Ronové', summary: 'A marquis and earl of the Goetia.', tags: ['goetia'] },
    { id: 'unrelated', title: 'Heart Chakra', summary: 'Love and grief.', tags: ['love'] },
  ];
  const ids = (query, options) => searchSections(query, options).map((entry) => entry.id);

  it('finds the same rows for accented and unaccented spellings', () => {
    [
      ['Māra', 'Mara', 'dm-mara'],
      ['Yōkai', 'Yokai', 'dm-yokai'],
      ['Shayṭān', 'Shaytan', 'dm-iblis'],
      ['Rākṣasa', 'Rakshasa', 'dm-rakshasas'],
    ].forEach(([accented, plain, id]) => {
      assert.ok(ids(accented).includes(id), `"${accented}" should find ${id}`);
      assert.ok(ids(plain).includes(id), `"${plain}" should find ${id}`);
    });
    assert.deepEqual(ids('Māra'), ids('mara'));
    assert.deepEqual(ids('Yōkai'), ids('YOKAI'));
    assert.deepEqual(ids('Shayṭān'), ids('shaytan'));
    assert.deepEqual(ids('Ronové', { index: fixture }), ids('Ronove', { index: fixture }));
  });

  it('folds the indexed text as well as the query', () => {
    // The fixture spells the name with an accent; a plain query must find it.
    assert.deepEqual(ids('ronove', { index: fixture }), ['title', 'tag-only', 'summary-only']);
  });

  it('ranks title hits above tag hits above summary hits', () => {
    assert.deepEqual(ids('Ronové', { index: fixture }), ['title', 'tag-only', 'summary-only']);
  });

  it('keeps ordinary and multiword queries working', () => {
    assert.equal(ids('resentment')[0], 'ia-emotion-resentment');
    assert.equal(ids('Attachment')[0], ids('attachment')[0]);
    assert.ok(ids('shadow work').length > 0);
    assert.ok(ids('self-trust').includes('psy-self-trust'));
    // Hyphens and spaces fold together, so either spelling finds the row.
    assert.ok(ids('self trust').includes('psy-self-trust'));
  });

  it('returns nothing for empty or unrelated queries and honours the limit', () => {
    assert.deepEqual(ids(''), []);
    assert.deepEqual(ids('   '), []);
    assert.deepEqual(ids('zzqxjv'), []);
    assert.deepEqual(ids('ronove', { index: fixture }).includes('unrelated'), false);
    assert.equal(ids('love', { limit: 3 }).length, 3);
    assert.ok(ids('love').length <= 12);
  });

  it('never returns the same row twice', () => {
    ['love', 'mara', 'Māra', 'japan', 'demon', 'shadow'].forEach((query) => {
      const found = ids(query, { limit: 100 });
      assert.equal(new Set(found).size, found.length, `duplicate results for "${query}"`);
    });
    const indexIds = searchIndex.map((entry) => entry.id);
    assert.equal(new Set(indexIds).size, indexIds.length, 'duplicate ids in the search index');
  });

  it('finds every Demonology row by its Atlas article name', () => {
    // A row exists for most articles; its article name (often accented, e.g.
    // "Rākṣasas") must find it, so the row needs that spelling in its text.
    const byId = Object.fromEntries(demons.map((article) => [article.id, article]));
    const rows = searchIndex.filter((entry) => entry.portalId === 'biblical' && byId[entry.section]);
    assert.ok(rows.length > 0);
    rows.forEach((row) => {
      const { name } = byId[row.section];
      // "Abaddon (Apollyon)" is two names, as in the Atlas's own search.
      const parts = name.match(/^(.*?)\s*\((.*)\)$/)?.slice(1) ?? [name];
      parts.forEach((part) => {
        assert.ok(ids(part, { limit: 50 }).includes(row.id), `"${part}" does not find ${row.id}`);
      });
    });
  });
});

describe('portal card search normalization', () => {
  it('matches portal cards regardless of case and accents', () => {
    const titles = (query) => searchPortals(query).map((p) => p.id);
    assert.deepEqual(titles('Démonology'), titles('demonology'));
    assert.ok(titles('demonology').length > 0);
    assert.deepEqual(titles('ATTACHMENT'), titles('attachment'));
    assert.equal(searchPortals('').length, searchPortals('   ').length);
    assert.deepEqual(titles('zzqxjv'), []);
  });
});
