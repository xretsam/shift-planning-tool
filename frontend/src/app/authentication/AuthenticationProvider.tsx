import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import type {
  AuthenticationClient,
  AuthenticationSnapshot,
} from './AuthenticationClient';

export interface AuthenticationContextValue
  extends AuthenticationSnapshot {

  login(): Promise<void>;
  logout(): Promise<void>;
}

export const AuthenticationContext =
  createContext<
    AuthenticationContextValue | null
  >(null);

interface AuthenticationProviderProps
  extends PropsWithChildren {

  client: AuthenticationClient;
}

export function AuthenticationProvider({
  client,
  children,
}: AuthenticationProviderProps) {
  const [snapshot, setSnapshot] =
    useState<AuthenticationSnapshot>(
      client.getSnapshot,
    );

  useEffect(() => {
    return client.subscribe(setSnapshot);
  }, [client]);

  const login = useCallback(async () => {
    await client.login({
      redirectUri: window.location.href,
    });
  }, [client]);

  const logout = useCallback(async () => {
    await client.logout({
      redirectUri: window.location.origin,
    });
  }, [client]);

  const contextValue =
    useMemo<AuthenticationContextValue>(
      () => ({
        ...snapshot,
        login,
        logout,
      }),
      [snapshot, login, logout],
    );

  return (
    <AuthenticationContext.Provider
      value={contextValue}
    >
      {children}
    </AuthenticationContext.Provider>
  );
}
