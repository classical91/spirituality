// What kind of source each Sacred Moral Atlas entry rests on.
//
// The atlas mixes canonical scripture with later interpretation, medieval
// demonology, poetry, myth and a modern counseling framework. Labelling each
// entry keeps those layers apart so no association reads as having more
// authority than it has. An entry can carry several types (Mammon is a New
// Testament word *and* a later demonology figure); the first is the main one.
// `basis` names the texts the entry's claims come from.

export const SOURCE_TYPES = {
  scripture: {
    label: "Scripture",
    tone: "gold",
    description: "Canonical text of the tradition: the Hebrew Bible, the New Testament, the Quran, or the Avesta.",
  },
  apocrypha: {
    label: "Apocrypha & pseudepigrapha",
    tone: "blue",
    description:
      "Ancient religious writings outside most canons, such as Tobit, 2 Esdras, 1 Enoch and Jubilees. Canons differ: Tobit is scripture for Catholic and Orthodox Christians, 1 Enoch only for the Ethiopian Orthodox Church.",
  },
  tradition: {
    label: "Later religious tradition",
    tone: "violet",
    description:
      "Interpretation within a faith after its scriptures: rabbinic, patristic, monastic and scholastic Christian writers, and hadith.",
  },
  philosophy: {
    label: "Philosophy",
    tone: "cyan",
    description: "Philosophical ethics, from Plato and Aristotle to the Christian thinkers who adopted their virtues.",
  },
  demonology: {
    label: "Demonology treatise",
    tone: "red",
    description:
      "Late medieval and early modern catalogues of demons and their sins, such as the Lanterne of Light (c. 1409–1410) and Peter Binsfeld (1589).",
  },
  esoteric: {
    label: "Mystical & esoteric",
    tone: "violet",
    description: "Kabbalah, Merkabah mysticism, Hermetic writing and the grimoires.",
  },
  literature: {
    label: "Literature",
    tone: "violet",
    description: "Poetry and imaginative writing, such as Dante's Divine Comedy and Milton's Paradise Lost.",
  },
  mythology: {
    label: "Mythology & folklore",
    tone: "green",
    description: "Myth, cult and folk belief of the ancient and wider world.",
  },
  psychology: {
    label: "Psychology & counseling",
    tone: "blue",
    description: "Modern psychological or pastoral-counseling frameworks.",
  },
};

export const SOURCE_TYPE_IDS = Object.keys(SOURCE_TYPES);

export const sourceLabel = (id) => SOURCE_TYPES[id]?.label ?? id;

// ── Per-section labels ─────────────────────────────────────────────────────

export const COMMANDMENT_SOURCE = {
  sources: ["scripture"],
  basis: "Exodus 20:1–17; Deuteronomy 5:6–21. Numbering differs between Jewish, Catholic/Lutheran and Reformed traditions.",
};

const HEAVENLY_BASIS =
  "One of the seven heavenly (\"contrary\") virtues, a medieval Christian list that pairs a virtue with each deadly sin. Prudentius's Psychomachia (c. 405), an allegorical battle of virtues and vices, is an early ancestor.";
const CARDINAL_BASIS =
  "One of the four cardinal virtues: Plato (Republic IV), Aristotle and Cicero; also Wisdom of Solomon 8:7; adopted by Ambrose, Augustine and Aquinas.";
const THEOLOGICAL_BASIS =
  "1 Corinthians 13:13 (\"faith, hope and love\"); called the theological virtues by medieval theology, notably Aquinas.";

