import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { api } from '../../services/apiClient';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { DashboardSkeleton, EmptyState, ErrorState } from '../../components/ui/States';
import { useToast } from '../../components/ui/ToastContext';
import { formatCurrency, formatStatusLabel } from '../../utils/formatters';

export function AdminDepartmentsPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | 'view' | 'delete'
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', description: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadDepartments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/departments');
      setDepartments(Array.isArray(res) ? res : res?.content || []);
    } catch (err) {
      setError(err.message || 'Failed to load departments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  useEffect(() => {
    if (searchParams.get('action') === 'add') {
      setForm({ name: '', code: '', description: '' });
      setSelected(null);
      setFormError('');
      setModalMode('add');
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const openAdd = () => {
    setForm({ name: '', code: '', description: '' });
    setSelected(null);
    setFormError('');
    setModalMode('add');
  };

  const openEdit = (dept) => {
    setSelected(dept);
    setForm({
      name: dept.name || '',
      code: dept.code || '',
      description: dept.description || '',
    });
    setFormError('');
    setModalMode('edit');
  };

  const openView = async (dept) => {
    setSelected(dept);
    setDetail(dept);
    setModalMode('view');
    try {
      const res = await api.get(`/api/departments/${dept.id}`);
      setDetail(res);
    } catch {
      // Fallback to row
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      code: form.code.trim(),
      description: form.description.trim(),
    };
    try {
      if (modalMode === 'add') {
        await api.post('/api/departments', payload);
        toast.success('Department created.');
      } else {
        await api.put(`/api/departments/${selected.id}`, payload);
        toast.success('Department updated.');
      }
      setModalMode(null);
      loadDepartments();
    } catch (err) {
      setFormError(err.message || 'Unable to save department.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setSaving(true);
    setFormError('');
    try {
      await api.delete(`/api/departments/${selected.id}`);
      toast.success('Department deleted.');
      setModalMode(null);
      loadDepartments();
    } catch (err) {
      setFormError(err.message || 'Cannot delete department while employees are assigned.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadDepartments} />;

  const totalHeadcount = Math.max(
    1,
    departments.reduce((sum, d) => sum + (d.employeeCount ?? d.headcount ?? 0), 0)
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Departments</h1>
          <p className="page-subtitle">Organize teams, track headcount share, and manage department units.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <Plus size={15} />
            Add department
          </button>
        </div>
      </div>

      {departments.length === 0 ? (
        <Card>
          <EmptyState
            title="No departments configured"
            description="Create your first department to assign employees."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openAdd}>
                Add department
              </button>
            }
          />
        </Card>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: 18,
          }}
        >
          {departments.map((dept) => {
            const count = dept.employeeCount ?? dept.headcount ?? 0;
            const sharePct = Math.round((count / totalHeadcount) * 100);
            return (
              <section key={dept.id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="kpi-icon"><Building2 size={17} /></span>
                      <div>
                        <h2 className="section-title">{dept.name}</h2>
                        <span className="tabular-nums" style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                          Code: {dept.code || '—'}
                        </span>
                      </div>
                    </div>
                    <Badge variant="neutral">
                      Avg {formatCurrency(dept.averageSalary ?? dept.totalPayroll)}
                    </Badge>
                  </div>

                  {dept.description && (
                    <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>{dept.description}</p>
                  )}

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 5 }}>
                      <span style={{ color: 'var(--color-text-secondary)' }}>Headcount share</span>
                      <span className="tabular-nums" style={{ fontWeight: 600 }}>
                        {count} {count === 1 ? 'employee' : 'employees'} ({sharePct}%)
                      </span>
                    </div>
                    <div style={{ height: 7, backgroundColor: 'var(--color-bg)', borderRadius: 999, overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${Math.max(4, sharePct)}%`,
                          height: '100%',
                          backgroundColor: 'var(--color-primary)',
                          borderRadius: 999,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    padding: '12px 24px',
                    borderTop: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-surface-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => openView(dept)}>
                    <Users size={14} />
                    View employees
                  </button>
                  <div style={{ display: 'inline-flex', gap: 4 }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      title="Edit department"
                      onClick={() => openEdit(dept)}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      title="Delete department"
                      style={{ color: 'var(--color-danger)' }}
                      onClick={() => {
                        setSelected(dept);
                        setFormError('');
                        setModalMode('delete');
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Modal
        open={modalMode === 'add' || modalMode === 'edit'}
        onClose={() => setModalMode(null)}
        title={modalMode === 'add' ? 'Add department' : 'Edit department'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalMode(null)}>
              Cancel
            </button>
            <button type="submit" form="dept-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : modalMode === 'add' ? 'Create department' : 'Save changes'}
            </button>
          </>
        }
      >
        {formError && (
          <div
            role="alert"
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--color-danger-bg)',
              border: '1px solid var(--color-danger-border)',
              color: 'var(--color-danger)',
              fontSize: 13,
              marginBottom: 14,
            }}
          >
            {formError}
          </div>
        )}
        <form id="dept-form" onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-field">
            <label className="form-label">Department name</label>
            <input
              className="form-input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Department code</label>
            <input
              className="form-input"
              placeholder="e.g. ENG, HR, FIN"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={modalMode === 'view'}
        onClose={() => setModalMode(null)}
        title={detail?.name || 'Department details'}
        size="lg"
        footer={
          <button type="button" className="btn btn-secondary" onClick={() => setModalMode(null)}>
            Close
          </button>
        }
      >
        {detail && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
              <div>
                <div className="kpi-label">Code</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>{detail.code || '—'}</div>
              </div>
              <div>
                <div className="kpi-label">Headcount</div>
                <div className="tabular-nums" style={{ fontWeight: 600, marginTop: 2 }}>
                  {detail.employeeCount ?? detail.employees?.length ?? 0}
                </div>
              </div>
              <div>
                <div className="kpi-label">Average Salary</div>
                <div className="tabular-nums" style={{ fontWeight: 600, marginTop: 2 }}>
                  {formatCurrency(detail.averageSalary)}
                </div>
              </div>
            </div>

            {detail.description && (
              <p style={{ fontSize: 13.5, color: 'var(--color-text-secondary)' }}>{detail.description}</p>
            )}

            <div>
              <h3 className="section-title" style={{ marginBottom: 10 }}>Assigned employees</h3>
              {Array.isArray(detail.employees) && detail.employees.length > 0 ? (
                <div className="table-wrap" style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Title</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.employees.map((emp) => (
                        <tr key={emp.id}>
                          <td style={{ fontWeight: 500 }}>
                            {emp.fullName || `${emp.firstName || ''} ${emp.lastName || ''}`.trim()}
                          </td>
                          <td>{emp.jobTitle || '—'}</td>
                          <td><Badge status={emp.status}>{formatStatusLabel(emp.status)}</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>No employees currently assigned.</p>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={modalMode === 'delete'}
        onClose={() => setModalMode(null)}
        title="Delete department"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalMode(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={saving}>
              {saving ? 'Deleting...' : 'Delete department'}
            </button>
          </>
        }
      >
        {formError && (
          <div
            role="alert"
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--color-danger-bg)',
              border: '1px solid var(--color-danger-border)',
              color: 'var(--color-danger)',
              fontSize: 13,
              marginBottom: 14,
            }}
          >
            {formError}
          </div>
        )}
        <p style={{ color: 'var(--color-text-secondary)' }}>
          Delete <strong style={{ color: 'var(--color-text)' }}>{selected?.name}</strong>? Departments with
          assigned employees cannot be deleted until all members are reassigned.
        </p>
      </Modal>
    </div>
  );
}
