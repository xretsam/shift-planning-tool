import type { NavigationGroup } from '../../shared/components/layout/Sidebar';
import { paths } from './paths';

export const navigationGroups: NavigationGroup[] = [
  { label: 'Workspace', items: [
    { label: 'Overview', path: paths.root, icon: 'grid' },
    { label: 'My schedule', path: paths.schedule, icon: 'calendar' },
    { label: 'Shift planning', path: paths.shifts, icon: 'clock' },
    { label: 'Notifications', path: paths.notifications, icon: 'bell' },
    { label: 'My profile', path: paths.profile, icon: 'user' },
  ] },
  { label: 'Organization', items: [
    { label: 'Departments', path: paths.departments, icon: 'building' },
    { label: 'Employees', path: paths.users, icon: 'users' },
    { label: 'Contracts', path: paths.contracts, icon: 'file' },
    { label: 'Shift types', path: paths.shiftTypes, icon: 'calendar' },
  ] },
  { label: 'Administration', items: [
    { label: 'Admin data', path: paths.adminData, icon: 'grid' },
    { label: 'Roles & permissions', path: paths.roles, icon: 'shield' },
    { label: 'Audit history', path: paths.audit, icon: 'history' },
  ] },
];
