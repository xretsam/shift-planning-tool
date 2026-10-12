import { z } from 'zod';
import type { components } from '../../../shared/api/generated/schema';
import { hasPermission, canAssignRole } from '../../../app/session/authorization.ts';
import { routeId, listState } from '../../../shared/api/listState.ts';
import type { ResourceListRequest } from '../../../shared/api/resourceApi';
import { ApiError } from '../../../shared/api/ApiClient.ts';
import { errorMessage } from '../../../shared/i18n/messages.ts';
import { translate } from '../../../shared/i18n/i18n.ts';
import '../../../shared/i18n/validation.ts';

export type Employee = components['schemas']['UserResponse'];
export type Role = components['schemas']['RoleResponse'];
export const employeeSchema = z.object({
  fullName: z.string().trim().min(1, 'admin.enterAFullName').max(200),
  givenName: z.string().trim().max(100), familyName: z.string().trim().max(100),
  email: z.string().trim().pipe(z.email().max(255)), personnelId: z.number().int().min(-2147483648).max(2147483647),
  departmentId: z.number().int().positive('admin.chooseADepartment'),
  jobTitle: z.string().trim().min(1, 'admin.enterAJobTitle').max(100),
  preferredLanguage: z.string().trim().min(1).max(10), active: z.boolean(),
});
export type EmployeeValues = z.infer<typeof employeeSchema>;
export function globalEmployeeScope(actor: Employee | undefined) {
  return hasPermission(actor, 'SYSTEM_ADMIN') || hasPermission(actor, 'USER_VIEW_ALL');
}
export function canViewDepartmentMembers(actor: Employee | undefined, departmentId: number) {
  return hasPermission(actor, 'USER_VIEW') && (globalEmployeeScope(actor) || actor?.departmentId === departmentId);
}
export function canViewEmployee(actor: Employee | undefined, target: Employee | undefined) {
  return hasPermission(actor, 'USER_VIEW') && Boolean(target?.id)
    && (globalEmployeeScope(actor) || target?.id === actor?.id || (typeof actor?.departmentId === 'number' && actor.departmentId === target?.departmentId));
}
export function canCreateEmployee(actor: Employee | undefined, departmentId?: number) {
  return hasPermission(actor, 'USER_CREATE') && hasPermission(actor, 'USER_VIEW')
    && (globalEmployeeScope(actor) || (typeof actor?.departmentId === 'number' && (departmentId === undefined || departmentId === actor.departmentId)));
}
export function canEditEmployee(actor: Employee | undefined, target: Employee | undefined) {
  return hasPermission(actor, 'USER_EDIT') && canViewEmployee(actor, target);
}
export function canEditEmployeeField(actor: Employee | undefined, target: Employee, field: string) {
  if (!canEditEmployee(actor, target)) return false;
  if (hasPermission(actor, 'SYSTEM_ADMIN')) return true;
  if (target.id === actor?.id && ['email', 'personnelId', 'departmentId', 'jobTitle'].includes(field)) return false;
  return field !== 'departmentId' || globalEmployeeScope(actor);
}
export function canChangeEmployeeStatus(actor: Employee | undefined, target: Employee, active: boolean) {
  return target.id !== actor?.id && target.active === !active && canViewEmployee(actor, target)
    && hasPermission(actor, active ? 'USER_ACTIVATE' : 'USER_DEACTIVATE')
    && (globalEmployeeScope(actor) || actor?.departmentId === target.departmentId);
}
export function canChangeEmployeeRole(actor: Employee | undefined, target: Employee, role: Role, assign: boolean) {
  return canViewEmployee(actor, target) && canAssignRole(actor, role) && typeof role.id === 'number'
    && Boolean(target.roles?.includes(role.name ?? '')) !== assign;
}
export function canViewEmployeeAssignments(actor: Employee | undefined, target: Employee) {
  return hasPermission(actor, 'SHIFT_VIEW') && (actor?.id === target.id || hasPermission(actor, 'SYSTEM_ADMIN')
    || hasPermission(actor, 'SHIFT_VIEW_ALL') || (hasPermission(actor, 'SHIFT_ASSIGN') && typeof actor?.departmentId === 'number' && actor.departmentId === target.departmentId));
}
export function employeeDefaults(target?: Employee, actor?: Employee, departmentId?: number): EmployeeValues {
  return { fullName: target?.fullName ?? '', givenName: target?.givenName ?? '', familyName: target?.familyName ?? '',
    email: target?.email ?? '', personnelId: target?.personnelId ?? NaN, jobTitle: target?.jobTitle ?? '',
    departmentId: target?.departmentId ?? departmentId ?? actor?.departmentId ?? NaN,
    preferredLanguage: target?.preferredLanguage || 'en', active: target?.active ?? true };
}
export function employeeUpdate(actor: Employee, target: Employee, values: EmployeeValues): components['schemas']['UpdateUserRequest'] {
  const { active: _active, ...profile } = values;
  return Object.fromEntries(Object.entries(profile).filter(([field, value]) => canEditEmployeeField(actor, target, field)
    && value !== (target[field as keyof Employee] ?? (typeof value === 'string' ? '' : undefined))));
}
export function employeeListRequest(params: URLSearchParams, departmentId?: number): ResourceListRequest<'users'> {
  const personnel = params.get('personnelId');
  const active = params.get('active');
  return { ...listState(params), fullName: params.get('fullName')?.trim() || undefined, email: params.get('email')?.trim() || undefined,
    personnelId: personnel?.trim() && Number.isInteger(Number(personnel)) ? Number(personnel) : undefined,
    departmentId: departmentId ?? routeId(params.get('departmentId') ?? undefined),
    roleName: params.get('roleName')?.trim() || undefined, preferredLanguage: params.get('preferredLanguage')?.trim() || undefined,
    active: active === 'true' ? true : active === 'false' ? false : undefined, sort: ['fullName,asc', 'id,asc'] };
}
export function employeeError(error: unknown) {
  if (error instanceof ApiError && error.errorCode === 'DUPLICATE_ENTITY') return translate('employees.duplicate');
  return errorMessage(error);
}
