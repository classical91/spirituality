import { useMemo, useState } from 'react';
import { nextSort, sortRows } from '../lib/moralAtlas.js';

/**
 * Column sorting for a reference table. Returns
 * `[sortedRows, sort, onSort(key), setSort(sort | null)]`, where header
 * clicks cycle asc → desc → original order (see nextSort). Rows arrive
 * already filtered, so sorting and filtering compose.
 */
export function useSortedRows(rows, columns) {
  const [sort, setSort] = useState(null);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const column = columns.find((c) => c.key === sort.key);
    return column ? sortRows(rows, column.sortValue ?? column.value, sort.direction) : rows;
  }, [rows, columns, sort]);
  const onSort = (key) => setSort((prev) => nextSort(prev, key));
  return [sorted, sort, onSort, setSort];
}
