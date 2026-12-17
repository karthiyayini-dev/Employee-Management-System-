import React from 'react';
import { ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { EmptyState, ErrorState, TableSkeleton } from './States';

export function DataTable({
  columns,
  data = [],
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'No matching records',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  emptyAction,
  sortBy,
  sortDir,
  onSort,
  pagination,
  onPageChange,
  onRowClick,
  rowKey = (row) => row.id,
}) {
  if (loading) return <TableSkeleton rows={6} columns={Math.min(columns.length, 6)} />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (!data || data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  return (
    <>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col) => {
                const isSortable = Boolean(col.sortable && onSort);
                const active = sortBy === col.key;
                return (
                  <th
                    key={col.key}
                    className={isSortable ? 'sortable' : ''}
                    style={col.align ? { textAlign: col.align } : undefined}
                    onClick={isSortable ? () => onSort(col.key) : undefined}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      {col.label}
                      {isSortable && (
                        <ArrowUpDown
                          size={13}
                          style={{ opacity: active ? 1 : 0.4, color: active ? 'var(--color-primary)' : 'inherit' }}
                        />
                      )}
                      {active && (
                        <span style={{ fontSize: 11, color: 'var(--color-primary)' }}>
                          {sortDir === 'asc' ? '↑' : '↓'}
                        </span>
                      )}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr
                key={rowKey(row)}
                className={onRowClick ? 'row-clickable' : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={col.numeric ? 'tabular-nums' : ''}
                    style={col.align ? { textAlign: col.align } : undefined}
                  >
                    {col.render ? col.render(row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 0 && (
        <div className="pagination-bar">
          <span className="tabular-nums">
            Showing page {pagination.page + 1} of {pagination.totalPages} ({pagination.totalElements} total)
          </span>
          <div className="pagination-controls">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={pagination.page <= 0}
              onClick={() => onPageChange?.(pagination.page - 1)}
            >
              <ChevronLeft size={14} />
              Previous
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={pagination.page + 1 >= pagination.totalPages}
              onClick={() => onPageChange?.(pagination.page + 1)}
            >
              Next
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
