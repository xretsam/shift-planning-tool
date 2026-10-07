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
    AuthenticationRedirectOptions,
    AuthenticationSnapshot,

} from './AuthenticationClient';
export interface AuthenticationContextValue
    extends AuthenticationSnapshot {

    login(options?: AuthenticationRedirectOptions): Promise<void>;

    logout(options?: AuthenticationRedirectOptions): Promise<void>;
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

    const login = useCallback(
        ( options?: AuthenticationRedirectOptions,) => {
            return client.login(options);
        },
        [client],
    );

    const logout = useCallback(
        ( options?: AuthenticationRedirectOptions,) => {
            return client.logout(options);
        },
        [client],
    );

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