export const VIRTUE_SOURCES = {
  Humility: { sources: ["tradition"], basis: HEAVENLY_BASIS },
  Charity: { sources: ["scripture", "tradition"], basis: `${THEOLOGICAL_BASIS} Also one of the seven heavenly virtues.` },
  Chastity: { sources: ["tradition"], basis: HEAVENLY_BASIS },
  Gratitude: { sources: ["tradition"], basis: `${HEAVENLY_BASIS} Lists vary: many give kindness here.` },
  Temperance: { sources: ["philosophy", "tradition"], basis: `${CARDINAL_BASIS} Also one of the seven heavenly virtues.` },
  Patience: { sources: ["tradition"], basis: HEAVENLY_BASIS },
  Diligence: { sources: ["tradition"], basis: HEAVENLY_BASIS },
  Prudence: { sources: ["philosophy", "tradition"], basis: CARDINAL_BASIS },
  Justice: { sources: ["philosophy", "tradition"], basis: CARDINAL_BASIS },
  Fortitude: { sources: ["philosophy", "tradition"], basis: CARDINAL_BASIS },
  Faith: { sources: ["scripture", "tradition"], basis: THEOLOGICAL_BASIS },
  Hope: { sources: ["scripture", "tradition"], basis: THEOLOGICAL_BASIS },
};

export const SIN_SOURCE = {
  sources: ["tradition"],
  basis:
    "Evagrius Ponticus's eight evil thoughts (late 4th c.), carried west by John Cassian and reshaped by Gregory the Great into seven with pride as their root (Moralia in Job, c. 590). Not a list found in Scripture; Proverbs 6:16–19 is a different list of seven.",
};

export const INFERNO_SOURCE = {
  sources: ["literature"],
  basis: "Dante Alighieri, Inferno (c. 1308–1320), the first part of the Divine Comedy.",
};

export const DEMON_SOURCES = {
  Lucifer: {
    sources: ["demonology", "tradition", "literature"],
    basis:
      "Isaiah 14:12 (Latin lucifer, \"morning star\", addressed to the king of Babylon), read as Satan's fall by early Church writers; pride pairing from Binsfeld (1589); Dante's Lucifer at the center of Hell.",
  },
  Mammon: {
    sources: ["scripture", "demonology"],
    basis: "Matthew 6:24 and Luke 16:13, wealth as a rival master; personified as a demon in medieval demonology; greed pairing in Binsfeld and the Lanterne of Light.",
  },
  Asmodeus: {
    sources: ["apocrypha", "demonology"],
    basis: "Tobit 3:8 and 3:17, the demon who kills Sarah's husbands; lust pairing in Binsfeld and the Lanterne of Light.",
  },
  Leviathan: {
    sources: ["scripture", "demonology"],
    basis: "Job 41, Psalm 74:14 and Isaiah 27:1, a sea monster; envy pairing from Binsfeld.",
  },
  "Beelzebub / Beelzebul": {
    sources: ["scripture", "demonology", "mythology"],
    basis:
      "2 Kings 1:2 (Baal-zebub, god of Ekron); Mark 3:22 and Matthew 12:24 (\"prince of demons\"); gluttony pairing from Binsfeld, envy in the Lanterne of Light.",
  },
  Satan: {
    sources: ["scripture", "demonology"],
    basis: "Job 1–2, Zechariah 3 and the Gospels; wrath pairing in Binsfeld and the Lanterne of Light.",
  },
  Belphegor: {
    sources: ["demonology", "mythology"],
    basis: "From Baal-Peor, a Moabite god (Numbers 25:3); sloth pairing from Binsfeld, gluttony in the Lanterne of Light.",
  },
  "Abaddon / Apollyon": {
    sources: ["scripture"],
    basis: "Revelation 9:11, the angel of the abyss; in the Hebrew Bible Abaddon is a place of destruction (Job 26:6, Proverbs 15:11).",
  },
  Legion: {
    sources: ["scripture"],
    basis: "Mark 5:1–20 and Luke 8:26–39.",
  },
  Azazel: {
    sources: ["scripture", "apocrypha"],
    basis: "Leviticus 16:8–26, where the meaning of the name is disputed; a fallen Watcher in 1 Enoch 8–10.",
  },
};

export const CLASSIFICATION_SOURCE = {
  sources: ["demonology"],
  basis: "Peter Binsfeld, Tractatus de confessionibus maleficorum et sagarum (1589); the Lollard Lanterne of Light (c. 1409–1410).",
};

