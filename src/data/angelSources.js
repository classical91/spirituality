// Source classification for the Angelology section.
//
// Each angel's `texts` (./angels.js) are matched against the catalogue below.
// Two separate things come out of a match:
//
//   layer   what kind of source it is, using the Demonology Atlas's
//           SOURCE_LAYERS vocabulary (primary text, later religious
//           interpretation, grimoire / occult tradition, …).
//   canon   the text's standing in each tradition that has a view on it.
//           Standing is always per tradition: Tobit is scripture for Catholic,
//           Orthodox and Ethiopian Christians and Apocrypha for Protestants,
//           and 1 Enoch is scripture only in the Ethiopian Orthodox Tewahedo
//           Church. Nothing here calls an angel "canonical" in general.
//
// A citation that names a whole tradition rather than a text ("Hadith
// traditions", "Kabbalistic literature") is marked `specific: false`: it gets
// a layer, but is never used to claim canonical standing. A citation that
// matches nothing stays unclassified — the test suite fails on those, so a
// new source has to be classified here rather than guessed at in the UI.
//
// INTERPRETIVE lists scripture citations that support an entry only through
// later interpretation (Genesis 5:24 names Enoch, not Metatron). They give the
// entry no standing in any tradition — the interpretation usually belongs to
// one tradition only (Enoch-as-Metatron is 3 Enoch's, not the Church's) — and
// are listed separately as "scripture cited only by interpretation".

import { SOURCE_LAYERS } from './demonologyTaxonomy.js';

export const CANON_TRADITIONS = [
  'Judaism',
  'Catholic',
  'Eastern Orthodox',
  'Protestant',
  'Ethiopian Orthodox',
  'Islam',
  'Zoroastrianism',
];

const CHRISTIAN = ['Catholic', 'Eastern Orthodox', 'Protestant', 'Ethiopian Orthodox'];

// Strongest first; an angel's standing in a tradition is the strongest among
// its citations.
export const CANON_STATUS = {
  scripture: 'Scripture',
  deuterocanon: 'Deuterocanonical scripture',
  apocrypha: 'Apocrypha (not canonical)',
  tradition: 'Later tradition, not scripture',
};
const STATUS_RANK = { scripture: 4, deuterocanon: 3, apocrypha: 2, tradition: 1 };

const all = (traditions, status) => Object.fromEntries(traditions.map((t) => [t, status]));

const HEBREW_BIBLE =
  /^(Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|[12] Samuel|[12] Kings|Isaiah|Jeremiah|Ezekiel|Psalms?|Job|Daniel|Zechariah)\b/;
const NEW_TESTAMENT =
  /^(Matthew|Mark|Luke|John|Acts|Romans|[12] Corinthians|Galatians|Ephesians|Colossians|Hebrews|[12] Peter|Jude|Revelation)\b/;

