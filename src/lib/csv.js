// CSV export for the reference tables. Pure and DOM-free except
// downloadCsv(), so node:test covers the escaping directly.
//
// Output follows RFC 4180 (comma-separated, CRLF line ends, fields with a
// comma, quote or line break wrapped in double quotes, quotes doubled) and is
// written with a UTF-8 byte-order mark so Excel keeps Māra, Yōkai and ʿIfrīt
// intact instead of guessing a legacy code page.

// A cell that starts with one of these can be read as a formula by Excel,
// LibreOffice or Google Sheets ("CSV injection"). Full-width forms are
// included because some spreadsheet apps normalize them to ASCII. Leading
// whitespace is skipped when checking, since some apps trim it first.
const FORMULA_TRIGGER = /^\s*[=+\-@\t\r\uFF1D\uFF0B\uFF0D\uFF20]/;
const NEEDS_QUOTES = /[",\r\n]|^\s|\s$/;

/** Join list values readably; drop empty entries. */
function flatten(value) {
  if (Array.isArray(value)) {
    return value
      .map(flatten)
      .filter((v) => v !== '')
      .join('; ');
  }
  if (value == null || value === false) return '';
  return String(value);
}

/**
 * One CSV field. Numbers are written as-is (so -1200 stays a number); any
 * text that a spreadsheet could evaluate is prefixed with an apostrophe,
 * which spreadsheets display as plain text.
 */
export function csvCell(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  let text = flatten(value);
  if (FORMULA_TRIGGER.test(text)) text = `'${text}`;
  return NEEDS_QUOTES.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Build a CSV document. Each column is `{ label, value(row) }`; a column may
 * give `csvLabel` / `csv(row)` to export something other than what it shows.
 */
export function toCsv(columns, rows) {
  const header = columns.map((c) => csvCell(c.csvLabel ?? c.label)).join(',');
  const body = rows.map((row) => columns.map((c) => csvCell((c.csv ?? c.value)(row))).join(','));
  return `${[header, ...body].join('\r\n')}\r\n`;
}

/** "Infernal & Mythic Codex" → "infernal-mythic-codex.csv" (ASCII, safe on every OS). */
export function csvFileName(name) {
  const slug = String(name ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return `${slug || 'table'}.csv`;
}

/** Save a CSV document in the browser. Nothing leaves the device. */
export function downloadCsv(fileName, csv) {
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoke after the click has been handled, or some browsers cancel it.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
