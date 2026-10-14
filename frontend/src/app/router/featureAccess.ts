import type { components } from '../../shared/api/generated/schema';
import { hasPermission, type Permission } from '../session/authorization.ts';
import { hasAdminRole } from '../session/hasAdminRole.ts';

export type Feature = 'overview' | 'schedule' | 'myContracts' | 'notifications' | 'departments' | 'users'
  | 'contracts' | 'shifts' | 'shiftTypes' | 'roles' | 'audit' | 'profile' | 'adminData';
type User = components['schemas']['UserResponse'];

const viewPermissions: Partial<Record<Feature, Permission>> = {
  schedule: 'SHIFT_VIEW', shifts: 'SHIFT_VIEW', shiftTypes: 'SHIFT_VIEW',
  myContracts: 'USER_VIEW',
  departments: 'DEPARTMENT_VIEW', users: 'USER_VIEW', contracts: 'USER_VIEW', audit: 'AUDIT_LOG_VIEW',
};

export function canAccessFeature(user: User | undefined, feature: Feature): boolean {
  if (user?.active !== true) return false;
  if (feature === 'adminData') return hasAdminRole(user);
  if (feature === 'roles') return (['ROLE_VIEW', 'ROLE_ASSIGN', 'ROLE_CREATE', 'ROLE_EDIT', 'ROLE_DELETE'] as const)
    .some(permission => hasPermission(user, permission));
  if (feature === 'overview' || feature === 'profile' || feature === 'notifications') return true;
  const permission = viewPermissions[feature];
  return permission !== undefined && hasPermission(user, permission);
}

export function hasAuthorizationData(user: User | undefined): boolean {
  return Array.isArray(user?.permissions) && Number.isInteger(user?.maxAssignableRoleLevel);
}

export function canManagePlanning(user: User | undefined): boolean {
  return hasPermission(user, 'SHIFT_VIEW')
    && (hasPermission(user, 'SHIFT_EDIT') || hasPermission(user, 'SHIFT_ASSIGN'));
}
