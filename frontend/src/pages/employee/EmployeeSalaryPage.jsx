import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Eye, EyeOff, Printer, Wallet } from 'lucide-react';
import { api } from '../../services/apiClient';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { SalaryBreakdownSvg } from '../../components/charts/SvgCharts';
import { DashboardSkeleton, ErrorState } from '../../components/ui/States';
import { formatCurrency, formatDate, formatStatusLabel } from '../../utils/formatters';

export function EmployeeSalaryPage() {
  const [salaryInfo, setSalaryInfo] = useState(null);
  const [showSalary, setShowSalary] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSalary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/employee/me/salary');
      setSalaryInfo(res);
    } catch (err) {
      setError(err.message || 'Failed to load salary information.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSalary();
  }, [loadSalary]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadSalary} />;

  const baseSalary = Number(salaryInfo?.salary ?? salaryInfo?.baseSalary ?? 0);
  const monthlyEstimate = salaryInfo?.monthlySalary ?? (baseSalary ? baseSalary / 12 : 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Salary</h1>
          <p className="page-subtitle">Your current compensation record as maintained by HR.</p>
        </div>
        <div className="page-actions no-print">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowSalary((s) => !s)}
          >
            {showSalary ? <EyeOff size={15} /> : <Eye size={15} />}
            {showSalary ? 'Hide amounts' : 'Show amounts'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
            <Printer size={15} />
            Print summary
          </button>
        </div>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Annual Base Compensation</span>
            <span className="kpi-icon"><Wallet size={17} /></span>
          </div>
          <div className="kpi-value tabular-nums">
            {showSalary ? formatCurrency(baseSalary) : '••••••'}
          </div>
          <div className="kpi-meta">Gross annual rate (USD)</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Estimated Monthly Gross</span>
            <span className="kpi-icon"><Calendar size={17} /></span>
          </div>
          <div className="kpi-value tabular-nums">
            {showSalary ? formatCurrency(monthlyEstimate) : '••••••'}
          </div>
          <div className="kpi-meta">Before statutory deductions</div>
        </div>
      </div>

      {showSalary && (
        <div style={{ marginBottom: 16 }}>
          <Card title="Annual vs Monthly Breakdown" subtitle="Visual proportion of your gross compensation">
            <SalaryBreakdownSvg annual={baseSalary} monthly={monthlyEstimate} />
          </Card>
        </div>
      )}

      <Card title="Compensation Details" subtitle="Read-only payroll profile">
        <div className="form-grid">
          <div>
            <div className="kpi-label">Employee</div>
            <div style={{ fontWeight: 600, marginTop: 2 }}>
              {salaryInfo?.fullName || salaryInfo?.employeeName || '—'}
            </div>
          </div>
          <div>
            <div className="kpi-label">Status</div>
            <div style={{ marginTop: 4 }}>
              <Badge status={salaryInfo?.status || 'ACTIVE'}>
                {formatStatusLabel(salaryInfo?.status || 'ACTIVE')}
              </Badge>
            </div>
          </div>
          <div>
            <div className="kpi-label">Department</div>
            <div style={{ marginTop: 2 }}>{salaryInfo?.departmentName || '—'}</div>
          </div>
          <div>
            <div className="kpi-label">Job title</div>
            <div style={{ marginTop: 2 }}>{salaryInfo?.jobTitle || '—'}</div>
          </div>
          <div>
            <div className="kpi-label">Effective / Hire date</div>
            <div className="tabular-nums" style={{ marginTop: 2 }}>
              {formatDate(salaryInfo?.effectiveDate || salaryInfo?.hireDate)}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
