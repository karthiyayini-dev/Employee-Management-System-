import React from 'react';

export function Card({ title, subtitle, action, children, className = '', noPadding = false }) {
  return (
    <section className={`card ${className}`.trim()}>
      {(title || action) && (
        <div className="card-header">
          <div>
            {title && <h2 className="section-title">{title}</h2>}
            {subtitle && <p className="page-subtitle" style={{ marginTop: 2, fontSize: 12.5 }}>{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      <div className={noPadding ? '' : 'card-body'}>{children}</div>
    </section>
  );
}
