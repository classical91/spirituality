// Pure helpers for the Sacred Moral & Mythic Atlas (BibleConceptAtlas.jsx):
// section deep links, search, and table sorting. Kept free of JSX so the
// node:test suite can cover them directly.

// Keys that hold presentation data (colors, glyphs, ids) rather than text a
// visitor would search for. Serializing the whole object — keys included —
// made "summary" or "title" match every entry and "rgba" match every angel.
const NON_SEARCHABLE_KEYS = new Set(['id', 'icon', 'color', 'accent', 'symbol', 'agree']);

const textCache = new WeakMap();

function collectText(value, out) {
  if (value == null || typeof value === 'boolean') return;
  if (typeof value === 'string' || typeof value === 'number') {
    out.push(String(value));
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((entry) => collectText(entry, out));
    return;
  }
  if (typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      if (!NON_SEARCHABLE_KEYS.has(key)) collectText(entry, out);
    }
  }
}

/** Lower-cased text of every searchable field in an entry, cached per object. */
export function searchableText(item) {
  if (item == null || typeof item !== 'object') return String(item ?? '').toLowerCase();
  let text = textCache.get(item);
  if (text === undefined) {
    const parts = [];
    collectText(item, parts);
    text = parts.join(' • ').toLowerCase();
    textCache.set(item, text);
  }
  return text;
}

/** Split a query into lower-cased terms; every term must match (AND). */
export function queryTerms(query) {
  return String(query ?? '')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

export function matchesQuery(item, query) {
  const terms = Array.isArray(query) ? query : queryTerms(query);
  if (terms.length === 0) return true;
  const text = searchableText(item);
  return terms.every((term) => text.includes(term));
}

export function filterByQuery(items, query) {
  const terms = queryTerms(query);
  if (terms.length === 0) return items;
  return items.filter((item) => matchesQuery(item, terms));
}

// ── Sorting ────────────────────────────────────────────────────────────────

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

function sortValue(value) {
  if (Array.isArray(value)) return value.join(', ');
  return value;
}

/**
 * Sort rows by a column's value. `getValue(row)` returns a string, number or
 * array. Empty values sink to the bottom in both directions; ties keep their
 * original order so an unsorted list's curated order survives as a tiebreak.
 */
export function sortRows(rows, getValue, direction = 'asc') {
  const sign = direction === 'desc' ? -1 : 1;
  return rows
    .map((row, index) => ({ row, index, value: sortValue(getValue(row)) }))
    .sort((a, b) => {
      const aEmpty = a.value == null || a.value === '';
      const bEmpty = b.value == null || b.value === '';
      if (aEmpty || bEmpty) return aEmpty === bEmpty ? a.index - b.index : aEmpty ? 1 : -1;
      const cmp =
        typeof a.value === 'number' && typeof b.value === 'number'
          ? a.value - b.value
          : collator.compare(String(a.value), String(b.value));
      return cmp === 0 ? a.index - b.index : cmp * sign;
    })
    .map((entry) => entry.row);
}

/** Next sort state when a column header is activated: asc → desc → unsorted. */
export function nextSort(current, key) {
  if (!current || current.key !== key) return { key, direction: 'asc' };
  if (current.direction === 'asc') return { key, direction: 'desc' };
  return null;
}

// ── Section deep links ─────────────────────────────────────────────────────

// Prefix for a deep link to one Infernal Codex card: ?section=codex-<entry-id>.
export const CODEX_SECTION_PREFIX = 'codex-';

/** The `?section=` value that opens one Codex card. */
export function codexSection(entryId) {
  return `${CODEX_SECTION_PREFIX}${entryId}`;
}

/**
 * Map a `?section=` value onto an atlas tab, plus the article (or Codex card)
 * to open inside an embedded atlas when the value names one. Unknown values
 * open the overview (tab: null). An unknown Codex card still opens the Codex;
 * the Codex itself ignores an id it does not have.
 */
export function normalizeInitialSection(section, { tabIds, articleIds }) {
  if (!section) return { tab: null };
  if (section.startsWith(CODEX_SECTION_PREFIX) && section.length > CODEX_SECTION_PREFIX.length) {
    return { tab: 'infernal-codex', childSection: section.slice(CODEX_SECTION_PREFIX.length) };
  }
  if (section === 'angelology') return { tab: 'angels' };
  if (section === 'demonology-atlas' || section === 'demonology-portal') return { tab: 'demonology-atlas' };
  if (section === 'infernal-codex' || section === 'infernalcodex') return { tab: 'infernal-codex' };
  if (articleIds.has(section)) return { tab: 'demonology-atlas', childSection: section };
  if (section !== 'overview' && tabIds.has(section)) return { tab: section };
  return { tab: null };
}

// ── Demonology article URLs ────────────────────────────────────────────────

const DEMONOLOGY_TAB = 'demonology-atlas';
const CODEX_TAB = 'infernal-codex';
const CODEX_TAB_ALIASES = new Set([CODEX_TAB, 'infernalcodex']);
const DEMONOLOGY_TAB_ALIASES = new Set([DEMONOLOGY_TAB, 'demonology-portal']);

/**
 * The `?section=` value for the Demonology Atlas with an article open, or for
 * its overview when no article is open (`articleId` null or empty).
 */
export function demonologySection(articleId) {
  return articleId || DEMONOLOGY_TAB;
}

/**
 * Which atlas page a `?section=` value shows, used to key that page. Every
 * Demonology article shares the Demonology Atlas's key, and every Codex card
 * the Codex's, so moving between articles or cards (including Back and
 * Forward) re-renders the open atlas instead of remounting it and losing its
 * filters, search and scroll position. Every other section keeps a key of its
 * own, so switching tabs still starts fresh.
 */
export function atlasPageKey(section, articleIds) {
  if (!section) return '';
  if (DEMONOLOGY_TAB_ALIASES.has(section) || articleIds.has(section)) return DEMONOLOGY_TAB;
  if (CODEX_TAB_ALIASES.has(section) || section.startsWith(CODEX_SECTION_PREFIX)) return CODEX_TAB;
  return section;
}

// ── Random read ────────────────────────────────────────────────────────────

/**
 * A random Demonology article id for the "Random read" button, never the one
 * already open (`currentId`) so every press shows something new. `random`
 * returns a number in [0, 1), like Math.random, so tests can pin the pick.
 * Returns null when there is nothing to pick.
 */
export function randomArticleId(articleIds, currentId, random = Math.random) {
  const pool = currentId ? articleIds.filter((id) => id !== currentId) : articleIds;
  if (pool.length === 0) return null;
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}

// ── Filters ────────────────────────────────────────────────────────────────

const asList = (value) => (Array.isArray(value) ? value : value == null || value === '' ? [] : [value]);

/**
 * The values a facet offers for these rows, most common first, each with how
 * many rows carry it. `getValues(row)` returns one value or a list.
 */
export function facetOptions(rows, getValues) {
  const counts = new Map();
  for (const row of rows) {
    for (const value of new Set(asList(getValues(row)))) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || collator.compare(String(a.value), String(b.value)));
}

/**
 * Keep rows matching every selected facet. `selected` maps a facet key to the
 * chosen value; an empty or missing choice leaves that facet unfiltered.
 */
export function applyFacetFilters(rows, facets, selected = {}) {
  const active = facets.filter((facet) => selected[facet.key]);
  if (active.length === 0) return rows;
  return rows.filter((row) => active.every((facet) => asList(facet.values(row)).includes(selected[facet.key])));
}

/** "Heavenly / cardinal virtue" → ["Heavenly", "Cardinal"]. */
export function virtueFamilies(family) {
  return String(family ?? '')
    .replace(/\s*virtues?$/i, '')
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1));
}

