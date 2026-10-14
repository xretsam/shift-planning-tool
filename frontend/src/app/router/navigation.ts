import type { NavigationGroup } from '../../shared/components/layout/Sidebar';
import { paths } from './paths.ts';
import type { components } from '../../shared/api/generated/schema';
import { canAccessFeature, type Feature } from './featureAccess.ts';

interface FeatureNavigationGroup extends Omit<NavigationGroup, 'items'> {
  items: (NavigationGroup['items'][number] & { feature: Feature })[];
}

export const navigationGroups: FeatureNavigationGroup[] = [
  { label: "navigation.workspace", items: [
    { label: "navigation.overview", path: paths.root, feature: 'overview', icon: 'grid' },
    { label: "navigation.mySchedule", path: paths.schedule, feature: 'schedule', icon: 'calendar' },
    { label: 'workspace.myContracts', path: paths.myContracts, feature: 'myContracts', icon: 'file' },
    { label: "navigation.shiftPlanning", path: paths.shifts, feature: 'shifts', icon: 'clock' },
    { label: "navigation.notifications", path: paths.notifications, feature: 'notifications', icon: 'bell' },
    { label: "account.title", path: paths.profile, feature: 'profile', icon: 'user' },
  ] },
  { label: "navigation.organization", items: [
    { label: "navigation.departments", path: paths.departments, feature: 'departments', icon: 'building' },
    { label: "navigation.employees", path: paths.users, feature: 'users', icon: 'users' },
    { label: "navigation.contracts", path: paths.contracts, feature: 'contracts', icon: 'file' },
    { label: "navigation.shiftTypes", path: paths.shiftTypes, feature: 'shiftTypes', icon: 'calendar' },
  ] },
  { label: "navigation.administration", items: [
    { label: "navigation.adminData", path: paths.adminData, feature: 'adminData', icon: 'grid' },
    { label: "navigation.rolesPermissions", path: paths.roles, feature: 'roles', icon: 'shield' },
    { label: "navigation.auditHistory", path: paths.audit, feature: 'audit', icon: 'history' },
  ] },
];

export function visibleNavigation(user: components['schemas']['UserResponse'] | undefined): NavigationGroup[] {
  return navigationGroups.map(group => ({ ...group,
    items: group.items.filter(item => canAccessFeature(user, item.feature)),
  })).filter(group => group.items.length > 0);
}
