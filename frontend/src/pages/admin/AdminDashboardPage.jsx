import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Download,
  Plus,
  Send,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { api, downloadCsv } from '../../services/apiClient';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { DepartmentBarChart, StatusDonutChart } from '../../components/charts/SvgCharts';
import { DashboardSkeleton, EmptyState, ErrorState } from '../../components/ui/States';
import { useToast } from '../../components/ui/ToastContext';
import { formatCurrency, formatDate, formatDateTime, formatStatusLabel } from '../../utils/formatters';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [overview, setOverview] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [recentHires, setRecentHires] = useState([]);
  const [statusCounts, setStatusCounts] = useState({});
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, deptRes, empPage, logsRes] = await Promise.all([
        api.get('/api/analytics/overview'),
        api.get('/api/analytics/departments').catch(() => []),
        api.get('/api/employees?page=0&size=50&sort=hireDate,desc').catch(() => ({ content: [] })),
        api.get('/api/admin/audit-logs?page=0&size=5').catch(() => ({ content: [] })),
      ]);

      setOverview(ov);
      setDepartments(Array.isArray(deptRes) ? deptRes : deptRes?.departments || []);

      const allEmps = Array.isArray(empPage) ? empPage : empPage?.content || [];
      if (Array.isArray(ov?.recentHires) && ov.recentHires.length > 0) {
        setRecentHires(ov.recentHires);
      } else {
        setRecentHires(allEmps.slice(0, 5));
      }

      if (ov?.statusBreakdown) {
        setStatusCounts(ov.statusBreakdown);
      } else {
        const counts = {};
        allEmps.forEach((emp) => {
          const s = (emp.status || 'ACTIVE').toUpperCase();
          counts[s] = (counts[s] || 0) + 1;
        });
        setStatusCounts(counts);
      }

      setAuditLogs(Array.isArray(logsRes) ? logsRes.slice(0, 5) : logsRes?.content || []);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleExportCsv = async () => {
    try {
      await downloadCsv('/api/analytics/export/csv', 'empaxis-workforce-report.csv');
      toast.success('Workforce report downloaded.');
    } catch (err) {
      toast.error(err.message || 'Failed to export CSV.');
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const totalEmployees = overview?.totalEmployees ?? 0;
  const activeCount = statusCounts.ACTIVE ?? overview?.activeEmployees ?? totalEmployees;
  const activeRatio = totalEmployees > 0 ? Math.round((activeCount / totalEmployees) * 100) : 100;
  const totalDepartments = overview?.totalDepartments ?? departments.length ?? 0;
  const monthlyPayroll = overview?.totalMonthlyPayroll ?? overview?.monthlyPayroll ?? overview?.totalPayroll ?? 0;
  const averageSalary = overview?.averageSalary ?? 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Organization Overview</h1>
          <p className="page-subtitle">Workforce headcount, payroll summary, and recent operational activity.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={handleExportCsv}>
            <Download size={15} />
            Export CSV
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/admin/notifications')}>
            <Send size={15} />
            Announce
          </button>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/admin/employees')}>
            <Plus size={15} />
            Add employee
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Employees</span>
            <span className="kpi-icon"><Users size={17} /></span>
          </div>
          <div className="kpi-value">{totalEmployees}</div>
          <div className="kpi-meta tabular-nums">{activeRatio}% currently active</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Departments</span>
            <span className="kpi-icon"><Building2 size={17} /></span>
          </div>
          <div className="kpi-value">{totalDepartments}</div>
          <div className="kpi-meta tabular-nums">
            Avg {totalDepartments > 0 ? Math.round(totalEmployees / totalDepartments) : 0} members per unit
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Monthly Payroll</span>
            <span className="kpi-icon"><Wallet size={17} /></span>
          </div>
          <div className="kpi-value">{formatCurrency(monthlyPayroll)}</div>
          <div className="kpi-meta">Total active compensation</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Average Salary</span>
            <span className="kpi-icon"><TrendingUp size={17} /></span>
          </div>
          <div className="kpi-value">{formatCurrency(averageSalary)}</div>
          <div className="kpi-meta">Across all departments</div>
        </div>
      </div>

      <div className="asymmetric-grid" style={{ marginBottom: 16 }}>
        <Card
          title="Department Payroll &amp; Headcount"
          subtitle="Allocation across operational units"
          action={
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('/admin/departments')}>
              Manage
            </button>
          }
        >
          {departments.length === 0 ? (
            <EmptyState title="No departments yet" description="Create departments to organize your workforce." />
          ) : (
            <DepartmentBarChart departments={departments} />
          )}
        </Card>

        <Card title="Employment Status" subtitle="Active vs leave and exited headcount">
          <StatusDonutChart counts={statusCounts} />
        </Card>
      </div>

      <div className="two-col-grid">
        <Card
          title="Recent Hires"
          subtitle="Newest team members"
          noPadding
          action={
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('/admin/employees')}>
              View all
            </button>
          }
        >
          {recentHires.length === 0 ? (
            <EmptyState title="No recent hires" description="New employees will appear here once added." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Hire Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentHires.map((emp) => {
                    const name = emp.fullName || `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
                    return (
                      <tr key={emp.id || emp.employeeCode}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <Avatar name={name} email={emp.email} size={30} />
                            <div>
                              <div style={{ fontWeight: 500 }}>{name}</div>
                              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                                {emp.jobTitle || 'Staff'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>{emp.departmentName || emp.department?.name || '—'}</td>
                        <td className="tabular-nums">{formatDate(emp.hireDate)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card
          title="Recent Audit Logs"
          subtitle="Latest administrative and security events"
          noPadding
          action={
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('/admin/audit-logs')}>
              Full log
            </button>
          }
        >
          {auditLogs.length === 0 ? (
            <EmptyState title="No audit events recorded" description="Administrative changes will be logged automatically." />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Actor</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td>
                        <Badge status={log.action?.includes('DELETE') ? 'TERMINATED' : 'ACTIVE'}>
                          {formatStatusLabel(log.action)}
                        </Badge>
                      </td>
                      <td>{log.actorEmail || log.performedBy || 'System'}</td>
                      <td className="tabular-nums">{formatDateTime(log.createdAt || log.timestamp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