export const WHEEL_SOURCE = {
  sources: ["psychology"],
  basis: "Charles R. Solomon, Handbook to Happiness (1971), a Christian pastoral-counseling framework. Scripture references are the framework's own.",
};

export const DEITY_SOURCES = {
  Aphrodite: { sources: ["mythology"], basis: "Hesiod's Theogony (c. 700 BCE) and the Homeric Hymns." },
  Eros: { sources: ["mythology"], basis: "Hesiod's Theogony (Eros as a primordial power); later Greek and Roman poetry (the winged child)." },
  Freya: { sources: ["mythology"], basis: "The Poetic Edda and Snorri Sturluson's Prose Edda (13th c.)." },
  Ishtar: { sources: ["mythology"], basis: "Akkadian texts, including the Descent of Ishtar and the Epic of Gilgamesh; Sumerian Inanna before her." },
  Kamadeva: { sources: ["mythology"], basis: "Kāma in the Vedas; the burning by Shiva in the Puranas and Kalidasa's Kumarasambhava." },
  Hathor: { sources: ["mythology"], basis: "Egyptian temple inscriptions (notably Dendera), hymns and funerary texts." },
};

// Angels: where each name or order comes from, and how canonical that is.
// `status` is the short form shown in tables.
const PSEUDO_DIONYSIUS = "ranked ninefold by Pseudo-Dionysius, Celestial Hierarchy (c. 500)";

