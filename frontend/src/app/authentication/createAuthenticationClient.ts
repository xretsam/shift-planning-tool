import { translate as t } from '../../shared/i18n/i18n.ts';
import type {
  AuthenticationClient,
  AuthenticationMode,
} from './AuthenticationClient';

import {
  KeycloakAuthenticationClient,
} from './keycloak/KeycloakAuthenticationClient';

import {
  StubAuthenticationClient,
} from './stub/StubAuthenticationClient';
import { developmentAccountChoices, type DevelopmentAccountStorage } from './stub/developmentAccounts';

function tabStorage(): DevelopmentAccountStorage | undefined {
  try { return window.sessionStorage; } catch { return undefined; }
}

function requireEnvironmentValue(
  name: string,
  value: string | undefined,
): string {
  const normalized = value?.trim();

  if (!normalized) {
    throw new Error(
      t("authentication.requiredEnvironmentVariableNameIsMissing", { name: name }),
    );
  }

  return normalized;
}

export function createAuthenticationClient():
  AuthenticationClient {

  const mode =
    requireEnvironmentValue(
      'VITE_AUTH_MODE',
      import.meta.env.VITE_AUTH_MODE,
    ) as AuthenticationMode;

  switch (mode) {
    case 'keycloak':
      return new KeycloakAuthenticationClient({
        url: requireEnvironmentValue(
          'VITE_KEYCLOAK_URL',
          import.meta.env.VITE_KEYCLOAK_URL,
        ),
        realm: requireEnvironmentValue(
          'VITE_KEYCLOAK_REALM',
          import.meta.env.VITE_KEYCLOAK_REALM,
        ),
        clientId: requireEnvironmentValue(
          'VITE_KEYCLOAK_CLIENT_ID',
          import.meta.env.VITE_KEYCLOAK_CLIENT_ID,
        ),
      });

    case 'stub': {
      if (import.meta.env.PROD) {
        throw new Error(
          t("authentication.stubAuthenticationCannotBeEnabledInProduction"),
        );
      }

      const configured = {
        subject: requireEnvironmentValue(
          'VITE_STUB_SUBJECT',
          import.meta.env.VITE_STUB_SUBJECT,
        ),
        email: requireEnvironmentValue(
          'VITE_STUB_EMAIL',
          import.meta.env.VITE_STUB_EMAIL,
        ),
        username:
          import.meta.env.VITE_STUB_USERNAME,
      };
      return new StubAuthenticationClient(configured, import.meta.env.DEV
        ? { accounts: developmentAccountChoices(configured), storage: tabStorage() } : undefined);
    }

    default:
      throw new Error(
        t("authentication.unsupportedAuthenticationModeMode", { mode: mode }),
      );
  }
}
