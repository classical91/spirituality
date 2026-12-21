// Tables, filters and the card/table switch for the Sacred Moral Atlas. The
// Infernal Codex uses DataTable for its directory view too.
import { useMemo, useState } from "react";
import { csvFileName, facetOptions, nextSort, sortRows, toCSV } from "../lib/moralAtlas";
import { EmptyResults } from "./ui";

const joinList = (value) => (Array.isArray(value) ? value.join(", ") : value);

const SORT_GLYPH = { asc: "↑", desc: "↓" };

const SMALL_BUTTON =
  "inline-flex items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.05] px-3.5 py-1.5 text-xs font-bold text-[#d8ceff] transition hover:border-violet-300/40 hover:bg-white/10";

function downloadCSV(name, columns, rows) {
  // The byte-order mark makes Excel read the file as UTF-8 (en dashes, accents).
  const blob = new Blob(["﻿", toCSV(columns, rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = csvFileName(name);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * A sortable reference table. On narrow screens each row becomes a stacked
 * card with its column labels, so wide tables never need sideways scrolling.
 *
 * Columns: { key, label, value(row), render?(row), csv?(row), primary?,
 * className?, wide?, sortable? }. `value` feeds sorting, CSV and the cell text;
 * `render` overrides the cell's markup. `onRowClick` makes rows open their
 * entry; the primary cell is then a real button, so the table works from the
 * keyboard. `exportName` adds a "Download CSV" button for the rows as sorted.
 */
export function DataTable({ caption, columns, rows, rowKey, onRowClick, exportName, emptyMessage }) {
  const [sort, setSort] = useState(null);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const column = columns.find((c) => c.key === sort.key);
    return column ? sortRows(rows, column.value, sort.direction) : rows;
  }, [rows, columns, sort]);

  if (rows.length === 0) return <EmptyResults>{emptyMessage}</EmptyResults>;

  const sortedColumn = sort && columns.find((c) => c.key === sort.key);
  const cell = (column, row) => (column.render ? column.render(row) : joinList(column.value(row)));
  const primaryCell = (column, row) =>
    onRowClick ? (
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onRowClick(row);
        }}
        className="text-left font-bold text-white underline decoration-violet-300/30 underline-offset-4 hover:decoration-violet-300"
      >
        {cell(column, row)}
      </button>
    ) : (
      <span className="font-bold text-white">{cell(column, row)}</span>
    );
  const primary = columns.find((c) => c.primary) || columns[0];

  return (
    <div>
      {/* Phones see cards, with no column headers to click, so sorting is a
          menu there. Wide screens sort from the headers. */}
      <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
        <label className="mr-auto flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#7a7096] md:hidden">
          Sort
          <select
            value={sort ? `${sort.key}:${sort.direction}` : ""}
            onChange={(event) => {
              const [key, direction] = event.target.value.split(":");
              setSort(key ? { key, direction } : null);
            }}
            className="rounded-full border border-white/[0.14] bg-white/[0.05] px-3 py-1.5 text-xs font-bold normal-case tracking-normal text-[#d8ceff] [&>option]:bg-[#0c0e18]"
          >
            <option value="">Original order</option>
            {columns
              .filter((c) => c.sortable !== false)
              .flatMap((c) => [
                <option key={`${c.key}:asc`} value={`${c.key}:asc`}>{c.label}, ascending</option>,
                <option key={`${c.key}:desc`} value={`${c.key}:desc`}>{c.label}, descending</option>,
              ])}
          </select>
        </label>
        {exportName && (
          <button type="button" className={SMALL_BUTTON} onClick={() => downloadCSV(exportName, columns, sorted)}>
            <span aria-hidden="true">⤓</span> Download CSV
          </button>
        )}
      </div>

      <div className="hidden overflow-x-auto rounded-3xl border border-white/10 md:block">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">
            {caption}
            {sortedColumn ? `, sorted by ${sortedColumn.label} (${sort.direction === "asc" ? "ascending" : "descending"})` : ""}
          </caption>
          <thead>
            <tr className="border-b border-white/10 bg-white/10 text-xs font-bold uppercase tracking-[0.16em] text-slate-300">
              {columns.map((column) => {
                const active = sort?.key === column.key;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
                    className="p-0 font-bold"
                  >
                    {column.sortable === false ? (
                      <span className="block p-4">{column.label}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSort((current) => nextSort(current, column.key))}
                        className={`flex w-full items-center gap-1.5 p-4 text-left uppercase tracking-[0.16em] transition hover:text-white ${active ? "text-white" : ""}`}
                      >
                        {column.label}
                        <span aria-hidden="true" className={active ? "text-violet-300" : "text-white/20"}>
                          {active ? SORT_GLYPH[sort.direction] : "↕"}
                        </span>
                      </button>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`border-b border-white/10 bg-white/[0.03] align-top last:border-b-0 ${onRowClick ? "cursor-pointer transition hover:bg-white/[0.07]" : ""}`}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`p-4 text-sm leading-6 text-slate-300 ${column.wide ? "min-w-[16rem]" : ""} ${column.className || ""}`}
                  >
                    {column === primary ? primaryCell(column, row) : cell(column, row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="grid gap-3 md:hidden" aria-label={caption}>
        {sorted.map((row) => (
          <li key={rowKey(row)} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-base">{primaryCell(primary, row)}</div>
            <dl className="mt-3 grid gap-2">
              {columns
                .filter((c) => c !== primary)
                .map((column) => {
                  const content = cell(column, row);
                  if (content == null || content === "" || (Array.isArray(content) && content.length === 0)) return null;
                  return (
                    <div key={column.key}>
                      <dt className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-[#7a7096]">{column.label}</dt>
                      <dd className={`text-sm leading-6 text-slate-300 ${column.className || ""}`}>{content}</dd>
                    </div>
                  );
                })}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ViewToggle({ view, onChange }) {
  return (
    <div role="group" aria-label="Display as" className="inline-flex shrink-0 self-start rounded-full border border-white/[0.14] bg-white/[0.04] p-1 sm:self-auto">
      {[
        { id: "cards", label: "Cards", icon: "▦" },
        { id: "table", label: "Table", icon: "☰" },
      ].map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={view === option.id}
          onClick={() => onChange(option.id)}
          className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            view === option.id ? "bg-violet-300/20 text-white" : "text-[#a89ec4] hover:text-white"
          }`}
        >
          <span aria-hidden="true">{option.icon}</span>
          {option.label}
        </button>
      ))}
    </div>
  );
}

const FILTER_SELECT =
  "w-full rounded-xl border border-white/[0.14] bg-[#0c0e18] px-3 py-2 text-sm text-[#f1eeff] outline-none focus:border-violet-300/50";

/**
 * Drop-down filters for a section. Each facet is { key, label, values(row),
 * format?(value) }; a facet with fewer than two values among `rows` is hidden.
 * `rows` are the rows before filtering (after search), so the counts show
 * what each choice would leave.
 */
export function FilterBar({ facets, rows, selected, onChange, onClear, shownCount }) {
  const usable = facets
    .map((facet) => ({ ...facet, options: facetOptions(rows, facet.values) }))
    .filter((facet) => facet.options.length > 1 || selected[facet.key]);
  if (usable.length === 0) return null;
  const anySelected = usable.some((facet) => selected[facet.key]);

  return (
    <div role="group" aria-label="Filters" className="mb-6 rounded-3xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex flex-wrap items-end gap-3">
        {usable.map((facet) => (
          <label key={facet.key} className="flex min-w-[11rem] flex-1 flex-col gap-1.5 sm:flex-none">
            <span className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-[#a89ec4]">{facet.label}</span>
            <select
              value={selected[facet.key] ?? ""}
              onChange={(event) => onChange(facet.key, event.target.value)}
              className={FILTER_SELECT}
            >
              <option value="">All</option>
              {facet.options.map(({ value, count }) => (
                <option key={value} value={value}>
                  {(facet.format ? facet.format(value) : value) + ` (${count})`}
                </option>
              ))}
            </select>
          </label>
        ))}
        <div className="flex items-center gap-3 pb-1.5">
          <span aria-live="polite" className="text-xs text-[#a89ec4]">
            Showing {shownCount} of {rows.length}
          </span>
          {anySelected && (
            <button type="button" className={SMALL_BUTTON} onClick={onClear}>
              Clear filters
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
