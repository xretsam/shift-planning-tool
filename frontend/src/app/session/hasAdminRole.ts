import type { components } from '../../shared/api/generated/schema';

export function hasAdminRole(user: components['schemas']['UserResponse'] | undefined): boolean {
  return user?.active === true && user.roles?.includes('SYSTEM_ADMIN') === true;
}
