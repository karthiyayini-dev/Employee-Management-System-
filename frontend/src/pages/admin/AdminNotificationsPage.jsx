import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Check, Send } from 'lucide-react';
import { api } from '../../services/apiClient';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { useToast } from '../../components/ui/ToastContext';
import { formatDateTime } from '../../utils/formatters';

export function AdminNotificationsPage() {
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [recipientUserId, setRecipientUserId] = useState('');
  const [sending, setSending] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [notifRes, empRes] = await Promise.all([
        api.get('/api/notifications'),
        api.get('/api/employees?page=0&size=100').catch(() => ({ content: [] })),
      ]);
      setNotifications(Array.isArray(notifRes) ? notifRes : notifRes?.content || []);
      setEmployees(Array.isArray(empRes) ? empRes : empRes?.content || []);
    } catch (err) {
      setError(err.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSending(true);
    try {
      const payload = {
        title: title.trim(),
        message: message.trim(),
        recipientUserId: recipientUserId ? Number(recipientUserId) : null,
      };
      await api.post('/api/admin/notifications', payload);
      toast.success(recipientUserId ? 'Notification sent to employee.' : 'Broadcast announcement sent.');
      setTitle('');
      setMessage('');
      setRecipientUserId('');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to send notification.');
    } finally {
      setSending(false);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await api.put(`/api/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true, isRead: true } : n))
      );
      toast.success('Marked as read.');
    } catch (err) {
      toast.error(err.message || 'Could not update notification.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">Send organization-wide announcements or targeted employee notices.</p>
        </div>
      </div>

      <div className="asymmetric-grid">
        <Card title="Inbox" subtitle="Your recent notifications" noPadding>
          {loading ? (
            <LoadingState />
          ) : error ? (
            <ErrorState message={error} onRetry={loadData} />
          ) : notifications.length === 0 ? (
            <EmptyState title="No notifications" description="Announcements and system alerts will appear here." />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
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
                      gap: 12,
                      alignItems: 'flex-start',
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

        <Card title="Send Notification" subtitle="Broadcast to all or select one recipient">
          <form onSubmit={handleSend} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-field">
              <label className="form-label">Recipient</label>
              <select
                className="form-select"
                value={recipientUserId}
                onChange={(e) => setRecipientUserId(e.target.value)}
              >
                <option value="">All employees (Broadcast)</option>
                {employees.map((emp) => (
                  <option key={emp.userId || emp.id} value={emp.userId || emp.id}>
                    {emp.fullName || `${emp.firstName} ${emp.lastName}`} ({emp.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label">Title</label>
              <input
                className="form-input"
                placeholder="e.g. Q2 Policy Update"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label">Message</label>
              <textarea
                className="form-textarea"
                placeholder="Write a clear, actionable notice..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={sending}>
              <Send size={15} />
              {sending ? 'Sending...' : 'Send notification'}
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}