// First match wins. `work` is the display name of the source.
const RULES = [
  { test: HEBREW_BIBLE, work: 'Hebrew Bible / Old Testament', layer: 'primary', canon: { Judaism: 'scripture', ...all(CHRISTIAN, 'scripture') } },
  { test: NEW_TESTAMENT, work: 'New Testament', layer: 'primary', canon: all(CHRISTIAN, 'scripture') },
  {
    test: /^Tobit\b/,
    work: 'Book of Tobit',
    layer: 'primary',
    canon: { Catholic: 'deuterocanon', 'Eastern Orthodox': 'deuterocanon', 'Ethiopian Orthodox': 'scripture', Protestant: 'apocrypha' },
    note: 'Not part of the Hebrew Bible.',
  },
  {
    test: /^(1 Enoch|Book of Enoch)\b/,
    work: '1 Enoch',
    layer: 'primary',
    canon: { 'Ethiopian Orthodox': 'scripture' },
    note: 'Scripture only in the Ethiopian (and Eritrean) Orthodox Tewahedo canon; quoted in Jude 14–15.',
  },
  {
    test: /^Jubilees\b/,
    work: 'Book of Jubilees',
    layer: 'primary',
    canon: { 'Ethiopian Orthodox': 'scripture' },
    note: 'Scripture in the Ethiopian Orthodox Tewahedo canon only.',
  },
  {
    test: /^(2 Esdras|4 Ezra)\b/,
    work: '2 Esdras (4 Ezra)',
    layer: 'primary',
    canon: { 'Ethiopian Orthodox': 'scripture', Catholic: 'apocrypha', Protestant: 'apocrypha' },
    note: 'In the Ethiopian Orthodox canon; printed in the appendix of the Clementine Vulgate and among the Anglican Apocrypha.',
  },
  { test: /^2 Enoch\b/, work: '2 Enoch', layer: 'primary', canon: {}, note: 'Pseudepigraphon preserved in Old Church Slavonic; in no church\'s canon.' },
  { test: /^3 Enoch\b/, work: '3 Enoch (Sefer Hekhalot)', layer: 'primary', canon: {}, note: 'Hebrew Hekhalot (Jewish mystical) text; not part of any canon.' },
  { test: /^Apocalypse of Abraham\b/, work: 'Apocalypse of Abraham', layer: 'primary', canon: {}, note: 'Pseudepigraphon preserved in Slavonic; in no canon.' },
  { test: /^Life of Adam and Eve\b/, work: 'Life of Adam and Eve', layer: 'primary', canon: {}, note: 'Jewish–Christian pseudepigraphon; in no canon.' },
  { test: /^Book of Giants\b/, work: 'Book of Giants (Qumran)', layer: 'primary', canon: {}, note: 'Aramaic fragments from the Dead Sea Scrolls; not part of any current scriptural canon.' },
  { test: /^Talmud\b/, work: 'Babylonian Talmud', layer: 'religious', canon: { Judaism: 'tradition' }, note: 'Authoritative rabbinic literature, not scripture.' },
  { test: /^Midrash\b/, work: 'Midrash', layer: 'religious', canon: { Judaism: 'tradition' }, specific: false, note: 'Rabbinic interpretation of scripture.' },
  { test: /^Zohar\b/, work: 'Zohar', layer: 'religious', canon: {}, note: 'Foundational text of Kabbalah (13th c.); not scripture in any branch of Judaism.' },
  { test: /^(Kabbalistic|Jewish mystical)\b/, work: 'Kabbalistic / Jewish mystical literature', layer: 'religious', canon: {}, specific: false },
  { test: /^Legend of Adam and Eve\b/, work: 'Later legend', layer: 'religious', canon: {}, specific: false },
  { test: /^Sefer Raziel\b/, work: 'Sefer Raziel HaMalakh', layer: 'grimoire', canon: {}, note: 'Medieval Jewish magical–mystical compilation.' },
  { test: /Heptameron/, work: 'Heptameron', layer: 'grimoire', canon: {}, note: '16th-century grimoire attributed to Pietro d\'Abano (d. 1316); the attribution is doubted.' },
  {
    test: /^Pseudo-Dionysius\b/,
    work: 'Pseudo-Dionysius, "Celestial Hierarchy"',
    layer: 'religious',
    canon: { Catholic: 'tradition', 'Eastern Orthodox': 'tradition' },
    note: 'c. 500 CE; the source of the nine angelic choirs. Influential theology, not scripture.',
  },
  { test: /^Quran\b/, work: 'Quran', layer: 'primary', canon: { Islam: 'scripture' } },
  {
    test: /^(Hadith \(|Sunan |Ibn Majah)/,
    work: 'Hadith collection',
    layer: 'primary',
    canon: { Islam: 'tradition' },
    note: 'Sunni hadith collection; second to the Quran in authority, and not scripture. Shiʿi Islam relies on its own collections.',
  },
  { test: /^Hadith traditions\b/, work: 'Hadith (unspecified)', layer: 'primary', canon: {}, specific: false },
  { test: /^(Islamic eschatolog|Sufi )/, work: 'Later Islamic literature', layer: 'religious', canon: {}, specific: false },
  {
    test: /^(Gathas|Yasna|Vendidad)\b/,
    work: 'Avesta',
    layer: 'primary',
    canon: { Zoroastrianism: 'scripture' },
  },
  { test: /^Avesta$/, work: 'Avesta (unspecified)', layer: 'primary', canon: {}, specific: false },
  { test: /^(Zoroastrian |Haoma )/, work: 'Zoroastrian liturgy and later texts', layer: 'religious', canon: {}, specific: false },
];

/**
 * Scripture citations that support an entry only by interpretation, keyed
 * by angel id then by the citation exactly as written in ./angels.js.
 */
export const INTERPRETIVE = {
  gabriel: {
    'Quran 16:102': 'Speaks of the "Holy Spirit" (rūḥ al-qudus); commentators identify it with Gabriel.',
  },
  jibril: {
    'Quran 16:102': 'Speaks of the "Holy Spirit" (rūḥ al-qudus); commentators identify it with Gabriel.',
    'Quran 26:193–194': 'Speaks of the "Trustworthy Spirit" (al-rūḥ al-amīn); commentators identify it with Gabriel.',
    'Quran 53:4–9': 'Describes one "mighty in power" who taught the Prophet; commentators identify him with Gabriel.',
  },
  azrael: {
    'Quran 32:11 (Angel of Death, unnamed)': 'Names the Angel of Death (malak al-mawt) but not "Azrael", a name from later tradition.',
  },
  metatron: {
    'Genesis 5:24': 'Names Enoch, not Metatron; 3 Enoch makes Enoch into Metatron.',
  },
  shemhamphorash: {
    'Exodus 14:19–21': 'Kabbalists derive the 72 names from the letters of these verses; the verses name no angels.',
  },
  seraphim: {
    'Revelation 4:8': 'Describes six-winged "living creatures"; the identification with seraphim is interpretive.',
  },
  thrones: {
    'Ezekiel 1:15–21': 'Describes wheels (ophanim); later tradition links them to the Thrones.',
    'Revelation 4:6': 'Describes the living creatures around the throne, not an order called Thrones.',
  },
  virtues: {
    'Acts 1:10': 'Two men in white at the Ascension; reading them as the order of Virtues is later tradition.',
  },
  principalities: {
    'Daniel 10:13': 'Speaks of the "prince of Persia"; reading such princes as an angelic order is interpretation.',
    'Daniel 10:20–21': 'Speaks of the princes of Persia and Greece; reading them as an angelic order is interpretation.',
  },
  watchers: {
    'Genesis 6:1–4': 'Speaks of the "sons of God"; 1 Enoch identifies them with the Watchers.',
  },
  azazel: {
    'Leviticus 16:8–26': 'Names "Azazel" in the scapegoat rite; whether it means a being, a place or a term is debated.',
  },
  'enoch-ascension': {
    'Quran 19:56–57': 'Names Idris; his identification with Enoch comes from later commentary.',
  },
};

/** Classify one citation. Returns null when no rule matches. */
export function classifyText(text) {
  const rule = RULES.find((r) => r.test.test(text));
  if (!rule) return null;
  return {
    text,
    work: rule.work,
    layer: rule.layer,
    layerLabel: SOURCE_LAYERS[rule.layer],
    canon: rule.specific === false ? {} : rule.canon,
    specific: rule.specific !== false,
    note: rule.note,
  };
}

/**
 * Every citation of an angel, classified, with tradition-specific standing.
 *   citations    [{ text, work, layer, layerLabel, canon, specific, note, interpretation }]
 *   unclassified citations no rule matched
 *   layers       source layers present, in SOURCE_LAYERS order
 *   standing     [{ tradition, status, label, basis: [citation text] }],
 *                strongest status per tradition, in CANON_TRADITIONS order;
 *                interpretive citations do not count
 *   interpretive [citation text] — scripture cited only by interpretation
 */
export function angelSourceProfile(angel) {
  const interpretive = INTERPRETIVE[angel.id] || {};
  const citations = [];
  const unclassified = [];
  for (const text of angel.texts || []) {
    const c = classifyText(text);
    if (!c) {
      unclassified.push(text);
      continue;
    }
    const interpretation = interpretive[text];
    citations.push({ ...c, canon: interpretation ? {} : c.canon, interpretation });
  }

  const layerOrder = Object.keys(SOURCE_LAYERS);
  const layers = layerOrder.filter((l) => citations.some((c) => c.layer === l));

  const best = new Map();
  for (const c of citations) {
    for (const [tradition, status] of Object.entries(c.canon)) {
      const current = best.get(tradition);
      if (!current || STATUS_RANK[status] > STATUS_RANK[current.status]) {
        best.set(tradition, { tradition, status, basis: [c.text] });
      } else if (current.status === status) {
        current.basis.push(c.text);
      }
    }
  }
  const standing = CANON_TRADITIONS.filter((t) => best.has(t)).map((t) => ({
    ...best.get(t),
    label: CANON_STATUS[best.get(t).status],
  }));

  const interpretiveTexts = citations.filter((c) => c.interpretation).map((c) => c.text);
  return { citations, unclassified, layers, standing, interpretive: interpretiveTexts };
}

/**
 * A compact, tradition-specific summary of a profile's standing, e.g.
 * "Scripture: Judaism, Christianity, Islam". The four Christian groups are
 * merged into "Christianity" only when they all agree. Scripture cited only by
 * interpretation is named as such, never as standing.
 */
export function summarizeStanding({ standing, interpretive = [] }) {
  const parts = summarizeStatuses(standing);
  if (interpretive.length) parts.push(`Scripture cited only by interpretation (${interpretive.join(', ')})`);
  return parts.length ? parts.join(' · ') : 'No canonical text among the cited sources';
}

function summarizeStatuses(standing) {
  if (standing.length === 0) return [];
  const byStatus = new Map();
  const statusOf = Object.fromEntries(standing.map((s) => [s.tradition, s.status]));
  const christianAgree = CHRISTIAN.every((t) => statusOf[t] && statusOf[t] === statusOf.Catholic);
  for (const s of standing) {
    let name = s.tradition;
    if (christianAgree && CHRISTIAN.includes(s.tradition)) {
      if (s.tradition !== 'Catholic') continue;
      name = 'Christianity';
    }
    if (!byStatus.has(s.status)) byStatus.set(s.status, []);
    byStatus.get(s.status).push(name);
  }
  return Object.keys(STATUS_RANK)
    .filter((status) => byStatus.has(status))
    .map((status) => `${CANON_STATUS[status]}: ${byStatus.get(status).join(', ')}`);
}
