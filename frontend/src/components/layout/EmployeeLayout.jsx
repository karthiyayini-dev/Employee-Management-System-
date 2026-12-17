import React from 'react';
import {
  Bell,
  Building2,
  LayoutDashboard,
  Settings,
  User,
  Wallet,
} from 'lucide-react';
import { AppShell } from './AppShell';

const EMPLOYEE_NAV = [
  { to: '/employee/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/employee/profile', label: 'My Profile', icon: User },
  { to: '/employee/department', label: 'My Department', icon: Building2 },
  { to: '/employee/salary', label: 'My Salary', icon: Wallet },
  { to: '/employee/notifications', label: 'Notifications', icon: Bell },
  { to: '/employee/settings', label: 'Settings', icon: Settings },
];

export function EmployeeLayout() {
  return (
    <AppShell
      navItems={EMPLOYEE_NAV}
      portalLabel="Employee Portal"
      notificationsPath="/employee/notifications"
    />
  );
}
