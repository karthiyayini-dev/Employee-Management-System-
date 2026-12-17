import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { api } from '../../services/apiClient';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { useToast } from '../../components/ui/ToastContext';
import { formatDateTime } from '../../utils/formatters';

export function EmployeeNotificationsPage() {
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/employee/me/notifications');
      setNotifications(Array.isArray(res) ? res : res?.content || []);
    } catch (err) {
      setError(err.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await api.put(`/api/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true, isRead: true } : n))
      );
      toast.success('Notification marked as read.');
    } catch (err) {
      toast.error(err.message || 'Unable to update notification.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">Organization announcements and personal updates.</p>
        </div>
      </div>

      <Card noPadding>
        {loading ? (
          <LoadingState message="Loading notifications..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadNotifications} />
        ) : notifications.length === 0 ? (
          <EmptyState title="No notifications" description="You are all caught up." />
        ) : (
          <div>
            {notifications.map((n) => {
              const isRead = Boolean(n.read ?? n.isRead);
              return (
                <div
                  key={n.id}
                  style={{
                    padding: '16px 20px',
                    borderBottom: '1px solid var(--color-border)',
                    backgroundColor: isRead ? 'transparent' : 'var(--color-primary-soft)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', gap: 12 }}>
                    <Bell size={17} style={{ color: 'var(--color-primary)', marginTop: 2, flexShrink: 0 }} />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 600 }}>{n.title}</span>
                        <Badge status={isRead ? 'READ' : 'UNREAD'} dot={!isRead}>
                          {isRead ? 'Read' : 'Unread'}
                        </Badge>
                      </div>
                      <p style={{ fontSize: 13.5, color: 'var(--color-text-secondary)', marginTop: 4 }}>
                        {n.message}
                      </p>
                      <div style={{ fontSize: 12, color: 'var(--color-text-tertiary)', marginTop: 6 }}>
                        {formatDateTime(n.createdAt)}
                      </div>
                    </div>
                  </div>

                  {!isRead && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleMarkRead(n.id)}
                    >
                      <Check size={14} />
                      Mark read
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
