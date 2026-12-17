import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Building2, Calendar, Eye, EyeOff, User, Wallet } from 'lucide-react';
import { api } from '../../services/apiClient';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { TenureProgressBar } from '../../components/charts/SvgCharts';
import { DashboardSkeleton, EmptyState, ErrorState } from '../../components/ui/States';
import { formatCurrency, formatDate, formatDateTime, formatStatusLabel } from '../../utils/formatters';

export function EmployeeDashboardPage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showSalary, setShowSalary] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [me, notifs] = await Promise.all([
        api.get('/api/employee/me'),
        api.get('/api/employee/me/notifications').catch(() => []),
      ]);
      setProfile(me);
      setNotifications(Array.isArray(notifs) ? notifs : notifs?.content || []);
    } catch (err) {
      setError(err.message || 'Failed to load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const unreadCount = notifications.filter((n) => !(n.read ?? n.isRead)).length;
  const fullName = profile?.fullName || `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim() || 'Employee';
  const deptName = profile?.departmentName || profile?.department?.name || 'Organization';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {profile?.firstName || fullName}</h1>
          <p className="page-subtitle">
            {profile?.jobTitle || 'Team Member'} · {deptName}
          </p>
        </div>
        <div className="page-actions no-print">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/employee/profile')}>
            <User size={15} />
            Update profile
          </button>
        </div>
      </div>

      {/* Digital Employee ID Card */}
      <div className="emp-id-card" style={{ marginBottom: 20 }}>
        <div className="emp-id-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="brand-badge" style={{ width: 26, height: 26, fontSize: 12 }}>E</span>
            <span style={{ fontWeight: 600, fontSize: 14 }}>Empaxis Employee ID</span>
          </div>
          <span className="tabular-nums" style={{ fontSize: 13, color: '#CBD5E1', fontWeight: 600 }}>
            {profile?.employeeCode || `EMP-${profile?.id || '0000'}`}
          </span>
        </div>
        <div className="emp-id-body">
          <Avatar name={fullName} email={profile?.email} size={56} />
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 17, fontWeight: 700 }}>{fullName}</div>
            <div style={{ fontSize: 13.5, color: 'var(--color-text-secondary)' }}>
              {profile?.jobTitle || 'Team Member'} · {deptName}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
            <div>
              <div className="kpi-label">Hire date</div>
              <div className="tabular-nums" style={{ fontWeight: 600, fontSize: 13.5 }}>
                {formatDate(profile?.hireDate)}
              </div>
            </div>
            <div>
              <div className="kpi-label">Status</div>
              <div style={{ marginTop: 2 }}>
                <Badge status={profile?.status || 'ACTIVE'}>
                  {formatStatusLabel(profile?.status || 'ACTIVE')}
                </Badge>
              </div>
            </div>
          </div>
        </div>
        {profile?.hireDate && (
          <div style={{ padding: '0 20px 18px' }}>
            <TenureProgressBar hireDate={profile.hireDate} />
          </div>
        )}
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Department</span>
            <span className="kpi-icon"><Building2 size={17} /></span>
          </div>
          <div className="kpi-value" style={{ fontSize: 20 }}>{deptName}</div>
          <div className="kpi-meta">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: 0, height: 'auto', color: 'var(--color-primary)' }}
              onClick={() => navigate('/employee/department')}
            >
              View teammates
            </button>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Compensation</span>
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              style={{ width: 30, height: 30 }}
              onClick={() => setShowSalary((s) => !s)}
              aria-label={showSalary ? 'Hide salary' : 'Show salary'}
              title={showSalary ? 'Hide salary' : 'Show salary'}
            >
              {showSalary ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <div className="kpi-value tabular-nums">
            {showSalary ? formatCurrency(profile?.salary) : '••••••'}
          </div>
          <div className="kpi-meta">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: 0, height: 'auto', color: 'var(--color-primary)' }}
              onClick={() => navigate('/employee/salary')}
            >
              View breakdown
            </button>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Hire Date</span>
            <span className="kpi-icon"><Calendar size={17} /></span>
          </div>
          <div className="kpi-value" style={{ fontSize: 20 }}>{formatDate(profile?.hireDate)}</div>
          <div className="kpi-meta">Active tenure</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Unread Notices</span>
            <span className="kpi-icon"><Wallet size={17} /></span>
          </div>
          <div className="kpi-value">{unreadCount}</div>
          <div className="kpi-meta">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: 0, height: 'auto', color: 'var(--color-primary)' }}
              onClick={() => navigate('/employee/notifications')}
            >
              Open inbox
            </button>
          </div>
        </div>
      </div>

      <Card
        title="Recent Notifications"
        subtitle="Announcements and updates addressed to you"
        noPadding
        action={
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('/employee/notifications')}>
            View all
          </button>
        }
      >
        {notifications.length === 0 ? (
          <EmptyState title="All caught up" description="You have no notifications at this time." />
        ) : (
          <div>
            {notifications.slice(0, 5).map((n) => {
              const isRead = Boolean(n.read ?? n.isRead);
              return (
                <div
                  key={n.id}
                  style={{
                    padding: '14px 20px',
                    borderBottom: '1px solid var(--color-border)',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 12,
                    backgroundColor: isRead ? 'transparent' : 'var(--color-primary-soft)',
                  }}
                >
                  <Bell size={16} style={{ color: 'var(--color-primary)', marginTop: 3, flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 600 }}>{n.title}</span>
                      {!isRead && <Badge status="UNREAD">Unread</Badge>}
                    </div>
                    <p style={{ fontSize: 13.5, color: 'var(--color-text-secondary)', marginTop: 3 }}>
                      {n.message}
                    </p>
                    <div style={{ fontSize: 12, color: 'var(--color-text-tertiary)', marginTop: 4 }}>
                      {formatDateTime(n.createdAt)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
