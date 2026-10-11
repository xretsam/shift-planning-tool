import { translate as t } from '../i18n/i18n.ts';
import {
  createContext,
  useContext,
  type PropsWithChildren,
} from 'react';

import type { ApiClient } from './ApiClient';

const ApiClientContext =
  createContext<ApiClient | null>(null);

interface ApiClientProviderProps
  extends PropsWithChildren {

  client: ApiClient;
}

export function ApiClientProvider({
  client,
  children,
}: ApiClientProviderProps) {
  return (
    <ApiClientContext.Provider value={client}>
      {children}
    </ApiClientContext.Provider>
  );
}

export function useApiClient(): ApiClient {
  const client = useContext(ApiClientContext);

  if (client === null) {
    throw new Error(
      t("common.useapiclientMustBeUsedInsideApiclientprovider"),
    );
  }

  return client;
}
