import type { components } from '../../shared/api/generated/schema';

type User = components['schemas']['UserResponse'];
export type Permission = NonNullable<User['permissions']>[number];
type Role = components['schemas']['RoleResponse'];

// Role names and IdP claims are presentation/identity data. Feature access uses
// the effective permissions supplied by the backend application account.
export function hasPermission(user: User | undefined, permission: Permission): boolean {
  return user?.active === true && user.permissions?.includes(permission) === true;
}

export function canAssignRole(user: User | undefined, role: Role): boolean {
  return hasPermission(user, 'ROLE_ASSIGN')
    && typeof user?.maxAssignableRoleLevel === 'number'
    && typeof role.managementLevel === 'number'
    && role.managementLevel <= user.maxAssignableRoleLevel;
}
