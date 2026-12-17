import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { Badge } from '../../components/ui/Badge';
import { formatDateTime, formatStatusLabel } from '../../utils/formatters';

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 0, size: 15, totalPages: 0, totalElements: 0 });
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/api/admin/audit-logs?page=${page}&size=15`);
      const content = Array.isArray(res) ? res : res?.content || [];
      setLogs(content);
      setPagination({
        page: res?.number ?? res?.page ?? page,
        size: res?.size ?? 15,
        totalPages: res?.totalPages ?? 1,
        totalElements: res?.totalElements ?? content.length,
      });
    } catch (err) {
      setError(err.message || 'Failed to load audit logs.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const columns = [
    {
      key: 'action',
      label: 'Action',
      render: (row) => (
        <Badge status={row.action?.includes('DELETE') ? 'TERMINATED' : 'ACTIVE'}>
          {formatStatusLabel(row.action)}
        </Badge>
      ),
    },
    {
      key: 'entityType',
      label: 'Target',
      render: (row) => `${row.entityType || 'Record'} ${row.entityId ? `#${row.entityId}` : ''}`,
    },
    {
      key: 'details',
      label: 'Details',
      render: (row) => row.details || row.description || '—',
    },
    {
      key: 'actorEmail',
      label: 'Actor',
      render: (row) => row.actorEmail || row.performedBy || 'System',
    },
    {
      key: 'createdAt',
      label: 'Timestamp',
      numeric: true,
      render: (row) => formatDateTime(row.createdAt || row.timestamp),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Audit Logs</h1>
          <p className="page-subtitle">Immutable trail of authentication, employee, and department changes.</p>
        </div>
      </div>

      <Card noPadding>
        <DataTable
          columns={columns}
          data={logs}
          loading={loading}
          error={error}
          onRetry={loadLogs}
          pagination={pagination}
          onPageChange={setPage}
          emptyTitle="No audit entries"
          emptyDescription="System activity will appear here as actions occur."
        />
      </Card>
    </div>
  );
}
