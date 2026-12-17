import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Users } from 'lucide-react';
import { api } from '../../services/apiClient';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { Badge } from '../../components/ui/Badge';
import { ErrorState, LoadingState } from '../../components/ui/States';
import { formatStatusLabel } from '../../utils/formatters';

export function EmployeeDepartmentPage() {
  const [dept, setDept] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDepartment = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/employee/me/department');
      setDept(res);
    } catch (err) {
      setError(err.message || 'Failed to load department details.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDepartment();
  }, [loadDepartment]);

  if (loading) return <LoadingState message="Loading department information..." />;
  if (error) return <ErrorState message={error} onRetry={loadDepartment} />;

  const teammates = dept?.employees || dept?.members || [];

  const columns = [
    {
      key: 'name',
      label: 'Team Member',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>
            {row.fullName || `${row.firstName || ''} ${row.lastName || ''}`.trim()}
          </div>
          <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>{row.email}</div>
        </div>
      ),
    },
    { key: 'jobTitle', label: 'Role / Title', render: (row) => row.jobTitle || '—' },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <Badge status={row.status || 'ACTIVE'}>{formatStatusLabel(row.status || 'ACTIVE')}</Badge>,
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Department</h1>
          <p className="page-subtitle">Your assigned organizational unit and team roster.</p>
        </div>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Department</span>
            <span className="kpi-icon"><Building2 size={17} /></span>
          </div>
          <div className="kpi-value" style={{ fontSize: 22 }}>{dept?.name || dept?.departmentName || '—'}</div>
          <div className="kpi-meta">Code: {dept?.code || '—'}</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Team Size</span>
            <span className="kpi-icon"><Users size={17} /></span>
          </div>
          <div className="kpi-value">{dept?.employeeCount ?? teammates.length}</div>
          <div className="kpi-meta">{dept?.description || 'Active department members'}</div>
        </div>
      </div>

      <Card title="Department Roster" subtitle="Colleagues in your unit" noPadding>
        <DataTable
          columns={columns}
          data={teammates}
          rowKey={(row) => row.id || row.email}
          emptyTitle="No teammates listed"
          emptyDescription="Other members assigned to your department will appear here."
        />
      </Card>
    </div>
  );
}
