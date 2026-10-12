import type { QueryClient } from '@tanstack/react-query';
import type { components } from '../../shared/api/generated/schema';
import { ApiError, type ApiClient } from '../../shared/api/ApiClient.ts';
import { resourcePage, resourceDetail, type ResourceName, type ResourceListRequest } from '../../shared/api/resourceApi.ts';
import { canReadResource } from '../session/resourceAccess.ts';
import { cacheSessionGeneration } from '../session/cacheSession.ts';
import { translate } from '../../shared/i18n/i18n.ts';

export interface QueryScope { mode: string; subject: string; user: components['schemas']['UserResponse']; }
export function accessVersion(user: QueryScope['user']) {
  return [user.active, user.departmentId, [...(user.permissions ?? [])].sort(), user.maxAssignableRoleLevel, [...(user.roles ?? [])].sort()] as const;
}
export const resourceKeys = {
  root: (scope: QueryScope) => ['resources', scope.mode, scope.subject, scope.user.id] as const,
  resource: (scope: QueryScope, resource: ResourceName) => [...resourceKeys.root(scope), resource] as const,
  list: <K extends ResourceName>(scope: QueryScope, resource: K, request: ResourceListRequest<K>) => [...resourceKeys.resource(scope, resource), accessVersion(scope.user), 'list', request] as const,
  detail: (scope: QueryScope, resource: ResourceName, id: number) => [...resourceKeys.resource(scope, resource), accessVersion(scope.user), 'detail', id] as const,
};

export function retryApiQuery(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status < 500) return false;
  if (error instanceof Error && (error.name === 'AbortError' || error.name === 'AuthenticationRequiredError')) return false;
  return failureCount < 1;
}

export function listQuery<K extends ResourceName>(api: ApiClient, scope: QueryScope, resource: K, request: ResourceListRequest<K>) {
  return { queryKey: resourceKeys.list(scope, resource, request), retry: retryApiQuery,
    enabled: canReadResource(scope.user, resource),
    queryFn: ({ signal }: { signal: AbortSignal }) => {
      if (!canReadResource(scope.user, resource)) throw new ApiError(translate('access.actionDenied'), 403, 'ACCESS_DENIED');
      return resourcePage(api, resource, request, signal);
    } };
}
export function detailQuery<K extends ResourceName>(api: ApiClient, scope: QueryScope, resource: K, id: number) {
  return { queryKey: resourceKeys.detail(scope, resource, id), retry: retryApiQuery,
    enabled: canReadResource(scope.user, resource) && Number.isSafeInteger(id) && id > 0,
    queryFn: ({ signal }: { signal: AbortSignal }) => {
      if (!canReadResource(scope.user, resource)) throw new ApiError(translate('access.actionDenied'), 403, 'ACCESS_DENIED');
      return resourceDetail(api, resource, id, signal);
    } };
}

const affected: Record<ResourceName, ResourceName[]> = {
  departments: ['departments', 'users', 'shift-types', 'shifts', 'shift-assignments', 'contracts', 'audit-logs'],
  users: ['users', 'contracts', 'shifts', 'shift-assignments', 'notifications', 'audit-logs'],
  contracts: ['contracts', 'shifts', 'shift-assignments', 'notifications', 'audit-logs'],
  'shift-types': ['shift-types', 'shifts', 'shift-assignments', 'audit-logs'],
  shifts: ['shifts', 'shift-assignments', 'notifications', 'audit-logs'],
  'shift-assignments': ['shift-assignments', 'shifts', 'notifications', 'audit-logs'],
  roles: ['roles', 'users', 'contracts', 'shifts', 'shift-assignments', 'audit-logs'],
  notifications: ['notifications'], 'audit-logs': ['audit-logs'],
};

export function currentAccountKey(scope: QueryScope) { return ['current-user', scope.mode, scope.subject] as const; }
export function isCurrentMutation(client: QueryClient, scope: QueryScope, generation: number): boolean {
  const account = client.getQueryData<QueryScope['user']>(currentAccountKey(scope));
  return generation === cacheSessionGeneration(client) && account?.active === true && account.id === scope.user.id
    && JSON.stringify(accessVersion(account)) === JSON.stringify(accessVersion(scope.user));
}
export async function invalidateResourceChange(client: QueryClient, scope: QueryScope, resource: ResourceName) {
  await Promise.all([
    ...affected[resource].map(name => client.invalidateQueries({ queryKey: resourceKeys.resource(scope, name) })),
    client.invalidateQueries({ queryKey: ['admin-data'] }),
    ...(['users', 'roles', 'departments'].includes(resource) ? [client.invalidateQueries({ queryKey: currentAccountKey(scope) })] : []),
  ]);
}
