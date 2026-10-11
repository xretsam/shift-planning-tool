import { useTranslation } from 'react-i18next';
import type { ReactNode } from 'react';

interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  emptyMessage?: string;
  loading?: boolean;
}

export function DataTable<T>({ caption, columns, rows, rowKey,
  emptyMessage, loading = false }: DataTableProps<T>) {
  const { t } = useTranslation();
  return <div className="table-container" tabIndex={0} role="region" aria-label={caption} aria-busy={loading}>
    <table className="data-table">
      <caption className="sr-only">{caption}</caption>
      <thead><tr>{columns.map(column => <th key={column.key} scope="col">{column.header}</th>)}</tr></thead>
      <tbody>{loading || rows.length === 0
        ? <tr><td colSpan={columns.length} className="table-message">{loading ? t("common.loadingRecords") : emptyMessage ?? t("common.noRecordsToDisplay")}</td></tr>
        : rows.map(row => <tr key={rowKey(row)}>{columns.map(column =>
          <td key={column.key}>{column.cell(row)}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}
