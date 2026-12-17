import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  ChevronLeft,
  ChevronRight,
  Download,
  LogOut,
  Menu,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { api, downloadCsv } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../ui/Avatar';
import { Modal } from '../ui/Modal';
import { useToast } from '../ui/ToastContext';
import { formatRoleLabel } from '../../utils/formatters';

export function AppShell({ navItems, portalLabel, notificationsPath }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [empResults, setEmpResults] = useState([]);

  useEffect(() => {
    let active = true;
    const endpoint = isAdmin ? '/api/notifications' : '/api/employee/me/notifications';
    api
      .get(endpoint, { skipAuthRedirect: true })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res) ? res : res?.content || [];
        setUnreadCount(list.filter((n) => !(n.read ?? n.isRead)).length);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAdmin]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (
        e.key === '/' &&
        !cmdOpen &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
      ) {
        e.preventDefault();
        setCmdOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cmdOpen]);

  useEffect(() => {
    if (!cmdOpen || !isAdmin || !cmdQuery.trim()) {
      setEmpResults([]);
      return;
    }
    const timer = setTimeout(() => {
      api
        .get(`/api/employees?search=${encodeURIComponent(cmdQuery.trim())}&page=0&size=5`, {
          skipAuthRedirect: true,
        })
        .then((res) => {
          setEmpResults(Array.isArray(res) ? res : res?.content || []);
        })
        .catch(() => setEmpResults([]));
    }, 180);
    return () => clearTimeout(timer);
  }, [cmdOpen, cmdQuery, isAdmin]);

  const filteredPages = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return navItems;
    return navItems.filter((item) => item.label.toLowerCase().includes(q));
  }, [cmdQuery, navItems]);

  const adminQuickActions = useMemo(() => {
    if (!isAdmin) return [];
    const all = [
      {
        id: 'add-emp',
        label: 'Add New Employee',
        icon: UserPlus,
        run: () => navigate('/admin/employees?action=add'),
      },
      {
        id: 'add-dept',
        label: 'Create Department',
        icon: Building2,
        run: () => navigate('/admin/departments?action=add'),
      },
      {
        id: 'export-csv',
        label: 'Export Payroll CSV',
        icon: Download,
        run: async () => {
          try {
            await downloadCsv('/api/analytics/export/csv', 'empaxis-workforce-report.csv');
            toast.success('Payroll CSV exported.');
          } catch (err) {
            toast.error(err.message || 'Export failed.');
          }
        },
      },
    ];
    const q = cmdQuery.trim().toLowerCase();
    return q ? all.filter((a) => a.label.toLowerCase().includes(q)) : all;
  }, [isAdmin, cmdQuery, navigate, toast]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const displayName = user?.fullName || user?.name || user?.email || 'User';
  const roleLabel = formatRoleLabel(user?.role);

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${mobileOpen ? 'mobile-open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <span className="brand-badge">E</span>
            <span className="brand-text">Empaxis</span>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-icon tablet-collapse-btn"
            style={{ color: '#94A3B8' }}
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-icon mobile-menu-btn"
            style={{ color: '#94A3B8' }}
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label={portalLabel}>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                title={collapsed ? item.label : undefined}
              >
                <Icon size={18} style={{ flexShrink: 0 }} />
                <span className="nav-label">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <Avatar name={displayName} email={user?.email} size={34} />
            <div className="sidebar-user-meta" style={{ minWidth: 0 }}>
              <div className="sidebar-user-name">{displayName}</div>
              <div className="sidebar-user-role">{roleLabel}</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            style={{ color: '#CBD5E1', flexShrink: 0 }}
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <div className={`main-area ${collapsed ? 'collapsed' : ''}`}>
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-ghost btn-icon mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--color-text-secondary)' }}>
              {portalLabel}
            </span>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="cmd-trigger"
              onClick={() => {
                setCmdQuery('');
                setCmdOpen(true);
              }}
              aria-label="Quick search"
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <Search size={14} />
                <span className="cmd-trigger-text">Quick jump...</span>
              </span>
              <span className="cmd-kbd">Ctrl K</span>
            </button>

            {notificationsPath && (
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                style={{ position: 'relative' }}
                onClick={() => navigate(notificationsPath)}
                aria-label="Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span
                    className="tabular-nums"
                    style={{
                      position: 'absolute',
                      top: 2,
                      right: 2,
                      minWidth: 16,
                      height: 16,
                      padding: '0 4px',
                      borderRadius: 999,
                      backgroundColor: 'var(--color-primary)',
                      color: '#FFFFFF',
                      fontSize: 10,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            )}
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              <LogOut size={14} />
              Sign out
            </button>
          </div>
        </header>

        <main className="content-container">
          <Outlet />
        </main>
      </div>

      <Modal
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        title="Quick Search &amp; Navigation"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="search-box" style={{ maxWidth: '100%' }}>
            <Search size={15} className="search-box-icon" />
            <input
              type="search"
              autoFocus
              className="form-input"
              placeholder={isAdmin ? 'Jump to page or search employees...' : 'Jump to page...'}
              value={cmdQuery}
              onChange={(e) => setCmdQuery(e.target.value)}
            />
          </div>

          <div className="cmd-list">
            {adminQuickActions.length > 0 && (
              <>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--color-text-secondary)', padding: '4px 12px' }}>
                  Quick Actions
                </div>
                {adminQuickActions.map((act) => {
                  const Icon = act.icon;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      className="cmd-item"
                      onClick={() => {
                        setCmdOpen(false);
                        act.run();
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                        <Icon size={15} style={{ color: 'var(--color-primary)' }} />
                        {act.label}
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--color-primary)' }}>Action</span>
                    </button>
                  );
                })}
                <div style={{ borderTop: '1px solid var(--color-border)', margin: '6px 0' }} />
              </>
            )}

            {filteredPages.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.to}
                  type="button"
                  className="cmd-item"
                  onClick={() => {
                    navigate(item.to);
                    setCmdOpen(false);
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                    <Icon size={15} style={{ color: 'var(--color-text-secondary)' }} />
                    {item.label}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)' }}>Page</span>
                </button>
              );
            })}

            {isAdmin && empResults.length > 0 && (
              <>
                <div style={{ borderTop: '1px solid var(--color-border)', margin: '6px 0' }} />
                {empResults.map((emp) => {
                  const fullName = emp.fullName || `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      className="cmd-item"
                      onClick={() => {
                        navigate(`/admin/employees?search=${encodeURIComponent(emp.email || fullName)}`);
                        setCmdOpen(false);
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                        <Avatar name={fullName} email={emp.email} size={24} />
                        <span>{fullName}</span>
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                        {emp.departmentName || emp.jobTitle || 'Employee'}
                      </span>
                    </button>
                  );
                })}
              </>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
