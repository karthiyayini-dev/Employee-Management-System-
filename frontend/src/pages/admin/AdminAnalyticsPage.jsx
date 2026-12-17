import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Download, TrendingUp, Wallet } from 'lucide-react';
import { api, downloadCsv } from '../../services/apiClient';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { DepartmentBarChart, SalaryRangeBandSvg } from '../../components/charts/SvgCharts';
import { DashboardSkeleton, ErrorState } from '../../components/ui/States';
import { useToast } from '../../components/ui/ToastContext';
import { formatCurrency } from '../../utils/formatters';

export function AdminAnalyticsPage() {
  const toast = useToast();
  const [salaryStats, setSalaryStats] = useState(null);
  const [deptStats, setDeptStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [salary, depts] = await Promise.all([
        api.get('/api/analytics/salary'),
        api.get('/api/analytics/departments'),
      ]);
      setSalaryStats(salary);
      setDeptStats(Array.isArray(depts) ? depts : depts?.departments || []);
    } catch (err) {
      setError(err.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await downloadCsv('/api/analytics/export/csv', 'empaxis-payroll-analytics.csv');
      toast.success('CSV report exported.');
    } catch (err) {
      toast.error(err.message || 'Unable to export CSV.');
    } finally {
      setExporting(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadAnalytics} />;

  const totalPayroll = salaryStats?.totalPayroll ?? salaryStats?.totalMonthlyPayroll ?? 0;
  const averageSalary = salaryStats?.averageSalary ?? 0;
  const minSalary = salaryStats?.minSalary ?? salaryStats?.minimumSalary ?? 0;
  const maxSalary = salaryStats?.maxSalary ?? salaryStats?.maximumSalary ?? 0;
  const spread = Math.max(0, Number(maxSalary) - Number(minSalary));

  const columns = [
    {
      key: 'departmentName',
      label: 'Department',
      render: (row) => <span style={{ fontWeight: 600 }}>{row.departmentName || row.name}</span>,
    },
    {
      key: 'employeeCount',
      label: 'Headcount',
      numeric: true,
      render: (row) => row.employeeCount ?? row.headcount ?? 0,
    },
    {
      key: 'averageSalary',
      label: 'Average Salary',
      numeric: true,
      render: (row) => formatCurrency(row.averageSalary),
    },
    {
      key: 'totalPayroll',
      label: 'Total Payroll',
      numeric: true,
      render: (row) => formatCurrency(row.totalPayroll),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics &amp; Reports</h1>
          <p className="page-subtitle">Organization compensation distribution, department benchmarks, and CSV export.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={handleExport} disabled={exporting}>
            <Download size={15} />
            {exporting ? 'Exporting...' : 'Export CSV report'}
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Payroll</span>
            <span className="kpi-icon"><Wallet size={17} /></span>
          </div>
          <div className="kpi-value">{formatCurrency(totalPayroll)}</div>
          <div className="kpi-meta tabular-nums">Across {deptStats.length} departments</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Average Salary</span>
            <span className="kpi-icon"><TrendingUp size={17} /></span>
          </div>
          <div className="kpi-value">{formatCurrency(averageSalary)}</div>
          <div className="kpi-meta tabular-nums">Spread: {formatCurrency(spread)}</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Minimum Salary</span>
            <span className="kpi-icon"><ArrowDownRight size={17} /></span>
          </div>
          <div className="kpi-value">{formatCurrency(minSalary)}</div>
          <div className="kpi-meta">Lowest active band</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Maximum Salary</span>
            <span className="kpi-icon"><ArrowUpRight size={17} /></span>
          </div>
          <div className="kpi-value">{formatCurrency(maxSalary)}</div>
          <div className="kpi-meta">Highest active band</div>
        </div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <Card title="Salary Range Band" subtitle="Minimum, organization average, and maximum compensation spread">
          <SalaryRangeBandSvg min={minSalary} avg={averageSalary} max={maxSalary} />
        </Card>
      </div>

      {deptStats.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <Card title="Payroll Distribution by Department" subtitle="Visual comparison of unit payroll">
            <DepartmentBarChart departments={deptStats} />
          </Card>
        </div>
      )}

      <Card title="Department Compensation Comparison" subtitle="Headcount and payroll allocation across units" noPadding>
        <DataTable
          columns={columns}
          data={deptStats}
          rowKey={(row) => row.departmentId || row.id || row.departmentName || row.name}
          emptyTitle="No department analytics available"
          emptyDescription="Add departments and employees to view compensation comparisons."
        />
      </Card>
    </div>
  );
}
