import { translate as t } from '../../../shared/i18n/i18n.ts';
import Keycloak, {
    type KeycloakConfig,
    type KeycloakTokenParsed,
} from 'keycloak-js';

import { BaseAuthenticationClient } from '../BaseAuthenticationClient.ts';
import { 
    AuthenticationRequiredError,
    type AuthenticationRedirectOptions,
    type AuthenticationSnapshot} from '../AuthenticationClient.ts';

interface SptTokenParsed extends KeycloakTokenParsed {
  sub?: string;
  email?: string;
  preferred_username?: string;
}

export class KeycloakAuthenticationClient
  extends BaseAuthenticationClient {

  private readonly keycloak: Keycloak;

  constructor(config: KeycloakConfig, keycloak?: Keycloak) {
    super({
      mode: 'keycloak',
      authenticated: false,
      identity: null,
    });

    this.keycloak = keycloak ?? new Keycloak(config);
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
    } catch {
      this.keycloak.clearToken();
      this.publishCurrentSnapshot();

      throw new AuthenticationRequiredError(
        t("authentication.keycloakSessionCouldNotBeRefreshed"),
      );
    }

    const token = this.keycloak.token;

    if (!token) {
      this.publishCurrentSnapshot();

      throw new AuthenticationRequiredError(
        t("authentication.keycloakDidNotProvideAnAccessToken"),
      );
    }

    headers.set(
      'Authorization',
      `Bearer ${token}`,
    );
  }

  override handleUnauthorized(headers: Headers): void {
    // A late response for a replaced token must not end the newer session.
    if (headers.get('Authorization') === `Bearer ${this.keycloak.token}`) {
      this.expireSession();
    }
  }

  protected override expireSession(): void {
    this.keycloak.clearToken();
    this.publishCurrentSnapshot();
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
      this.expireSession();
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
      authenticated: Boolean(token?.sub),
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
