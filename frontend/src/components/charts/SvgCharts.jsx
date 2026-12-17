import React, { useState } from 'react';
import { formatCurrency } from '../../utils/formatters';

export function DepartmentBarChart({ departments = [] }) {
  const [hovered, setHovered] = useState(null);

  if (!departments.length) return null;

  const maxPayroll = Math.max(
    1,
    ...departments.map((d) => Number(d.totalPayroll ?? d.averageSalary ?? d.employeeCount ?? 0))
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {departments.map((dept, idx) => {
        const name = dept.departmentName || dept.name || 'Unit';
        const count = dept.employeeCount ?? dept.headcount ?? 0;
        const payroll = Number(dept.totalPayroll ?? dept.averageSalary ?? 0);
        const pct = Math.max(4, Math.round((payroll / maxPayroll) * 100));
        const isHovered = hovered === idx;

        return (
          <div
            key={dept.departmentId || dept.id || name}
            onMouseEnter={() => setHovered(idx)}
            onMouseLeave={() => setHovered(null)}
            style={{
              padding: '6px 8px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: isHovered ? 'var(--color-surface-subtle)' : 'transparent',
              transition: 'background-color 0.12s ease',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
              <span style={{ fontWeight: 600, color: 'var(--color-text)' }}>{name}</span>
              <span className="tabular-nums" style={{ color: 'var(--color-text-secondary)' }}>
                {count} {count === 1 ? 'member' : 'members'} · {formatCurrency(payroll)}
              </span>
            </div>
            <svg width="100%" height="10" role="img" aria-label={`${name} payroll ${formatCurrency(payroll)}`}>
              <rect x="0" y="0" width="100%" height="10" rx="5" fill="#E5E7EB" />
              <rect
                x="0"
                y="0"
                width={`${pct}%`}
                height="10"
                rx="5"
                fill={isHovered ? '#1D4ED8' : '#2563EB'}
              />
            </svg>
          </div>
        );
      })}
    </div>
  );
}

const STATUS_COLORS = {
  ACTIVE: '#16A34A',
  ON_LEAVE: '#F59E0B',
  TERMINATED: '#DC2626',
  INACTIVE: '#9CA3AF',
};

const STATUS_LABELS = {
  ACTIVE: 'Active',
  ON_LEAVE: 'On Leave',
  TERMINATED: 'Terminated',
  INACTIVE: 'Inactive',
};

export function StatusDonutChart({ counts = {} }) {
  const [hoveredKey, setHoveredKey] = useState(null);

  const entries = Object.entries(counts).filter(([, val]) => Number(val) > 0);
  const total = entries.reduce((sum, [, val]) => sum + Number(val), 0);

  if (total === 0) {
    return (
      <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
        No employment status breakdown available.
      </p>
    );
  }

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: 136, height: 136, flexShrink: 0 }}>
        <svg width="136" height="136" viewBox="0 0 136 136" role="img" aria-label="Employment status breakdown">
          <circle cx="68" cy="68" r={radius} fill="none" stroke="#E5E7EB" strokeWidth="16" />
          {entries.map(([key, rawVal]) => {
            const val = Number(rawVal);
            const dash = (val / total) * circumference;
            const offset = -cumulative;
            cumulative += dash;
            const color = STATUS_COLORS[key] || '#6B7280';

            return (
              <circle
                key={key}
                cx="68"
                cy="68"
                r={radius}
                fill="none"
                stroke={color}
                strokeWidth={hoveredKey === key ? 19 : 16}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                transform="rotate(-90 68 68)"
                style={{ cursor: 'pointer', transition: 'stroke-width 0.12s ease' }}
                onMouseEnter={() => setHoveredKey(key)}
                onMouseLeave={() => setHoveredKey(null)}
              />
            );
          })}
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <span className="tabular-nums" style={{ fontSize: 20, fontWeight: 700, color: 'var(--color-text)' }}>
            {hoveredKey ? counts[hoveredKey] : total}
          </span>
          <span style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>
            {hoveredKey ? STATUS_LABELS[hoveredKey] || hoveredKey : 'Total'}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 160 }}>
        {entries.map(([key, val]) => {
          const pct = Math.round((Number(val) / total) * 100);
          return (
            <div
              key={key}
              onMouseEnter={() => setHoveredKey(key)}
              onMouseLeave={() => setHoveredKey(null)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 13,
                padding: '3px 6px',
                borderRadius: 4,
                backgroundColor: hoveredKey === key ? 'var(--color-surface-subtle)' : 'transparent',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    backgroundColor: STATUS_COLORS[key] || '#6B7280',
                  }}
                />
                {STATUS_LABELS[key] || key}
              </span>
              <span className="tabular-nums" style={{ fontWeight: 600 }}>
                {val} <span style={{ color: 'var(--color-text-secondary)', fontWeight: 400 }}>({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SalaryRangeBandSvg({ min = 0, avg = 0, max = 0 }) {
  const minVal = Number(min) || 0;
  const avgVal = Number(avg) || 0;
  const maxVal = Math.max(Number(max) || 0, minVal);
  const range = maxVal - minVal;
  const rawPct = range > 0 ? ((avgVal - minVal) / range) * 100 : 50;
  const avgPct = Math.min(98, Math.max(2, Math.round(rawPct * 10) / 10));
  const labelPct = Math.min(88, Math.max(12, avgPct));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 6 }}>
      {/* Floating Average Callout */}
      <div style={{ position: 'relative', height: 22 }}>
        <div
          style={{
            position: 'absolute',
            left: `${labelPct}%`,
            transform: 'translateX(-50%)',
            whiteSpace: 'nowrap',
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--color-primary)',
            backgroundColor: 'var(--color-primary-soft)',
            border: '1px solid #BFDBFE',
            borderRadius: 999,
            padding: '1px 10px',
          }}
        >
          <span className="tabular-nums">Avg {formatCurrency(avgVal)}</span>
        </div>
      </div>

      {/* Responsive CSS Track + Perfect Circular Markers */}
      <div
        role="img"
        aria-label={`Salary range from ${formatCurrency(minVal)} to ${formatCurrency(maxVal)}, average ${formatCurrency(avgVal)}`}
        style={{ position: 'relative', height: 24, display: 'flex', alignItems: 'center' }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: 8,
            borderRadius: 999,
            backgroundColor: '#E5E7EB',
          }}
        >
          {/* Filled span from Min to Average */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${avgPct}%`,
              borderRadius: 999,
              backgroundColor: '#BFDBFE',
            }}
          />

          {/* Subtle Quartile Tick Marks */}
          {[25, 50, 75].map((tick) => (
            <span
              key={tick}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: `${tick}%`,
                top: -3,
                width: 1,
                height: 14,
                backgroundColor: '#CBD5E1',
                transform: 'translateX(-50%)',
              }}
            />
          ))}

          {/* Min Marker */}
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              top: '50%',
              width: 14,
              height: 14,
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              border: '2.5px solid #6B7280',
              transform: 'translate(-50%, -50%)',
            }}
          />

          {/* Average Marker */}
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: `${avgPct}%`,
              top: '50%',
              width: 16,
              height: 16,
              borderRadius: '50%',
              backgroundColor: '#2563EB',
              border: '2.5px solid #FFFFFF',
              boxShadow: '0 0 0 1.5px #2563EB',
              transform: 'translate(-50%, -50%)',
              zIndex: 2,
            }}
          />

          {/* Max Marker */}
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: '100%',
              top: '50%',
              width: 14,
              height: 14,
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              border: '2.5px solid #14213D',
              transform: 'translate(-50%, -50%)',
            }}
          />
        </div>
      </div>

      {/* Min / Max Footer Labels */}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div className="kpi-label">Minimum</div>
          <div className="tabular-nums" style={{ fontWeight: 700, fontSize: 15 }}>{formatCurrency(minVal)}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="kpi-label">Maximum</div>
          <div className="tabular-nums" style={{ fontWeight: 700, fontSize: 15 }}>{formatCurrency(maxVal)}</div>
        </div>
      </div>
    </div>
  );
}

export function SalaryBreakdownSvg({ annual = 0, monthly = 0 }) {
  const annualVal = Number(annual) || 0;
  const monthlyVal = Number(monthly) || (annualVal ? annualVal / 12 : 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
          <span style={{ fontWeight: 600 }}>Annual Base Compensation</span>
          <span className="tabular-nums" style={{ fontWeight: 700 }}>{formatCurrency(annualVal)}</span>
        </div>
        <svg width="100%" height="12" role="img" aria-label="Annual base compensation bar">
          <rect x="0" y="0" width="100%" height="12" rx="6" fill="#2563EB" />
        </svg>
      </div>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
          <span style={{ fontWeight: 500, color: 'var(--color-text-secondary)' }}>Monthly Gross Equivalent (1/12)</span>
          <span className="tabular-nums" style={{ fontWeight: 600 }}>{formatCurrency(monthlyVal)}</span>
        </div>
        <svg width="100%" height="12" role="img" aria-label="Monthly gross equivalent bar">
          <rect x="0" y="0" width="100%" height="12" rx="6" fill="#E5E7EB" />
          <rect x="0" y="0" width="8.33%" height="12" rx="6" fill="#14213D" />
        </svg>
      </div>
    </div>
  );
}

export function TenureProgressBar({ hireDate }) {
  if (!hireDate) return null;
  const start = new Date(hireDate);
  if (Number.isNaN(start.getTime())) return null;

  const now = new Date();
  const diffMs = Math.max(0, now.getTime() - start.getTime());
  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const years = Math.floor(totalDays / 365);
  const months = Math.floor((totalDays % 365) / 30);
  const cyclePct = Math.min(100, Math.max(4, Math.round(((totalDays % 365) / 365) * 100)));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
        <span style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>
          Tenure: <strong style={{ color: 'var(--color-text)' }}>{years}y {months}m</strong>
        </span>
        <span className="tabular-nums" style={{ color: 'var(--color-text-secondary)' }}>
          {cyclePct}% to next anniversary
        </span>
      </div>
      <div style={{ height: 7, backgroundColor: 'var(--color-bg)', borderRadius: 999, overflow: 'hidden', border: '1px solid var(--color-border)' }}>
        <div
          style={{
            width: `${cyclePct}%`,
            height: '100%',
            backgroundColor: 'var(--color-success)',
            borderRadius: 999,
          }}
        />
      </div>
    </div>
  );
}
