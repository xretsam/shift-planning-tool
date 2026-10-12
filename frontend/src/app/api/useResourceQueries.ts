import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ApiClient } from '../../shared/api/ApiClient';
import { ApiError } from '../../shared/api/ApiClient';
import { useApiClient } from '../../shared/api/ApiClientProvider';
import type { ResourceName, ResourceListRequest } from '../../shared/api/resourceApi';
import { translate } from '../../shared/i18n/i18n';
import { useAuthentication } from '../authentication/useAuthentication';
import { useCurrentUser } from '../session/useCurrentUser';
import { cacheSessionGeneration } from '../session/cacheSession';
import { currentAccountKey, detailQuery, listQuery, resourceKeys, accessVersion, retryApiQuery, isCurrentMutation, invalidateResourceChange, type QueryScope } from './resourceQueries';
import { canReadResource } from '../session/resourceAccess';
import { allPages } from '../../shared/api/pagination';
import { resourcePage, type ResourceResponses } from '../../shared/api/resourceApi';

export function useQueryScope() {
  const account = useCurrentUser();
  const auth = useAuthentication();
  const scope: QueryScope = { mode: auth.mode, subject: auth.identity?.subject ?? '',
    user: account.data ?? { active: false, permissions: [], maxAssignableRoleLevel: 0 } };
  return { scope, enabled: auth.authenticated && !auth.signingOut && account.isSuccess
    && typeof account.data?.id === 'number' && account.data.id > 0, api: useApiClient() };
}

export function useResourceOptions<K extends ResourceName>(resource: K, filters: ResourceListRequest<K>, enabled = true) {
  const { scope, enabled: ready, api } = useQueryScope();
  return useQuery({
    queryKey: [...resourceKeys.resource(scope, resource), accessVersion(scope.user), 'options', filters],
    enabled: ready && enabled && canReadResource(scope.user, resource), retry: retryApiQuery,
    queryFn: ({ signal }) => {
      if (!canReadResource(scope.user, resource)) throw new ApiError(translate('access.actionDenied'), 403, 'ACCESS_DENIED');
      if (resource === 'roles') return api.get<ResourceResponses[K][]>('/api/roles', { signal });
      return allPages((page, size, pageSignal) => resourcePage(api, resource, { ...filters, page, size }, pageSignal), signal);
    },
  });
}

export function useResourceList<K extends ResourceName>(resource: K, request: ResourceListRequest<K>, enabled = true) {
  const context = useQueryScope();
  const options = listQuery(context.api, context.scope, resource, request);
  return useQuery({ ...options, enabled: enabled && context.enabled && options.enabled });
}
export function useResourceDetail<K extends ResourceName>(resource: K, id: number, enabled = true) {
  const context = useQueryScope();
  const options = detailQuery(context.api, context.scope, resource, id);
  return useQuery({ ...options, enabled: enabled && context.enabled && options.enabled });
}

interface ResourceMutationOptions<Variables, Result> {
  canMutate: (user: QueryScope['user'], variables: Variables) => boolean;
  mutationFn: (api: ApiClient, variables: Variables, user: QueryScope['user']) => Promise<Result>;
  onSuccess?: (result: Result, variables: Variables) => void;
  onError?: (error: Error) => void;
}

export function useResourceMutation<Variables, Result>(resource: ResourceName, options: ResourceMutationOptions<Variables, Result>) {
  const { scope, enabled, api } = useQueryScope();
  const client = useQueryClient();
  return useMutation({
    onMutate: () => ({ generation: cacheSessionGeneration(client), scope }),
    mutationFn: (variables: Variables) => {
      const user = client.getQueryData<QueryScope['user']>(currentAccountKey(scope));
      if (!enabled || !user || user.id !== scope.user.id || !options.canMutate(user, variables)) {
        throw new ApiError(translate('access.actionDenied'), 403, 'ACCESS_DENIED');
      }
      return options.mutationFn(api, variables, user);
    },
    onSuccess: async (result, variables, context) => {
      if (!context || !isCurrentMutation(client, context.scope, context.generation)) return;
      options.onSuccess?.(result, variables);
      await invalidateResourceChange(client, context.scope, resource);
    },
    onError: (error, _variables, context) => {
      if (context && isCurrentMutation(client, context.scope, context.generation)) options.onError?.(error);
    },
  });
}
