import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { csvCell, csvFileName, toCsv } from '../csv.js';

// A minimal RFC 4180 reader, so the tests check what a spreadsheet would
// actually read back rather than our own string formatting.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && text[i + 1] === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else {
      field += ch;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

describe('csv cells', () => {
  it('leaves plain text alone', () => {
    assert.equal(csvCell('Michael'), 'Michael');
    assert.equal(csvCell(''), '');
    assert.equal(csvCell(null), '');
    assert.equal(csvCell(undefined), '');
  });

  it('quotes commas, quotes and line breaks', () => {
    assert.equal(csvCell('Bael, King'), '"Bael, King"');
    assert.equal(csvCell('the "Holy Spirit"'), '"the ""Holy Spirit"""');
    assert.equal(csvCell('line one\nline two'), '"line one\nline two"');
    assert.equal(csvCell('carriage\rreturn'), '"carriage\rreturn"');
  });

  it('keeps leading and trailing spaces by quoting them', () => {
    assert.equal(csvCell(' padded '), '" padded "');
  });

  it('joins list values readably', () => {
    assert.equal(csvCell(['Christian', 'Jewish', 'Islamic']), 'Christian; Jewish; Islamic');
    assert.equal(csvCell(['a', '', null, 'b']), 'a; b');
  });

  it('writes numbers as numbers, including negative years', () => {
    assert.equal(csvCell(-1200), '-1200');
    assert.equal(csvCell(72), '72');
    assert.equal(csvCell(Number.NaN), '');
  });

  it('neutralizes cells a spreadsheet would run as a formula', () => {
    for (const evil of ['=1+1', '+1+1', '-1+1', '@SUM(A1)', '\t=1', '\r=1', '  =HYPERLINK("http://x")', '＝1+1', '＋1', '－1', '＠x']) {
      const cell = csvCell(evil);
      const [[readBack]] = parseCsv(`${cell}\r\n`);
      assert.equal(readBack[0], "'", `not neutralized: ${JSON.stringify(evil)} → ${cell}`);
      assert.equal(readBack.slice(1), evil);
    }
  });

  it('neutralizes formula text inside a list too', () => {
    assert.equal(csvCell(['=cmd|"/c calc"!A1', 'safe']), '"\'=cmd|""/c calc""!A1; safe"');
  });

  it('does not touch text that merely contains formula characters', () => {
    assert.equal(csvCell('Spirit 1 + 2'), 'Spirit 1 + 2');
    assert.equal(csvCell('Marquis — Goetia #7'), 'Marquis — Goetia #7');
    assert.equal(csvCell('e-mail'), 'e-mail');
  });
});

describe('csv documents', () => {
  const columns = [
    { label: 'Name', value: (r) => r.name },
    { label: 'Aliases', value: (r) => r.aliases },
    { label: 'Hidden', csvLabel: 'Notes', value: () => 'shown', csv: (r) => r.note },
  ];
  const rows = [
    { name: 'Māra', aliases: ['Mara', 'Kāmadeva'], note: 'Death, "the killer"' },
    { name: 'ʿIfrīt', aliases: [], note: '=evil()' },
    { name: 'Yōkai', aliases: ['Yokai'], note: 'multi\nline' },
  ];
  const csv = toCsv(columns, rows);

  it('uses readable headings and CRLF line ends', () => {
    assert.ok(csv.startsWith('Name,Aliases,Notes\r\n'));
    assert.ok(csv.endsWith('\r\n'));
  });

  it('round-trips through a CSV reader, Unicode and all', () => {
    assert.deepEqual(parseCsv(csv), [
      ['Name', 'Aliases', 'Notes'],
      ['Māra', 'Mara; Kāmadeva', 'Death, "the killer"'],
      ['ʿIfrīt', '', "'=evil()"],
      ['Yōkai', 'Yokai', 'multi\nline'],
    ]);
  });

  it('preserves diacritics byte-for-byte (no normalization)', () => {
    const nfd = 'Māra';
    assert.ok(toCsv([{ label: 'n', value: (r) => r }], [nfd]).includes(nfd));
  });

  it('writes a header-only document for zero rows', () => {
    assert.equal(toCsv(columns, []), 'Name,Aliases,Notes\r\n');
  });

  it('makes safe ASCII file names', () => {
    assert.equal(csvFileName('Infernal & Mythic Codex'), 'infernal-mythic-codex.csv');
    assert.equal(csvFileName('Yōkai / Oni — table'), 'yokai-oni-table.csv');
    assert.equal(csvFileName(''), 'table.csv');
    assert.equal(csvFileName('../../etc/passwd'), 'etc-passwd.csv');
  });
});
