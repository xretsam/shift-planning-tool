import { useTranslation } from 'react-i18next';
import { createContext, useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AuthenticationClient, AuthenticationRedirectOptions, AuthenticationSnapshot, DevelopmentAccountSelection } from './AuthenticationClient';
import { observeAuthenticationSession } from '../session/observeAuthenticationSession';

export interface AuthenticationContextValue extends AuthenticationSnapshot {
  sessionExpired: boolean;
  signingOut: boolean;
  logoutError: string | null;
  developmentAccounts?: DevelopmentAccountSelection;
  login(options?: AuthenticationRedirectOptions): Promise<void>;
  logout(options?: AuthenticationRedirectOptions): Promise<void>;
}

export const AuthenticationContext = createContext<AuthenticationContextValue | null>(null);

export function AuthenticationProvider({ client, children }: PropsWithChildren<{ client: AuthenticationClient }>) {
  const { t } = useTranslation();
  const queries = useQueryClient();
  const [snapshot, setSnapshot] = useState(client.getSnapshot);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const signingOutRef = useRef(false);

  useEffect(() => observeAuthenticationSession(client, queries, (next, expired) => {
    setSnapshot(next);
    if (next.authenticated) setSessionExpired(false);
    else if (expired) setSessionExpired(true);
  }, () => signingOutRef.current), [client, queries]);

  const login = useCallback((options?: AuthenticationRedirectOptions) => {
    setLogoutError(null);
    return client.login(options);
  }, [client]);

  const logout = useCallback(async (options?: AuthenticationRedirectOptions) => {
    if (signingOutRef.current) return;
    signingOutRef.current = true;
    setSigningOut(true);
    setSessionExpired(false);
    setLogoutError(null);
    await queries.cancelQueries();
    queries.clear();
    try {
      await client.logout(options);
    } catch {
      setLogoutError(t("authentication.weCouldnTSignYouOutPleaseTryAgain"));
    } finally {
      signingOutRef.current = false;
      setSigningOut(false);
    }
  }, [client, queries, t]);

  const developmentAccounts = import.meta.env.DEV && snapshot.mode === 'stub' && !signingOut ? client.developmentAccounts : undefined;
  const value = useMemo(() => ({ ...snapshot, sessionExpired, signingOut, logoutError, login, logout, developmentAccounts }),
    [snapshot, sessionExpired, signingOut, logoutError, login, logout, developmentAccounts]);
  return <AuthenticationContext.Provider value={value}>{children}</AuthenticationContext.Provider>;
}
