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
      'useAuthentication must be used inside AuthenticationProvider',
    );
  }

  return context;
}
