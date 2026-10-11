import { translate as t } from '../../shared/i18n/i18n.ts';
import { useContext } from 'react';

import {
  AuthenticationContext,
  type AuthenticationContextValue,
} from './AuthenticationProvider';

export function useAuthentication():
  AuthenticationContextValue {

  const context =
    useContext(AuthenticationContext);

  if (context === null) {
    throw new Error(
      t("authentication.useauthenticationMustBeUsedInsideAuthenticationprovider"),
    );
  }

  return context;
}
