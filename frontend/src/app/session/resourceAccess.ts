import type { components } from '../../shared/api/generated/schema';
import type { ResourceName } from '../../shared/api/resourceApi.ts';
import { hasPermission, type Permission } from './authorization.ts';

const readPermissions: Partial<Record<ResourceName, Permission>> = {
  departments: 'DEPARTMENT_VIEW', users: 'USER_VIEW', contracts: 'USER_VIEW',
  'shift-types': 'SHIFT_VIEW', shifts: 'SHIFT_VIEW', 'shift-assignments': 'SHIFT_VIEW', 'audit-logs': 'AUDIT_LOG_VIEW',
};

export function canReadResource(user: components['schemas']['UserResponse'] | undefined, resource: ResourceName): boolean {
  if (user?.active !== true) return false;
  // These read APIs require an active account and apply their own ownership checks.
  if (resource === 'roles' || resource === 'notifications') return true;
  const permission = readPermissions[resource];
  return permission !== undefined && hasPermission(user, permission);
}
