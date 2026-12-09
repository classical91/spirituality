import { csvFileName, downloadCsv, toCsv } from '../lib/csv';

/**
 * Exports exactly the rows a table is showing — already filtered and in the
 * current sort order — with its visible column headings plus any
 * `exportOnly` columns. Styling comes from the host atlas via `className`.
 */
export default function CsvExportButton({ name, columns, rows, className }) {
  const count = rows.length;
  const exportColumns = columns.filter((c) => c.export !== false);
  return (
    <button
      type="button"
      className={className}
      disabled={count === 0}
      aria-label={`Export ${count} ${count === 1 ? 'row' : 'rows'} of ${name} as CSV`}
      onClick={() => downloadCsv(csvFileName(name), toCsv(exportColumns, rows))}
    >
      <span aria-hidden="true">⤓</span> CSV
    </button>
  );
}
