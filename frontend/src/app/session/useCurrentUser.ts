import { useQuery } from '@tanstack/react-query';
import { useAuthentication } from '../authentication/useAuthentication';
import { useApiClient } from '../../shared/api/ApiClientProvider';
import { hasAdminRole } from './hasAdminRole';
import { ApiError } from '../../shared/api/ApiClient';
import type { components } from '../../shared/api/generated/schema';

export function useCurrentUser() {
  const api = useApiClient();
  const { authenticated, identity } = useAuthentication();
  const query = useQuery({
    queryKey: ['current-user', identity?.subject],
    queryFn: ({ signal }) => api.get<components['schemas']['UserResponse']>('/api/users/me', { signal }),
    enabled: authenticated,
    staleTime: 15_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    retry: (count, error) => !(error instanceof ApiError && [400, 401, 403].includes(error.status)) && count < 1,
  });
  return { ...query, isAdmin: authenticated && !query.isError && hasAdminRole(query.data) };
}