// ── CSV export ─────────────────────────────────────────────────────────────

// A cell that starts with one of these can be run as a formula by Excel,
// LibreOffice or Google Sheets ("CSV injection"); the full-width forms are
// included because some spreadsheet apps normalize them. Leading whitespace is
// skipped when checking, since some apps trim it first.
const FORMULA_TRIGGER = /^\s*[=+\-@\t\r\uFF1D\uFF0B\uFF0D\uFF20]/;

function csvField(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  let text = Array.isArray(value) ? value.join('; ') : value == null ? '' : String(value);
  // An apostrophe makes the spreadsheet show the cell as plain text.
  if (FORMULA_TRIGGER.test(text)) text = `'${text}`;
  return /[",\r\n]|^\s|\s$/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Rows as CSV text, one column per table column. A column's `csv(row)` wins
 * over its `value(row)`, so cells can export readable text (source labels
 * rather than ids). Lines end in CRLF, as RFC 4180 and Excel expect.
 */
export function toCSV(columns, rows) {
  const lines = [columns.map((column) => csvField(column.label))];
  for (const row of rows) {
    lines.push(columns.map((column) => csvField((column.csv ?? column.value)(row))));
  }
  return lines.map((line) => line.join(',')).join('\r\n') + '\r\n';
}

/** A file name for a table's CSV: "Sacred Moral Atlas – Virtues" → "sacred-moral-atlas-virtues.csv". */
export function csvFileName(name) {
  const slug = String(name)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'table'}.csv`;
}
