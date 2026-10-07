import {
  createAuthenticationClient,
} from '../authentication/createAuthenticationClient';

import {
  ApiClient,
} from '../../shared/api/ApiClient';

export interface AppServices {
  authentication:
    ReturnType<
      typeof createAuthenticationClient
    >;

  api: ApiClient;
}

export function createAppServices():
  AppServices {

  const authentication =
    createAuthenticationClient();

  const api = new ApiClient(
    import.meta.env.DEV ? '' : (import.meta.env.VITE_API_URL ?? ''),
    authentication,
  );

  return {
    authentication,
    api,
  };
}
