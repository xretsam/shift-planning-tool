import { z } from 'zod';
import type { components } from '../../../shared/api/generated/schema';
import { permissions } from '../../../shared/api/permissions.ts';
import { hasPermission, type Permission } from '../../../app/session/authorization.ts';
import type { Employee as Actor } from '../../employees/model/employees';
import { ApiError } from '../../../shared/api/ApiClient.ts';
import { errorMessage } from '../../../shared/i18n/messages.ts';
import { translate } from '../../../shared/i18n/i18n.ts';
import '../../../shared/i18n/validation.ts';

export type Role = components['schemas']['RoleResponse'];
export const roleSchema = z.object({
  name: z.string().trim().min(1, 'admin.enterAName').max(100), description: z.string().trim().max(255),
  managementLevel: z.number().int().min(0).max(2147483647), maxAssignableRoleLevel: z.number().int().min(0).max(2147483647),
  permissions: z.array(z.enum(permissions)).min(1, 'admin.selectAtLeastOnePermission'),
}).refine(values => values.maxAssignableRoleLevel <= values.managementLevel, {
  path: ['maxAssignableRoleLevel'], message: 'admin.assignmentLimitCannotExceedTheRoleSManagementLevel',
});
export type RoleValues = z.infer<typeof roleSchema>;
export function roleDefaults(role?: Role): RoleValues {
  return { name: role?.name ?? '', description: role?.description ?? '', managementLevel: role?.managementLevel ?? 0,
    maxAssignableRoleLevel: role?.maxAssignableRoleLevel ?? 0, permissions: role?.permissions ?? [] };
}
export function canCreateRole(actor: Actor | undefined) { return hasPermission(actor, 'ROLE_CREATE') && Number.isInteger(actor?.maxAssignableRoleLevel) && actor!.maxAssignableRoleLevel! >= 0; }
function holdsPermissions(actor: Actor | undefined, grants: readonly Permission[] | undefined) {
  return Array.isArray(grants) && grants.every(permission => hasPermission(actor, permission));
}
export function canManageRole(actor: Actor | undefined, role: Role, operation: 'edit' | 'delete') {
  return hasPermission(actor, operation === 'edit' ? 'ROLE_EDIT' : 'ROLE_DELETE') && role.systemManaged === false
    && Number.isSafeInteger(role.id) && role.id! > 0 && Number.isInteger(role.managementLevel) && role.managementLevel! >= 0
    && Number.isInteger(actor?.maxAssignableRoleLevel) && role.managementLevel! <= actor!.maxAssignableRoleLevel!
    && holdsPermissions(actor, role.permissions);
}
export function canSaveRole(actor: Actor | undefined, values: RoleValues, existing?: Role) {
  const parsed = roleSchema.safeParse(values);
  return parsed.success && (existing ? canManageRole(actor, existing, 'edit') : canCreateRole(actor))
    && values.managementLevel <= actor!.maxAssignableRoleLevel! && values.maxAssignableRoleLevel <= actor!.maxAssignableRoleLevel!
    && holdsPermissions(actor, values.permissions);
}
export function roleError(error: unknown) {
  if (error instanceof ApiError && error.errorCode === 'DUPLICATE_ENTITY') return translate('roles.duplicate');
  if (error instanceof ApiError && error.errorCode === 'VALIDATION_ERROR' && !Object.keys(error.validationErrors).length) return error.message;
  return errorMessage(error);
}
