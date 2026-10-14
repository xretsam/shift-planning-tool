import type { components } from './generated/schema';

export const permissions = [
  'USER_VIEW_ALL', 'USER_VIEW', 'USER_CREATE', 'USER_EDIT_ALL', 'USER_EDIT', 'USER_ACTIVATE', 'USER_DEACTIVATE',
  'ROLE_VIEW', 'ROLE_ASSIGN', 'ROLE_CREATE', 'ROLE_EDIT', 'ROLE_DELETE', 'DEPARTMENT_VIEW', 'DEPARTMENT_EDIT',
  'DEPARTMENT_ASSIGN_MANAGER', 'SHIFT_VIEW_ALL', 'SHIFT_EDIT_ALL', 'SHIFT_ASSIGN_ALL', 'SHIFT_VIEW', 'SHIFT_ASSIGN',
  'SHIFT_EDIT', 'AUDIT_LOG_VIEW', 'SYSTEM_ADMIN',
] as const satisfies readonly components['schemas']['UpdateRoleRequest']['permissions'][number][];
