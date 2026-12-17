import React from 'react';

const STATUS_MAP = {
  ACTIVE: 'success',
  READ: 'neutral',
  UNREAD: 'primary',
  ON_LEAVE: 'warning',
  INACTIVE: 'neutral',
  TERMINATED: 'danger',
  ROLE_ADMIN: 'primary',
  ROLE_EMPLOYEE: 'neutral',
  ADMIN: 'primary',
  EMPLOYEE: 'neutral',
};

export function Badge({ children, variant, status, dot = true }) {
  const resolved = variant || STATUS_MAP[String(status || '').toUpperCase()] || 'neutral';
  return (
    <span className={`badge badge-${resolved}`}>
      {dot && <span className="badge-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}
