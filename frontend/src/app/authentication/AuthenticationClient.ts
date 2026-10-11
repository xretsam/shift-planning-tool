import { translate as t } from '../../shared/i18n/i18n.ts';
export type AuthenticationMode = 'keycloak' | 'stub';

export interface AuthenticationIdentity {
    subject: string;
    email?: string;
    username?: string;
}

export interface AuthenticationSnapshot {
    mode: AuthenticationMode;
    authenticated: boolean;
    identity: AuthenticationIdentity | null;
}

export interface AuthenticationRedirectOptions {
    redirectUri?: string;
}


export type AuthenticationListener = (
  snapshot: AuthenticationSnapshot,
) => void;


export interface RequestAuthenticator {
  authorizeRequest(headers: Headers): Promise<void>;
  /** Called when the backend rejects the credentials used for a request. */
  handleUnauthorized?(headers: Headers): void;
}

export interface AuthenticationClient 
    extends RequestAuthenticator {
        
    initialize(): Promise<void>;

    getSnapshot(): AuthenticationSnapshot;

    subscribe(listener: AuthenticationListener): () => void;

    login (options?: AuthenticationRedirectOptions) : Promise<void>;

    logout(options?: AuthenticationRedirectOptions): Promise<void>;
}

export class AuthenticationRequiredError extends Error {
  constructor(message = t("authentication.authenticationIsRequired")) {
    super(message);
    this.name = 'AuthenticationRequiredError';
  }
}