export const ANGEL_SOURCES = {
  michael: { sources: ["scripture", "tradition"], status: "Named in the Bible and the Quran", basis: "Daniel 10 and 12, Jude 9, Revelation 12; Quran 2:98 (Mikal)." },
  gabriel: { sources: ["scripture", "tradition"], status: "Named in the Bible and the Quran", basis: "Daniel 8–9, Luke 1; Quran 2:97–98 (Jibril)." },
  raphael: { sources: ["apocrypha", "tradition"], status: "Deuterocanon (Tobit)", basis: "Tobit 3–12, scripture for Catholic and Orthodox Christians, apocrypha for Protestants and in Judaism; also 1 Enoch." },
  uriel: { sources: ["apocrypha", "tradition"], status: "Apocrypha & pseudepigrapha", basis: "2 Esdras 4 and 1 Enoch; not named in the Hebrew Bible, New Testament or Quran." },
  metatron: { sources: ["tradition", "esoteric"], status: "Rabbinic & mystical tradition", basis: "Talmud (Sanhedrin 38b, Hagigah 15a) and 3 Enoch; identified with Enoch (Genesis 5:24) in later tradition." },
  sandalphon: { sources: ["tradition", "esoteric"], status: "Rabbinic & mystical tradition", basis: "Talmud Hagigah 13b; later Kabbalah." },
  azrael: { sources: ["tradition"], status: "Role in the Quran; name from later tradition", basis: "The Quran (32:11) speaks of the angel of death without naming him; the name Azrael comes from later Islamic and Jewish tradition." },
  raguel: { sources: ["apocrypha"], status: "Pseudepigrapha (1 Enoch)", basis: "1 Enoch 20:4." },
  seraphim: { sources: ["scripture", "tradition"], status: "Named in the Bible; rank from later tradition", basis: `Isaiah 6:2–7; ${PSEUDO_DIONYSIUS}.` },
  cherubim: { sources: ["scripture", "tradition"], status: "Named in the Bible; rank from later tradition", basis: `Genesis 3:24, Exodus 25, Ezekiel 1 and 10; ${PSEUDO_DIONYSIUS}.` },
  thrones: { sources: ["scripture", "tradition"], status: "Biblical term; read as an angelic order later", basis: `Colossians 1:16; ${PSEUDO_DIONYSIUS}.` },
  dominions: { sources: ["scripture", "tradition"], status: "Biblical term; read as an angelic order later", basis: `Ephesians 1:21, Colossians 1:16; ${PSEUDO_DIONYSIUS}.` },
  powers: { sources: ["scripture", "tradition"], status: "Biblical term; read as an angelic order later", basis: `Romans 8:38, Ephesians 6:12, 1 Peter 3:22; ${PSEUDO_DIONYSIUS}.` },
  virtues: { sources: ["scripture", "tradition"], status: "Biblical term; read as an angelic order later", basis: `Ephesians 1:21, 1 Peter 3:22 (Greek dynameis); ${PSEUDO_DIONYSIUS}.` },
  principalities: { sources: ["scripture", "tradition"], status: "Biblical term; read as an angelic order later", basis: `Romans 8:38, Ephesians 3:10, Colossians 1:16; ${PSEUDO_DIONYSIUS}.` },
  "guardian-angels": { sources: ["scripture", "tradition"], status: "Idea in scripture; developed by tradition", basis: "Psalm 91:11, Matthew 18:10, Acts 12:15, Hebrews 1:14; recording angels in the Quran (82:10–12)." },
  raziel: { sources: ["esoteric"], status: "Jewish mystical tradition", basis: "Sefer Raziel HaMalakh (medieval) and later Kabbalah." },
  samael: { sources: ["tradition", "esoteric"], status: "Rabbinic & mystical tradition", basis: "Ascension of Isaiah, Talmud and Midrash, and the Zohar." },
  shemhamphorash: { sources: ["esoteric"], status: "Kabbalistic & Hermetic tradition", basis: "72 names derived from Exodus 14:19–21 by Kabbalistic letter method; later Hermetic grimoires." },
  jibril: { sources: ["scripture"], status: "Named in the Quran", basis: "Quran 2:97–98, 66:4." },
  mikail: { sources: ["scripture"], status: "Named in the Quran", basis: "Quran 2:98." },
  israfil: { sources: ["tradition"], status: "Hadith tradition", basis: "The trumpet is in the Quran (e.g. 39:68) but its angel is unnamed; the name Israfil comes from hadith and later tradition." },
  "munkar-nakir": { sources: ["tradition"], status: "Hadith tradition", basis: "Named in hadith (Tirmidhi 1071); not named in the Quran." },
  "vohu-manah": { sources: ["scripture"], status: "Avestan scripture", basis: "The Gathas and the wider Avesta; the group name Amesha Spentas belongs to the later Younger Avesta." },
  "asha-vahishta": { sources: ["scripture"], status: "Avestan scripture", basis: "The Gathas and the wider Avesta." },
  "khshathra-vairya": { sources: ["scripture"], status: "Avestan scripture", basis: "The Gathas and the wider Avesta." },
  "spenta-armaiti": { sources: ["scripture"], status: "Avestan scripture", basis: "The Gathas and the wider Avesta." },
  haurvatat: { sources: ["scripture"], status: "Avestan scripture", basis: "The Gathas and the wider Avesta." },
  ameretat: { sources: ["scripture"], status: "Avestan scripture", basis: "The Gathas and the wider Avesta." },
  watchers: { sources: ["apocrypha", "scripture"], status: "Term in Daniel; story in 1 Enoch", basis: "Daniel 4:13, 17, 23 (\"watcher\"); the fallen Watchers of 1 Enoch 6–16 and Jubilees; Genesis 6:1–4 is the story they expand." },
  azazel: { sources: ["scripture", "apocrypha"], status: "Name in Leviticus; fallen angel in 1 Enoch", basis: "Leviticus 16:8–26, where the meaning is disputed; a fallen Watcher in 1 Enoch 8–10." },
  "enoch-ascension": { sources: ["scripture", "apocrypha", "esoteric"], status: "Enoch in Genesis; ascent in 1–3 Enoch", basis: "Genesis 5:21–24; 1, 2 and 3 Enoch; Quran 19:56–57 (Idris, often identified with Enoch)." },
};

/** Attach source labels to a list, looked up by `keyOf(entry)` or one shared label. */
export function withSources(items, lookup, keyOf) {
  return items.map((item) => {
    const label = keyOf ? lookup[keyOf(item)] : lookup;
    return label ? { ...item, ...label } : item;
  });
}
