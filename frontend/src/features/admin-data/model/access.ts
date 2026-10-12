import type { components } from '../../../shared/api/generated/schema';
import { hasPermission, type Permission } from '../../../app/session/authorization.ts';
import { canReadResource } from '../../../app/session/resourceAccess.ts';
import { canEdit, type AdminRecord, type ResourceDefinition, type ResourceKey } from './resources.ts';

type User = components['schemas']['UserResponse'];
export type RecordActionKind = 'activate' | 'deactivate' | 'publish' | 'cancelShift' | 'cancelAssignment' | 'read';
const editPermissions: Partial<Record<ResourceKey, Permission>> = {
  departments: 'DEPARTMENT_EDIT', users: 'USER_EDIT', contracts: 'USER_EDIT',
  'shift-types': 'SHIFT_EDIT', shifts: 'SHIFT_EDIT', roles: 'ROLE_EDIT',
};

function departmentScope(user: User, departmentId: unknown, global: Permission) {
  return hasPermission(user, 'SYSTEM_ADMIN') || hasPermission(user, global)
    || (typeof user.departmentId === 'number' && departmentId === user.departmentId);
}
function future(row: AdminRecord, now: number) {
  const value = row.startDateTime ?? row.shiftStartDateTime
    ?? (row.date && row.startTime ? `${row.date}T${row.startTime}`
      : row.shiftDate && row.shiftStartTime ? `${row.shiftDate}T${row.shiftStartTime}` : '');
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(value)) return false;
  const instant = Date.parse(/(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? value : `${value}Z`);
  return Number.isFinite(instant) && instant > now;
}

export function canEditRecord(user: User | undefined, resource: ResourceDefinition, row: AdminRecord, now = Date.now()): boolean {
  const permission = editPermissions[resource.key];
  if (!user || !permission || !hasPermission(user, permission) || !canReadResource(user, resource.key) || !canEdit(resource, row)) return false;
  if (resource.key === 'roles') return typeof row.managementLevel === 'number'
    && row.managementLevel <= user.maxAssignableRoleLevel
    && Array.isArray(row.permissions) && row.permissions.every(permission => user.permissions.includes(permission as Permission));
  if (resource.key === 'users') return row.id === user.id || departmentScope(user, row.departmentId, 'USER_VIEW_ALL');
  if (resource.key === 'contracts') {
    // ContractResponse has no department ID. Non-global editors need a scoped user
    // lookup in the dedicated feature before offering contract editing.
    return hasPermission(user, 'SYSTEM_ADMIN') || hasPermission(user, 'USER_EDIT_ALL');
  }
  if (resource.key === 'shift-types' || resource.key === 'shifts') {
    return departmentScope(user, row.departmentId, 'SHIFT_EDIT_ALL') && (resource.key !== 'shifts' || future(row, now));
  }
  return true;
}

export function canSaveRecord(user: User | undefined, resource: ResourceDefinition, row: AdminRecord, values: Record<string, unknown>): boolean {
  if (!user || !canEditRecord(user, resource, row)) return false;
  if (resource.key === 'roles') return typeof values.managementLevel === 'number' && values.managementLevel <= user.maxAssignableRoleLevel
    && typeof values.maxAssignableRoleLevel === 'number' && values.maxAssignableRoleLevel <= user.maxAssignableRoleLevel
    && Array.isArray(values.permissions) && values.permissions.every(permission => user.permissions.includes(permission as Permission));
  if (resource.key === 'users' && !hasPermission(user, 'SYSTEM_ADMIN')) {
    if (row.id === user.id && ['departmentId', 'personnelId', 'email', 'jobTitle'].some(field => field in values)) return false;
    if (!hasPermission(user, 'USER_VIEW_ALL') && 'departmentId' in values && values.departmentId !== user.departmentId) return false;
  }
  return true;
}

export function canEditRecordField(user: User | undefined, resource: ResourceDefinition, row: AdminRecord, field: string): boolean {
  if (user?.active !== true) return false;
  if (resource.key !== 'users' || hasPermission(user, 'SYSTEM_ADMIN')) return true;
  if (row.id === user.id && ['departmentId', 'personnelId', 'email', 'jobTitle'].includes(field)) return false;
  return field !== 'departmentId' || hasPermission(user, 'USER_VIEW_ALL');
}

export function canRunRecordAction(user: User | undefined, resource: ResourceDefinition, row: AdminRecord, action: RecordActionKind, now = Date.now()): boolean {
  if (user?.active !== true) return false;
  if (action === 'read') return resource.key === 'notifications' && row.read === false
    && (row.recipientUserId === user.id || hasPermission(user, 'SYSTEM_ADMIN'));
  if (action === 'activate' || action === 'deactivate') return resource.key === 'users' && row.id !== user.id
    && row.active === (action === 'deactivate') && hasPermission(user, action === 'activate' ? 'USER_ACTIVATE' : 'USER_DEACTIVATE')
    && departmentScope(user, row.departmentId, 'USER_VIEW_ALL');
  if (action === 'publish' || action === 'cancelShift') return resource.key === 'shifts'
    && hasPermission(user, 'SHIFT_EDIT') && departmentScope(user, row.departmentId, 'SHIFT_EDIT_ALL') && future(row, now)
    && (action === 'publish' ? row.status === 'DRAFT' : row.status !== 'CANCELLED');
  return action === 'cancelAssignment' && resource.key === 'shift-assignments' && row.status === 'ASSIGNED'
    && hasPermission(user, 'SHIFT_ASSIGN') && departmentScope(user, row.departmentId, 'SHIFT_ASSIGN_ALL') && future(row, now);
}
