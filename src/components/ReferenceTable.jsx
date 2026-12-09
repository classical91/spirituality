import { Fragment, useId } from 'react';
import { useSortedRows } from '../hooks/useSortedRows';
import CsvExportButton from './CsvExportButton';
import './ReferenceTable.css';

// A sortable reference table for the Demonology Atlas and the Infernal Codex
// (the Sacred Moral Atlas's Tailwind sections use their own DataTable).
//
// Wide screens get a real <table> with sortable column headers (aria-sort);
// phones get one labelled card per row plus a "Sort by" menu, so nothing has
// to scroll sideways. Columns are
//   { key, label, value(row), render?(row), primary?, sortable?, sortValue?,
//     exportOnly?, export? }
// `value` feeds sorting, the cell text and CSV; `render` overrides the
// markup only. With `renderDetail`, the primary cell becomes a disclosure
// button that opens that row's detail beneath it (controlled by the parent
// through `expandedKey` / `onToggleRow`, so a deep link can open a row).

const GLYPH = { asc: '▲', desc: '▼' };

const asText = (value) => (Array.isArray(value) ? value.filter(Boolean).join(', ') : value);

export default function ReferenceTable({
  caption,
  columns,
  rows,
  rowKey,
  rowDomId,
  expandedKey,
  onToggleRow,
  renderDetail,
  exportName,
  emptyMessage = 'No rows match.',
  note,
}) {
  const shown = columns.filter((c) => !c.exportOnly);
  const [sorted, sort, onSort, setSort] = useSortedRows(rows, shown);
  const uid = useId();
  const primary = shown.find((c) => c.primary) || shown[0];
  const sortable = shown.filter((c) => c.sortable !== false);
  const sortLabel = sort ? shown.find((c) => c.key === sort.key)?.label : null;

  const content = (column, row) => (column.render ? column.render(row) : asText(column.value(row)));

  const primaryCell = (row, where) => {
    if (!renderDetail) return <span className="rt-primary">{content(primary, row)}</span>;
    const key = rowKey(row);
    const open = expandedKey === key;
    return (
      <button
        type="button"
        className="rt-primary rt-primary-btn"
        aria-expanded={open}
        aria-controls={open ? `${uid}-${where}-${key}` : undefined}
        onClick={() => onToggleRow(key)}
      >
        {content(primary, row)}
      </button>
    );
  };

  return (
    <div className="rt">
      <div className="rt-toolbar">
        <span className="rt-count" aria-live="polite">
          {rows.length} {rows.length === 1 ? 'row' : 'rows'}
          {sortLabel ? ` · sorted by ${sortLabel} (${sort.direction === 'asc' ? 'ascending' : 'descending'})` : ''}
        </span>
        <label className="rt-mobile-sort">
          <span>Sort</span>
          <select
            value={sort ? `${sort.key}:${sort.direction}` : ''}
            onChange={(e) => {
              const [key, direction] = e.target.value.split(':');
              setSort(key ? { key, direction } : null);
            }}
          >
            <option value="">Original order</option>
            {sortable.flatMap((c) => [
              <option key={`${c.key}:asc`} value={`${c.key}:asc`}>{c.label}, ascending</option>,
              <option key={`${c.key}:desc`} value={`${c.key}:desc`}>{c.label}, descending</option>,
            ])}
          </select>
        </label>
        {exportName && <CsvExportButton name={exportName} columns={columns} rows={sorted} className="rt-export" />}
      </div>
      {note && <p className="rt-note">{note}</p>}

      {rows.length === 0 ? (
        <p className="rt-empty" role="status">{emptyMessage}</p>
      ) : (
        <>
          <div className="rt-wide">
            <table className="rt-table">
              <caption className="rt-sr">
                {caption}
                {sortLabel ? `, sorted by ${sortLabel} (${sort.direction === 'asc' ? 'ascending' : 'descending'})` : ''}
              </caption>
              <thead>
                <tr>
                  {shown.map((c) => {
                    const active = sort?.key === c.key;
                    return (
                      <th
                        key={c.key}
                        scope="col"
                        className={c.className}
                        aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
                      >
                        {c.sortable === false ? (
                          <span className="rt-th-label">{c.label}</span>
                        ) : (
                          <button type="button" className={`rt-sort ${active ? 'active' : ''}`} onClick={() => onSort(c.key)}>
                            {c.label}
                            <span className="rt-sort-arrow" aria-hidden="true">{active ? GLYPH[sort.direction] : '↕'}</span>
                          </button>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {sorted.map((row) => {
                  const key = rowKey(row);
                  const open = Boolean(renderDetail) && expandedKey === key;
                  return (
                    <Fragment key={key}>
                      <tr id={rowDomId?.(row)} className={open ? 'rt-row-open' : undefined}>
                        {shown.map((c) => (
                          <td key={c.key} className={c.className}>
                            {c === primary ? primaryCell(row, 't') : content(c, row)}
                          </td>
                        ))}
                      </tr>
                      {open && (
                        <tr className="rt-detail-row">
                          <td colSpan={shown.length} id={`${uid}-t-${key}`}>{renderDetail(row)}</td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="rt-cards" aria-label={caption}>
            {sorted.map((row) => {
              const key = rowKey(row);
              const open = Boolean(renderDetail) && expandedKey === key;
              return (
                <li key={key} id={rowDomId ? `${rowDomId(row)}-m` : undefined} className="rt-card">
                  <div className="rt-card-head">{primaryCell(row, 'm')}</div>
                  <dl className="rt-card-fields">
                    {shown
                      .filter((c) => c !== primary)
                      .map((c) => {
                        const value = content(c, row);
                        if (value == null || value === '') return null;
                        return (
                          <div key={c.key} className="rt-card-field">
                            <dt>{c.label}</dt>
                            <dd>{value}</dd>
                          </div>
                        );
                      })}
                  </dl>
                  {open && (
                    <div className="rt-card-detail" id={`${uid}-m-${key}`}>{renderDetail(row)}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

