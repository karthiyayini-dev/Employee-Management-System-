import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, LayoutGrid, List, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../../services/apiClient';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { Badge } from '../../components/ui/Badge';
import { Drawer } from '../../components/ui/Drawer';
import { Modal } from '../../components/ui/Modal';
import { TenureProgressBar } from '../../components/charts/SvgCharts';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/States';
import { useToast } from '../../components/ui/ToastContext';
import { formatCurrency, formatDate, formatStatusLabel } from '../../utils/formatters';

const INITIAL_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  employeeCode: '',
  jobTitle: '',
  departmentId: '',
  salary: '',
  hireDate: '',
  status: 'ACTIVE',
  phone: '',
  address: '',
  emergencyContact: '',
};

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'ON_LEAVE', label: 'On Leave' },
  { value: 'TERMINATED', label: 'Terminated' },
];

export function AdminEmployeesPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ page: 0, size: 10, totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [viewMode, setViewMode] = useState('table'); // 'table' | 'grid'
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('lastName');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(0);

  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | 'view' | 'delete'
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadDepartments = useCallback(async () => {
    try {
      const res = await api.get('/api/departments');
      setDepartments(Array.isArray(res) ? res : res?.content || []);
    } catch {
      // Non-fatal
    }
  }, []);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        size: '10',
        sort: `${sortBy},${sortDir}`,
      });
      if (search.trim()) params.set('search', search.trim());
      if (departmentFilter) params.set('departmentId', departmentFilter);
      if (statusFilter) params.set('status', statusFilter);

      const res = await api.get(`/api/employees?${params.toString()}`);
      const content = Array.isArray(res) ? res : res?.content || [];
      setEmployees(content);
      setPagination({
        page: res?.number ?? res?.page ?? page,
        size: res?.size ?? 10,
        totalPages: res?.totalPages ?? 1,
        totalElements: res?.totalElements ?? content.length,
      });
    } catch (err) {
      setError(err.message || 'Failed to load employees.');
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, sortDir, search, departmentFilter, statusFilter]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) {
      setSearch(q);
      setPage(0);
    }
    if (searchParams.get('action') === 'add') {
      setForm({
        ...INITIAL_FORM,
        departmentId: departments[0]?.id ? String(departments[0].id) : '',
        hireDate: new Date().toISOString().slice(0, 10),
      });
      setSelected(null);
      setFormError('');
      setModalMode('add');
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, departments]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadEmployees();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadEmployees]);

  const handleSort = (key) => {
    if (sortBy === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortDir('asc');
    }
    setPage(0);
  };

  const openAddModal = () => {
    setForm({
      ...INITIAL_FORM,
      departmentId: departments[0]?.id ? String(departments[0].id) : '',
      hireDate: new Date().toISOString().slice(0, 10),
    });
    setSelected(null);
    setFormError('');
    setModalMode('add');
  };

  const openEditModal = (emp) => {
    setSelected(emp);
    setForm({
      firstName: emp.firstName || '',
      lastName: emp.lastName || '',
      email: emp.email || '',
      password: '',
      employeeCode: emp.employeeCode || '',
      jobTitle: emp.jobTitle || '',
      departmentId: emp.departmentId ? String(emp.departmentId) : String(emp.department?.id || ''),
      salary: emp.salary ?? '',
      hireDate: emp.hireDate ? String(emp.hireDate).slice(0, 10) : '',
      status: emp.status || 'ACTIVE',
      phone: emp.phone || '',
      address: emp.address || '',
      emergencyContact: emp.emergencyContact || '',
    });
    setFormError('');
    setModalMode('edit');
  };

  const openViewDrawer = async (emp) => {
    setSelected(emp);
    setModalMode('view');
    try {
      const detail = await api.get(`/api/employees/${emp.id}`);
      setSelected(detail);
    } catch {
      // Fallback to row data
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    const payload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      employeeCode: form.employeeCode.trim() || undefined,
      jobTitle: form.jobTitle.trim(),
      departmentId: form.departmentId ? Number(form.departmentId) : null,
      salary: Number(form.salary),
      hireDate: form.hireDate,
      status: form.status,
      phone: form.phone.trim(),
      address: form.address.trim(),
      emergencyContact: form.emergencyContact.trim(),
    };

    if (modalMode === 'add') {
      payload.password = form.password;
    }

    try {
      if (modalMode === 'add') {
        await api.post('/api/employees', payload);
        toast.success('Employee created.');
      } else {
        await api.put(`/api/employees/${selected.id}`, payload);
        toast.success('Employee details updated.');
      }
      setModalMode(null);
      loadEmployees();
    } catch (err) {
      setFormError(err.message || 'Unable to save employee.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await api.delete(`/api/employees/${selected.id}`);
      toast.success('Employee removed.');
      setModalMode(null);
      loadEmployees();
    } catch (err) {
      toast.error(err.message || 'Unable to delete employee.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'lastName',
      label: 'Employee',
      sortable: true,
      render: (row) => {
        const name = row.fullName || `${row.firstName || ''} ${row.lastName || ''}`.trim();
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <Avatar name={name} email={row.email} size={34} />
            <div>
              <div style={{ fontWeight: 600 }}>{name}</div>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                {row.email}{' '}
                {row.employeeCode ? <span className="tabular-nums">· {row.employeeCode}</span> : null}
              </div>
            </div>
          </div>
        );
      },
    },
    { key: 'jobTitle', label: 'Role / Title', sortable: true },
    {
      key: 'departmentName',
      label: 'Department',
      render: (row) => row.departmentName || row.department?.name || '—',
    },
    {
      key: 'salary',
      label: 'Salary',
      sortable: true,
      numeric: true,
      render: (row) => formatCurrency(row.salary),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => <Badge status={row.status}>{formatStatusLabel(row.status)}</Badge>,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div
          style={{ display: 'inline-flex', gap: 4 }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            title="View details"
            aria-label={`View ${row.firstName}`}
            onClick={() => openViewDrawer(row)}
          >
            <Eye size={15} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            title="Edit employee"
            aria-label={`Edit ${row.firstName}`}
            onClick={() => openEditModal(row)}
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            title="Delete employee"
            aria-label={`Delete ${row.firstName}`}
            style={{ color: 'var(--color-danger)' }}
            onClick={() => {
              setSelected(row);
              setModalMode('delete');
            }}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  const selectedName = selected
    ? selected.fullName || `${selected.firstName || ''} ${selected.lastName || ''}`.trim()
    : '';

  const numericSalary = Number(form.salary) || 0;
  const previousSalary = modalMode === 'edit' ? Number(selected?.salary) || 0 : 0;
  const salaryDeltaPct =
    previousSalary > 0 && numericSalary > 0
      ? Math.round(((numericSalary - previousSalary) / previousSalary) * 1000) / 10
      : null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Employee Directory</h1>
          <p className="page-subtitle">Search, filter, onboard, and update employee records.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <Plus size={15} />
            Add employee
          </button>
        </div>
      </div>

      {/* Quick Status Filter Tabs + View Switcher */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 14,
          flexWrap: 'wrap',
        }}
      >
        <div className="filter-tabs" role="tablist" aria-label="Filter by employment status">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value || 'ALL'}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.value}
              className={`filter-tab ${statusFilter === tab.value ? 'active' : ''}`}
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(0);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="filter-tabs" role="group" aria-label="View layout">
          <button
            type="button"
            className={`filter-tab ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <List size={14} />
            Table
          </button>
          <button
            type="button"
            className={`filter-tab ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <LayoutGrid size={14} />
            Cards
          </button>
        </div>
      </div>

      <Card noPadding>
        <div className="table-toolbar">
          <div className="table-filters">
            <div className="search-box">
              <Search size={15} className="search-box-icon" />
              <input
                type="search"
                className="form-input"
                placeholder="Search by name, email, or code..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
              />
            </div>

            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 170 }}
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value);
                setPage(0);
              }}
              aria-label="Filter by department"
            >
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
        </div>

        {viewMode === 'table' ? (
          <DataTable
            columns={columns}
            data={employees}
            loading={loading}
            error={error}
            onRetry={loadEmployees}
            sortBy={sortBy}
            sortDir={sortDir}
            onSort={handleSort}
            pagination={pagination}
            onPageChange={setPage}
            onRowClick={openViewDrawer}
            emptyAction={
              <button type="button" className="btn btn-primary btn-sm" onClick={openAddModal}>
                Add employee
              </button>
            }
          />
        ) : loading ? (
          <TableSkeleton rows={4} columns={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={loadEmployees} />
        ) : employees.length === 0 ? (
          <EmptyState
            title="No matching employees"
            description="Try adjusting your search or filter criteria."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openAddModal}>
                Add employee
              </button>
            }
          />
        ) : (
          <div className="directory-grid">
            {employees.map((emp) => {
              const name = emp.fullName || `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
              return (
                <div key={emp.id} className="directory-card" onClick={() => openViewDrawer(emp)}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Avatar name={name} email={emp.email} size={42} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 14.5 }}>{name}</div>
                      <div style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
                        {emp.jobTitle || 'Team Member'}
                      </div>
                    </div>
                    <Badge status={emp.status}>{formatStatusLabel(emp.status)}</Badge>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12.5,
                      color: 'var(--color-text-secondary)',
                      paddingTop: 10,
                      borderTop: '1px solid var(--color-border)',
                    }}
                  >
                    <span>{emp.departmentName || emp.department?.name || '—'}</span>
                    <span className="tabular-nums" style={{ fontWeight: 600, color: 'var(--color-text)' }}>
                      {formatCurrency(emp.salary)}
                    </span>
                  </div>

                  <div
                    style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditModal(emp)}>
                      <Pencil size={13} />
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--color-danger)' }}
                      onClick={() => {
                        setSelected(emp);
                        setModalMode('delete');
                      }}
                    >
                      <Trash2 size={13} />
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Slide-Over Employee Drawer */}
      <Drawer
        open={modalMode === 'view'}
        onClose={() => setModalMode(null)}
        title="Employee Profile"
        subtitle={selected?.employeeCode ? `ID ${selected.employeeCode}` : undefined}
        footer={
          selected && (
            <>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => setModalMode('delete')}
              >
                <Trash2 size={14} />
                Remove
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => openEditModal(selected)}
              >
                <Pencil size={14} />
                Edit employee
              </button>
            </>
          )
        }
      >
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                paddingBottom: 16,
                borderBottom: '1px solid var(--color-border)',
              }}
            >
              <Avatar name={selectedName} email={selected.email} size={52} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 17, fontWeight: 700 }}>{selectedName}</div>
                <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                  {selected.jobTitle || 'Team Member'}
                </div>
                <div style={{ marginTop: 6 }}>
                  <Badge status={selected.status}>{formatStatusLabel(selected.status)}</Badge>
                </div>
              </div>
            </div>

            {selected.hireDate && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--color-surface-subtle)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <TenureProgressBar hireDate={selected.hireDate} />
              </div>
            )}

            <div className="form-grid">
              <div>
                <div className="kpi-label">Work email</div>
                <div style={{ marginTop: 2, wordBreak: 'break-word' }}>{selected.email}</div>
              </div>
              <div>
                <div className="kpi-label">Employee ID</div>
                <div className="tabular-nums" style={{ marginTop: 2 }}>{selected.employeeCode || `#${selected.id}`}</div>
              </div>
              <div>
                <div className="kpi-label">Department</div>
                <div style={{ marginTop: 2 }}>{selected.departmentName || selected.department?.name || '—'}</div>
              </div>
              <div>
                <div className="kpi-label">Hire date</div>
                <div className="tabular-nums" style={{ marginTop: 2 }}>{formatDate(selected.hireDate)}</div>
              </div>
              <div>
                <div className="kpi-label">Compensation</div>
                <div className="tabular-nums" style={{ marginTop: 2, fontWeight: 600 }}>
                  {formatCurrency(selected.salary)}
                </div>
              </div>
              <div>
                <div className="kpi-label">Phone</div>
                <div className="tabular-nums" style={{ marginTop: 2 }}>{selected.phone || '—'}</div>
              </div>
              <div className="form-field-full">
                <div className="kpi-label">Address</div>
                <div style={{ marginTop: 2 }}>{selected.address || '—'}</div>
              </div>
              <div className="form-field-full">
                <div className="kpi-label">Emergency contact</div>
                <div style={{ marginTop: 2 }}>{selected.emergencyContact || '—'}</div>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Add / Edit Modal with Live Salary Impact Preview */}
      <Modal
        open={modalMode === 'add' || modalMode === 'edit'}
        onClose={() => setModalMode(null)}
        title={modalMode === 'add' ? 'Add employee' : 'Edit employee'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalMode(null)}>
              Cancel
            </button>
            <button type="submit" form="employee-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : modalMode === 'add' ? 'Create employee' : 'Save changes'}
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
              marginBottom: 16,
            }}
          >
            {formError}
          </div>
        )}
        <form id="employee-form" onSubmit={handleSave} className="form-grid">
          <div className="form-field">
            <label className="form-label">First name</label>
            <input
              className="form-input"
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Last name</label>
            <input
              className="form-input"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Work email</label>
            <input
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
              disabled={modalMode === 'edit'}
            />
          </div>
          {modalMode === 'add' ? (
            <div className="form-field">
              <label className="form-label">Initial password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Minimum 8 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                minLength={8}
              />
            </div>
          ) : (
            <div className="form-field">
              <label className="form-label">Employee code</label>
              <input
                className="form-input"
                value={form.employeeCode}
                onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
              />
            </div>
          )}

          <div className="form-field">
            <label className="form-label">Job title</label>
            <input
              className="form-input"
              value={form.jobTitle}
              onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Department</label>
            <select
              className="form-select"
              value={form.departmentId}
              onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
              required
            >
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Compensation (USD)</label>
            <input
              type="number"
              min="0"
              step="100"
              className="form-input tabular-nums"
              value={form.salary}
              onChange={(e) => setForm({ ...form, salary: e.target.value })}
              required
            />
            {numericSalary > 0 && (
              <div className="form-hint tabular-nums" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Monthly: {formatCurrency(numericSalary / 12)}</span>
                {salaryDeltaPct !== null && salaryDeltaPct !== 0 && (
                  <span style={{ color: salaryDeltaPct > 0 ? 'var(--color-success)' : 'var(--color-danger)', fontWeight: 600 }}>
                    {salaryDeltaPct > 0 ? `+${salaryDeltaPct}%` : `${salaryDeltaPct}%`} vs current
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="form-field">
            <label className="form-label">Hire date</label>
            <input
              type="date"
              className="form-input"
              value={form.hireDate}
              onChange={(e) => setForm({ ...form, hireDate: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Employment status</label>
            <select
              className="form-select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="ACTIVE">Active</option>
              <option value="ON_LEAVE">On Leave</option>
              <option value="INACTIVE">Inactive</option>
              <option value="TERMINATED">Terminated</option>
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Phone</label>
            <input
              className="form-input"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="form-field form-field-full">
            <label className="form-label">Address</label>
            <input
              className="form-input"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="form-field form-field-full">
            <label className="form-label">Emergency contact</label>
            <input
              className="form-input"
              value={form.emergencyContact}
              onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={modalMode === 'delete'}
        onClose={() => setModalMode(null)}
        title="Remove employee"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalMode(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={saving}>
              {saving ? 'Removing...' : 'Remove employee'}
            </button>
          </>
        }
      >
        <p style={{ color: 'var(--color-text-secondary)' }}>
          Are you sure you want to remove{' '}
          <strong style={{ color: 'var(--color-text)' }}>{selectedName}</strong>?
          This action will be recorded in the audit log.
        </p>
      </Modal>
    </div>
  );
}
