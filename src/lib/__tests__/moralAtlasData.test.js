// Filters, CSV export and the integrity of the Sacred Moral Atlas datasets
// and their source labels.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { applyFacetFilters, csvFileName, facetOptions, toCSV, virtueFamilies } from '../moralAtlas.js';
import {
  atlasAngels,
  atlasTimeline,
  commandments,
  demonClassification,
  demons,
  inferno,
  loveDeities,
  sins,
  soulSpiritBodyMap,
  virtues,
  wheelBodySymptoms,
  wheelConnectionMap,
  wheelSoulIssues,
} from '../../data/moralAtlas.js';
import { SOURCE_TYPE_IDS } from '../../data/moralAtlasSources.js';

describe('facet filters', () => {
  const rows = [
    { name: 'a', tags: ['x', 'y'] },
    { name: 'b', tags: ['y'] },
    { name: 'c', tags: [] },
  ];
  const facets = [{ key: 'tag', values: (r) => r.tags }];

  it('counts each value once per row, most common first', () => {
    assert.deepEqual(facetOptions(rows, (r) => r.tags), [
      { value: 'y', count: 2 },
      { value: 'x', count: 1 },
    ]);
  });

  it('keeps rows carrying the chosen value', () => {
    assert.deepEqual(applyFacetFilters(rows, facets, { tag: 'x' }).map((r) => r.name), ['a']);
  });

  it('ignores empty choices', () => {
    assert.equal(applyFacetFilters(rows, facets, { tag: undefined }), rows);
  });

  it('splits virtue families', () => {
    assert.deepEqual(virtueFamilies('Heavenly / cardinal virtue'), ['Heavenly', 'Cardinal']);
    assert.deepEqual(virtueFamilies('Theological virtue'), ['Theological']);
  });
});

describe('CSV export', () => {
  const columns = [
    { label: 'Name', value: (r) => r.name },
    { label: 'Tags', value: (r) => r.tags, csv: (r) => r.tags.map((t) => t.toUpperCase()) },
  ];

  it('quotes commas, quotes and newlines and joins lists', () => {
    const csv = toCSV(columns, [{ name: 'Lust, "Luxuria"', tags: ['a', 'b'] }, { name: 'Two\nlines', tags: [] }]);
    assert.equal(csv, 'Name,Tags\r\n"Lust, ""Luxuria""",A; B\r\n"Two\nlines",\r\n');
  });

  it('neutralizes cells a spreadsheet would run as a formula', () => {
    const one = [{ label: 'Cell', value: (r) => r }];
    const cell = (value) => toCSV(one, [value]).split('\r\n')[1];
    for (const evil of ['=1+1', '+1+1', '-1+1', '@SUM(A1)', '=HYPERLINK("http://x","y")', '＝1+1', '＋1', '－1', '＠x']) {
      const out = cell(evil);
      const unquoted = out.startsWith('"') ? out.slice(1, -1).replace(/""/g, '"') : out;
      assert.equal(unquoted, `'${evil}`, `not neutralized: ${evil} → ${out}`);
    }
    // A tab or leading spaces before the trigger don't hide it.
    assert.equal(cell('\t=1'), "'\t=1");
    assert.equal(cell('  =1'), "'  =1");
    assert.equal(cell(['=cmd', 'safe']), "'=cmd; safe");
  });

  it('leaves ordinary text, numbers and Unicode alone', () => {
    const one = [{ label: 'Cell', value: (r) => r }];
    const cell = (value) => toCSV(one, [value]).split('\r\n')[1];
    assert.equal(cell('Spirit 1 + 2'), 'Spirit 1 + 2');
    assert.equal(cell('e-mail'), 'e-mail');
    assert.equal(cell(-1200), '-1200');
    assert.equal(cell('Māra · Yōkai · ʿIfrīt'), 'Māra · Yōkai · ʿIfrīt');
  });

  it('makes a file name from a title', () => {
    assert.equal(csvFileName('Sacred Moral Atlas – Virtues'), 'sacred-moral-atlas-virtues.csv');
    assert.equal(csvFileName('Dante’s Inferno'), 'dante-s-inferno.csv');
  });
});

describe('source labels', () => {
  const labelled = { commandments, virtues, sins, inferno, demons, demonClassification, atlasAngels, atlasTimeline, loveDeities, wheelSoulIssues };

  for (const [name, list] of Object.entries(labelled)) {
    it(`labels every ${name} entry with known source types`, () => {
      for (const entry of list) {
        const id = entry.title ?? entry.name ?? entry.sin ?? entry.id;
        assert.ok(entry.sources?.length > 0, `${name}: ${id} has no source type`);
        for (const type of entry.sources) assert.ok(SOURCE_TYPE_IDS.includes(type), `${name}: ${id} has unknown type ${type}`);
      }
    });
  }

  it('gives every angel a canonical status and basis', () => {
    for (const angel of atlasAngels) {
      assert.ok(angel.status, `${angel.id} has no status`);
      assert.ok(angel.basis, `${angel.id} has no basis`);
    }
  });
});

describe('timeline', () => {
  const tabIds = ['commandments', 'virtues', 'sins', 'inferno', 'demons', 'angels', 'infernal-codex', 'wheel'];

  it('is in date order', () => {
    const years = atlasTimeline.map((row) => row.year);
    assert.deepEqual(years, [...years].sort((a, b) => a - b));
  });

  it('links every row to a real section', () => {
    for (const row of atlasTimeline) assert.ok(tabIds.includes(row.section), `${row.id} links to ${row.section}`);
  });

  it('has unique ids', () => {
    assert.equal(new Set(atlasTimeline.map((r) => r.id)).size, atlasTimeline.length);
  });
});

describe('soul–spirit–body map', () => {
  it('pairs each soul issue with its connection row', () => {
    assert.equal(wheelSoulIssues.length, wheelConnectionMap.length);
    wheelConnectionMap.forEach((connection, i) => {
      // "Guilt (Real & Imaginary)" ↔ "Guilt"; "Worry, Doubts & Fears" ↔ "Worry, Doubts, and Fears".
      assert.equal(connection.soul.split(/[ ,(]/)[0], wheelSoulIssues[i].title.split(/[ ,(]/)[0]);
    });
  });

  it('links body symptoms only to soul issues that exist', () => {
    const titles = new Set(wheelSoulIssues.map((issue) => issue.title));
    for (const symptom of wheelBodySymptoms) {
      for (const issue of symptom.soulIssues) assert.ok(titles.has(issue), `${symptom.title} → ${issue}`);
    }
  });

  it('gives every soul issue at least one body symptom', () => {
    for (const row of soulSpiritBodyMap) assert.ok(row.body.length > 0, row.soul);
  });
});

describe('cross-references', () => {
  it('has a classification row for every deadly sin', () => {
    assert.deepEqual(demonClassification.map((r) => r.sin).sort(), sins.map((s) => s.title).sort());
  });
});
