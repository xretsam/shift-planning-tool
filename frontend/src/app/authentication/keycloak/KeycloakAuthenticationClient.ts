import Keycloak, {
    type KeycloakConfig,
    type KeycloakTokenParsed,
} from 'keycloak-js';

import { BaseAuthenticationClient } from '../BaseAuthenticationClient';
import { 
    AuthenticationRequiredError,
    type AuthenticationRedirectOptions,
    type AuthenticationSnapshot} from '../AuthenticationClient';

interface SptTokenParsed extends KeycloakTokenParsed {
  sub?: string;
  email?: string;
  preferred_username?: string;
}

export class KeycloakAuthenticationClient
  extends BaseAuthenticationClient {

  private readonly keycloak: Keycloak;

  constructor(config: KeycloakConfig) {
    super({
      mode: 'keycloak',
      authenticated: false,
      identity: null,
    });

    this.keycloak = new Keycloak(config);
    this.registerCallbacks();
  }

  protected async initializeClient(): Promise<void> {
    await this.keycloak.init({
      onLoad: 'check-sso',
      pkceMethod: 'S256',
    });

    this.publishCurrentSnapshot();
  }

  async login(
    options: AuthenticationRedirectOptions = {},
  ): Promise<void> {
    await this.keycloak.login({
      redirectUri:
        options.redirectUri ?? window.location.href,
    });
  }

  async logout(
    options: AuthenticationRedirectOptions = {},
  ): Promise<void> {
    await this.keycloak.logout({
      redirectUri:
        options.redirectUri ?? window.location.origin,
    });
  }

  async authorizeRequest(
    headers: Headers,
  ): Promise<void> {
    if (!this.keycloak.authenticated) {
      throw new AuthenticationRequiredError();
    }

    try {
      await this.keycloak.updateToken(30);
    } catch (cause) {
      this.keycloak.clearToken();
      this.publishCurrentSnapshot();

      throw new AuthenticationRequiredError(
        'Keycloak session could not be refreshed',
        // { cause },
      );
    }

    const token = this.keycloak.token;

    if (!token) {
      this.publishCurrentSnapshot();

      throw new AuthenticationRequiredError(
        'Keycloak did not provide an access token',
      );
    }

    headers.set(
      'Authorization',
      `Bearer ${token}`,
    );
  }

  private registerCallbacks(): void {
    this.keycloak.onAuthSuccess = () => {
      this.publishCurrentSnapshot();
    };

    this.keycloak.onAuthRefreshSuccess = () => {
      this.publishCurrentSnapshot();
    };

    this.keycloak.onAuthLogout = () => {
      this.publishCurrentSnapshot();
    };

    this.keycloak.onAuthError = () => {
      this.publishCurrentSnapshot();
    };

    this.keycloak.onTokenExpired = () => {
      void this.refreshExpiredToken();
    };
  }

  private async refreshExpiredToken(): Promise<void> {
    try {
      await this.keycloak.updateToken(30);
    } catch {
      this.keycloak.clearToken();
    }

    this.publishCurrentSnapshot();
  }

  private publishCurrentSnapshot(): void {
    this.publish(this.createSnapshot());
  }

  private createSnapshot(): AuthenticationSnapshot {
    if (!this.keycloak.authenticated) {
      return {
        mode: 'keycloak',
        authenticated: false,
        identity: null,
      };
    }

    const token =
      this.keycloak.tokenParsed as
        | SptTokenParsed
        | undefined;

    return {
      mode: 'keycloak',
      authenticated: true,
      identity: token?.sub
        ? {
            subject: token.sub,
            email: token.email,
            username: token.preferred_username,
          }
        : null,
    };
  }
}
