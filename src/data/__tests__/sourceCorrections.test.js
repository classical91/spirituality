// Regression tests for historical claims corrected after the PR #228 review
// (the wording itself landed in #231).
// Each test names the source the corrected wording rests on, so a later edit
// that reintroduces the old claim fails here with the reason attached.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { demons } from '../demonology.js';
import { DEMONOLOGY_TIMELINE } from '../demonologyTimeline.js';
import { codexEntries } from '../infernalCodex.js';

const article = (id) => demons.find((d) => d.id === id);
const prose = (entry) =>
  [entry.summary, entry.overview, entry.origins, entry.religious, entry.interpretations, entry.note].filter(Boolean).join(' ');

describe('Plasencia (1589) and the manananggal', () => {
  // Plasencia, "Customs of the Tagalogs" (Blair & Robertson, vol. 7): the
  // magtatangal shows itself at night "without his head or entrails" and
  // carries its head about — not the waist-split of the later manananggal.
  it('describes the magtatangal as headless, not split at the waist', () => {
    const origins = article('manananggal').origins;
    assert.match(origins, /without his head or entrails/);
    assert.match(origins, /Plasencia himself calls a fable/);
    assert.doesNotMatch(origins, /separated from its lower part/);
    assert.match(origins, /possible precursor rather than the same figure/);
    assert.ok(article('manananggal').reading.some((r) => r.includes('Customs of the Tagalogs')));
  });

  it('keeps the timeline row consistent with the article', () => {
    const row = DEMONOLOGY_TIMELINE.find((t) => t.source.includes('Plasencia'));
    assert.match(row.text, /without head or entrails/);
    assert.doesNotMatch(row.text, /an early account of the manananggal/);
  });
});

describe('Ascension of Isaiah and Samael', () => {
  // Ascension of Isaiah 2:1–4: Sammael dwells in Manasseh; "the ruler of this
  // world" is the title given to Beliar.
  it('does not give Sammael the title the text gives Beliar', () => {
    const origins = article('samael').origins;
    assert.doesNotMatch(origins, /Sammael is the ruler of this world/);
    assert.match(origins, /"Sammael Malkira" will serve King Manasseh/);
    assert.match(origins, /"ruler of this world" belongs to Beliar \(2:4\)/);
  });
});

describe('Naamah and the Zohar', () => {
  // Genesis 4:22 names her once; Genesis Rabbah 23:3 records the singer / wife-
  // of-Noah opinions; the Zohar makes her a seductress and mother of demons;
  // the "queens of demons" lists are later.
  it('separates the Zohar from the later queen-of-demons lists', () => {
    const naamah = article('naamah');
    assert.match(naamah.origins, /Genesis Rabbah 23:3/);
    assert.match(naamah.origins, /Neither view makes her a demon/);
    assert.match(naamah.origins, /Zohar \(1:55a/);
    assert.doesNotMatch(naamah.origins, /great beauty/, 'not in the cited Zohar passages');
    assert.match(naamah.summary, /later Kabbalistic tradition counted her among the queens of demons/);
    const row = DEMONOLOGY_TIMELINE.find((t) => t.links.includes('naamah'));
    assert.doesNotMatch(row.text, /queen of demons/);
  });

  it('never makes the biblical Naamah demonic', () => {
    assert.match(article('naamah').note, /Bible says nothing evil/);
    const card = codexEntries.find((e) => e.id === 'naamah');
    assert.match(card.explanation, /^Named once in Genesis 4:22/);
  });
});

describe('Jain claims carry a Jain source', () => {
  const JAIN_SOURCE = /Jain|Jaina|Tattvārtha|Kalpa Sūtra|Paümacariya/;
  it('cites a Jain text or a study of Jainism wherever an article describes Jain belief', () => {
    for (const entry of demons) {
      if (!/\bJain/.test(prose(entry))) continue;
      assert.ok(entry.reading.some((r) => JAIN_SOURCE.test(r)), `${entry.id} describes Jain belief without a Jain source`);
    }
  });

  it('keeps the Jain distinctions the sources draw', () => {
    // Tattvārtha Sūtra ch. 4: asurakumāras are bhavanavāsī gods; rākṣasas,
    // bhūtas and piśācas are vyantara classes. Jainism has four destinies and
    // no preta realm.
    assert.match(article('asuras').religious, /asurakumāras first among the ten classes of bhavanavāsī/);
    assert.match(article('rakshasas').religious, /eight classes of vyantara/);
    assert.match(article('pretas').religious, /four destinies[^.]*no hungry-ghost destiny/);
    assert.match(article('pretas').religious, /vyantara gods/);
  });
});

describe('seven-prince comparison table', () => {
  // The Sacred Moral Atlas keeps this table in JSX, so read it as text.
  const source = readFileSync(new URL('../../BibleConceptAtlas.jsx', import.meta.url), 'utf8');
  const block = source.slice(source.indexOf('const demonClassification = ['), source.indexOf('const wheelSoulIssues'));
  const rows = [...block.matchAll(/sin: "(\w+)",\s*latin: "[^"]+",\s*binsfeld: "([^"]+)",\s*lanterne: "([^"]+)"/g)].map(
    ([, sin, binsfeld, lanterne]) => ({ sin: sin.toLowerCase(), binsfeld, lanterne })
  );

  it('reads all seven rows', () => {
    assert.equal(rows.length, 7);
  });

  it('matches the Binsfeld pairs given in the Seven Princes article', () => {
    // "Lucifer–pride, Mammon–greed, … Belphegor–sloth"
    const pairs = Object.fromEntries(
      [...article('seven-princes').overview.matchAll(/(\w+)–(\w+)/g)].map(([, demon, sin]) => [sin, demon])
    );
    assert.equal(Object.keys(pairs).length, 7);
    for (const row of rows) assert.equal(row.binsfeld, pairs[row.sin], `Binsfeld ${row.sin}`);
  });

  it('records the Lanterne of Light as differing only on envy, gluttony and sloth', () => {
    const differs = rows.filter((r) => r.binsfeld !== r.lanterne).map((r) => r.sin).sort();
    assert.deepEqual(differs, ['envy', 'gluttony', 'sloth']);
    const lanterne = Object.fromEntries(rows.map((r) => [r.sin, r.lanterne]));
    assert.deepEqual(lanterne, {
      pride: 'Lucifer', greed: 'Mammon', lust: 'Asmodeus', wrath: 'Satan',
      envy: 'Beelzebub', gluttony: 'Belphegor', sloth: 'Abaddon',
    });
  });
});
