import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ARCHAEO_LINKS } from '../archaeoLinks.js';
import { demonologyArticleIds } from '../demonologyIds.js';
import { ARCHAEO_SECTION_PANELS, archaeoEntryUrl, archaeoLinksFor, normalizeBase } from '../../lib/archaeo.js';

const LABELS = new Set([
  'appears in this text',
  'retelling of the same story',
  'shared motif',
  'associated with this site',
  'part of this civilization',
  'later interpretation',
]);

describe('links back to Archaeo', () => {
  it('only point from articles, or sections with a panel, that exist', () => {
    const ids = new Set([...demonologyArticleIds, ...ARCHAEO_SECTION_PANELS]);
    for (const id of Object.keys(ARCHAEO_LINKS)) assert.ok(ids.has(id), `unknown article ${id}`);
  });

  it('carry a label, a one-sentence reason and a source', () => {
    for (const [id, links] of Object.entries(ARCHAEO_LINKS)) {
      for (const link of links) {
        const where = `${id} ← ${link.entry}`;
        assert.match(link.entry, /^[a-z0-9-]+$/, where);
        assert.ok(link.title, where);
        assert.ok(LABELS.has(link.label), `${where}: label ${link.label}`);
        assert.match(link.why, /[.!?]$/, where);
        assert.match(link.source.url, /^https?:\/\//, where);
      }
    }
  });

  it('the Nephilim and Watchers articles link back to Noah and the flood comparison', () => {
    for (const id of ['nephilim', 'watchers']) {
      const entries = ARCHAEO_LINKS[id].map((l) => l.entry);
      assert.ok(entries.includes('noah'), id);
      assert.ok(entries.includes('flood-traditions'), id);
    }
  });

  it('build entry URLs from the configured base, and hide without one', () => {
    assert.equal(normalizeBase(' https://archaeo.example '), 'https://archaeo.example/');
    assert.equal(normalizeBase('javascript:alert(1)'), '');
    assert.equal(archaeoEntryUrl('noah', 'https://archaeo.example/'), 'https://archaeo.example/peoples/?p=noah');
    assert.equal(archaeoEntryUrl('noah', 'https://example.org/archaeo/'), 'https://example.org/archaeo/peoples/?p=noah');
    assert.deepEqual(archaeoLinksFor('nephilim', ''), []);
    assert.equal(archaeoLinksFor('nephilim', 'https://archaeo.example/')[0].href.startsWith('https://archaeo.example/peoples/?p='), true);
  });
});
