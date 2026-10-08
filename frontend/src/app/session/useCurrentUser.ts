import { useQuery } from '@tanstack/react-query';
import { useAuthentication } from '../authentication/useAuthentication';
import { useApiClient } from '../../shared/api/ApiClientProvider';
import { hasAdminRole } from './hasAdminRole';
import { ApiError } from '../../shared/api/ApiClient';
import { AuthenticationRequiredError } from '../authentication/AuthenticationClient';
import type { components } from '../../shared/api/generated/schema';

export function useCurrentUser() {
  const api = useApiClient();
  const { authenticated, identity, mode, signingOut } = useAuthentication();
  const query = useQuery({
    queryKey: ['current-user', mode, identity?.subject],
    queryFn: ({ signal }) => api.get<components['schemas']['UserResponse']>('/api/users/me', { signal }),
    enabled: authenticated && !signingOut,
    staleTime: 15_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    retry: (count, error) => !(error instanceof AuthenticationRequiredError)
      && !(error instanceof ApiError && error.status < 500) && count < 1,
  });
  return { ...query, isAdmin: authenticated && !query.isError && hasAdminRole(query.data) };
}
