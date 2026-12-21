// Regression tests for the Demonology and Codex data: historical claims
// corrected in #231 (which shipped without tests), and data bugs fixed since.
// Each test names the source its wording rests on, so a later edit that
// reintroduces the old claim fails here with the reason attached.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { angels } from '../angels.js';
import { demons } from '../demonology.js';
import { DEMONOLOGY_TIMELINE } from '../demonologyTimeline.js';
import { GOETIA_SPIRITS } from '../goetia.js';
import { codexEntries, CODEX_CATEGORIES, groupCodexEntries, inCodexCategory } from '../infernalCodex.js';
import { demonClassification } from '../moralAtlas.js';

const article = (id) => demons.find((d) => d.id === id);
const prose = (entry) =>
  [entry.summary, entry.overview, entry.origins, entry.religious, entry.interpretations, entry.note].filter(Boolean).join(' ');

describe('Plasencia (1589) and the manananggal', () => {
  // Plasencia, "Customs of the Tagalogs" (Blair & Robertson, vol. 7): the
  // magtatangal shows itself at night without head or entrails and carries
  // its head about — not the waist split of the later manananggal.
  it('describes the magtatangal as headless, not split at the waist', () => {
    const origins = article('manananggal').origins;
    assert.match(origins, /without his head or entrails/);
    assert.match(origins, /Plasencia himself calls a fable/);
    assert.match(origins, /possible precursor rather than the same figure/);
    assert.doesNotMatch(origins, /separated from its lower part/);
  });

  it('keeps the timeline row consistent with the article', () => {
    const row = DEMONOLOGY_TIMELINE.find((t) => t.links.includes('manananggal'));
    assert.match(row.text, /without head or entrails/);
  });
});

describe('Ascension of Isaiah and Samael', () => {
  // Ascension of Isaiah 1:8 and 2:4: "the ruler of this world" is Beliar.
  it('does not give Sammael the title the text gives Beliar', () => {
    const origins = article('samael').origins;
    assert.doesNotMatch(origins, /Sammael is the ruler of this world/);
    assert.match(origins, /"ruler of this world" belongs to Beliar \(2:4\)/);
  });
});

describe('Naamah and the Zohar', () => {
  // Genesis 4:22 names her once; Genesis Rabbah 23:3 records the singer /
  // wife-of-Noah opinions; the Zohar (1:55a) makes her a mother of demons.
  it('keeps the biblical, midrashic and Kabbalistic layers apart', () => {
    const naamah = article('naamah');
    assert.match(naamah.origins, /Genesis Rabbah 23:3/);
    assert.match(naamah.origins, /Neither view makes her a demon/);
    assert.match(naamah.origins, /Zohar \(1:55a/);
    assert.doesNotMatch(naamah.origins, /great beauty/, 'not in the cited Zohar passages');
    assert.match(naamah.note, /Bible says nothing evil/);
    const row = DEMONOLOGY_TIMELINE.find((t) => t.links.includes('naamah'));
    assert.doesNotMatch(row.text, /queen of demons/);
  });
});

describe('Jain claims', () => {
  const JAIN_SOURCE = /Jain|Jaina|Tattvārtha|Kalpa Sūtra|Paümacariya/;

  it('cite a Jain text or a study of Jainism wherever an article describes Jain belief', () => {
    const described = demons.filter((entry) => /\bJain/.test(prose(entry)));
    assert.ok(described.length >= 5);
    for (const entry of described) {
      assert.ok(entry.reading.some((r) => JAIN_SOURCE.test(r)), `${entry.id} describes Jain belief without a Jain source`);
    }
  });

  it('keep the distinctions the Tattvārtha Sūtra draws', () => {
    assert.match(article('asuras').religious, /asurakumāras first among the ten classes of bhavanavāsī/);
    assert.match(article('rakshasas').religious, /eight classes of vyantara/);
    assert.match(article('pretas').religious, /four destinies[^.]*no hungry-ghost destiny/);
  });
});

describe('seven-prince comparison table', () => {
  const bySin = Object.fromEntries(demonClassification.map((r) => [r.sin.toLowerCase(), r]));

  it('matches the Binsfeld pairs given in the Seven Princes article', () => {
    // "Lucifer–pride, Mammon–greed, … Belphegor–sloth"
    const pairs = Object.fromEntries(
      [...article('seven-princes').overview.matchAll(/(\w+)–(\w+)/g)].map(([, demon, sin]) => [sin, demon])
    );
    assert.equal(Object.keys(pairs).length, 7);
    for (const [sin, demon] of Object.entries(pairs)) assert.equal(bySin[sin].binsfeld, demon, `Binsfeld ${sin}`);
  });

  it('records the Lanterne of Light as differing only on envy, gluttony and sloth', () => {
    const differs = demonClassification.filter((r) => r.binsfeld !== r.lanterne).map((r) => r.sin.toLowerCase()).sort();
    assert.deepEqual(differs, ['envy', 'gluttony', 'sloth']);
    for (const row of demonClassification) assert.equal(row.agree, row.binsfeld === row.lanterne, row.sin);
  });
});

describe('angel citations', () => {
  it('never lose their book name', () => {
    for (const angel of angels) {
      for (const text of angel.texts) {
        assert.doesNotMatch(text, /^[\d–:\s-]+$/, `${angel.id}: "${text}" has no book name`);
      }
    }
  });
});

describe('Infernal Codex card groups', () => {
  const flat = (groups) => groups.flatMap((g) => g.entries);

  it('show every entry exactly once with no filter', () => {
    const ids = flat(groupCodexEntries(codexEntries)).map((e) => e.id);
    assert.equal(ids.length, codexEntries.length);
    assert.equal(new Set(ids).size, ids.length);
  });

  it('never repeat an entry under a category filter', () => {
    // Asmodeus (Seven Princes, also Goetia spirit 32) and Belial (also 68)
    // used to render twice under the Ars Goetia filter.
    for (const category of CODEX_CATEGORIES) {
      const visible = codexEntries.filter((e) => inCodexCategory(e, category));
      const ids = flat(groupCodexEntries(visible, category)).map((e) => e.id);
      assert.equal(new Set(ids).size, ids.length, `duplicate under ${category}`);
      assert.equal(ids.length, visible.length, `lost entries under ${category}`);
    }
  });

  it('keep the 72 Goetic spirits in grimoire order under the Ars Goetia filter', () => {
    const visible = codexEntries.filter((e) => inCodexCategory(e, 'Ars Goetia'));
    const spirits = flat(groupCodexEntries(visible, 'Ars Goetia')).filter((e) => e.goetia);
    assert.deepEqual(spirits.map((e) => e.goetia.n), GOETIA_SPIRITS.map((s) => s.n));
  });
});
