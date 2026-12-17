import React from 'react';
import { AlertCircle, Inbox } from 'lucide-react';

export function LoadingState({ message = 'Loading records...' }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p className="state-desc">{message}</p>
    </div>
  );
}

export function TableSkeleton({ rows = 5, columns = 5 }) {
  return (
    <div style={{ padding: '12px 16px' }} role="status" aria-label="Loading table">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div
          key={rIdx}
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            gap: 14,
            padding: '12px 0',
            borderBottom: rIdx < rows - 1 ? '1px solid var(--color-border)' : 'none',
          }}
        >
          {Array.from({ length: columns }).map((__, cIdx) => (
            <div
              key={cIdx}
              className="skeleton"
              style={{ height: 14, width: cIdx === 0 ? '85%' : '65%' }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading workspace">
      <div style={{ marginBottom: 20 }}>
        <div className="skeleton" style={{ height: 24, width: 220, marginBottom: 8 }} />
        <div className="skeleton" style={{ height: 14, width: 320 }} />
      </div>
      <div className="kpi-grid">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="kpi-card">
            <div className="skeleton" style={{ height: 13, width: 90, marginBottom: 14 }} />
            <div className="skeleton" style={{ height: 26, width: 110, marginBottom: 8 }} />
            <div className="skeleton" style={{ height: 12, width: 130 }} />
          </div>
        ))}
      </div>
      <div className="card">
        <TableSkeleton rows={4} columns={4} />
      </div>
    </div>
  );
}

export function ErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <div className="state-box" role="alert">
      <div className="state-icon" style={{ color: 'var(--color-danger)', backgroundColor: 'var(--color-danger-bg)' }}>
        <AlertCircle size={20} />
      </div>
      <h3 className="state-title">{title}</h3>
      {message && <p className="state-desc">{message}</p>}
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title = 'No records found', description, action }) {
  return (
    <div className="state-box">
      <svg
        width="88"
        height="64"
        viewBox="0 0 88 64"
        fill="none"
        aria-hidden="true"
        style={{ marginBottom: 4 }}
      >
        <rect x="10" y="10" width="68" height="44" rx="8" fill="#F9FAFB" stroke="#E5E7EB" strokeWidth="1.5" />
        <rect x="20" y="21" width="32" height="5" rx="2.5" fill="#CBD5E1" />
        <rect x="20" y="31" width="48" height="4" rx="2" fill="#E5E7EB" />
        <rect x="20" y="39" width="36" height="4" rx="2" fill="#E5E7EB" />
        <circle cx="65" cy="23" r="4" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
      </svg>
      <h3 className="state-title">{title}</h3>
      {description && <p className="state-desc">{description}</p>}
      {action && <div style={{ marginTop: 4 }}>{action}</div>}
    </div>
  );
}
