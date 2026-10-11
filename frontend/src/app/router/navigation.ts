import type { NavigationGroup } from '../../shared/components/layout/Sidebar';
import { paths } from './paths';

export const navigationGroups: NavigationGroup[] = [
  { label: "navigation.workspace", items: [
    { label: "navigation.overview", path: paths.root, icon: 'grid' },
    { label: "navigation.mySchedule", path: paths.schedule, icon: 'calendar' },
    { label: "navigation.shiftPlanning", path: paths.shifts, icon: 'clock' },
    { label: "navigation.notifications", path: paths.notifications, icon: 'bell' },
    { label: "account.title", path: paths.profile, icon: 'user' },
  ] },
  { label: "navigation.organization", items: [
    { label: "navigation.departments", path: paths.departments, icon: 'building' },
    { label: "navigation.employees", path: paths.users, icon: 'users' },
    { label: "navigation.contracts", path: paths.contracts, icon: 'file' },
    { label: "navigation.shiftTypes", path: paths.shiftTypes, icon: 'calendar' },
  ] },
  { label: "navigation.administration", items: [
    { label: "navigation.adminData", path: paths.adminData, icon: 'grid' },
    { label: "navigation.rolesPermissions", path: paths.roles, icon: 'shield' },
    { label: "navigation.auditHistory", path: paths.audit, icon: 'history' },
  ] },
];
