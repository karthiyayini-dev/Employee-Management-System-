import React, { useCallback, useEffect, useState } from 'react';
import { Printer, Save } from 'lucide-react';
import { api } from '../../services/apiClient';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { DashboardSkeleton, ErrorState } from '../../components/ui/States';
import { useToast } from '../../components/ui/ToastContext';
import { formatDate, formatStatusLabel } from '../../utils/formatters';

export function EmployeeProfilePage() {
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const me = await api.get('/api/employee/me');
      setProfile(me);
      setPhone(me.phone || '');
      setAddress(me.address || '');
      setEmergencyContact(me.emergencyContact || '');
    } catch (err) {
      setError(err.message || 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.put('/api/employee/me', {
        phone: phone.trim(),
        address: address.trim(),
        emergencyContact: emergencyContact.trim(),
      });
      setProfile(updated || { ...profile, phone, address, emergencyContact });
      toast.success('Contact details saved.');
    } catch (err) {
      toast.error(err.message || 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadProfile} />;

  const fullName = profile?.fullName || `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim();
  const deptName = profile?.departmentName || profile?.department?.name || '—';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">Review your employment record and keep your contact details current.</p>
        </div>
        <div className="page-actions no-print">
          <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
            <Printer size={15} />
            Print summary
          </button>
        </div>
      </div>

      {/* Digital Employee ID Card */}
      <div className="emp-id-card" style={{ marginBottom: 20 }}>
        <div className="emp-id-banner">
          <span style={{ fontWeight: 600, fontSize: 14 }}>Digital Employee ID</span>
          <span className="tabular-nums" style={{ fontSize: 13, color: '#CBD5E1', fontWeight: 600 }}>
            {profile?.employeeCode || `EMP-${profile?.id || '0000'}`}
          </span>
        </div>
        <div className="emp-id-body">
          <Avatar name={fullName} email={profile?.email} size={52} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 17, fontWeight: 700 }}>{fullName}</div>
            <div style={{ fontSize: 13.5, color: 'var(--color-text-secondary)' }}>
              {profile?.jobTitle || 'Team Member'} · {deptName}
            </div>
          </div>
          <Badge status={profile?.status}>{formatStatusLabel(profile?.status)}</Badge>
        </div>
      </div>

      <div className="two-col-grid">
        <Card title="Employment Record" subtitle="Managed by HR Administration">
          <div className="form-grid">
            <div>
              <div className="kpi-label">Work email</div>
              <div style={{ marginTop: 2 }}>{profile?.email}</div>
            </div>
            <div>
              <div className="kpi-label">Employee code</div>
              <div className="tabular-nums" style={{ marginTop: 2 }}>{profile?.employeeCode || '—'}</div>
            </div>
            <div>
              <div className="kpi-label">Department</div>
              <div style={{ marginTop: 2 }}>{deptName}</div>
            </div>
            <div>
              <div className="kpi-label">Job title</div>
              <div style={{ marginTop: 2 }}>{profile?.jobTitle || '—'}</div>
            </div>
            <div>
              <div className="kpi-label">Hire date</div>
              <div className="tabular-nums" style={{ marginTop: 2 }}>{formatDate(profile?.hireDate)}</div>
            </div>
          </div>
        </Card>

        <Card title="Contact Information" subtitle="Self-service editable fields">
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-field">
              <label className="form-label" htmlFor="emp-phone">Phone number</label>
              <input
                id="emp-phone"
                className="form-input"
                placeholder="+1 (555) 000-0000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="emp-address">Residential address</label>
              <textarea
                id="emp-address"
                className="form-textarea"
                placeholder="Street, City, State, Postal Code"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="emp-emergency">Emergency contact</label>
              <input
                id="emp-emergency"
                className="form-input"
                placeholder="Name and phone number"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
              />
            </div>

            <div className="no-print">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={15} />
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
