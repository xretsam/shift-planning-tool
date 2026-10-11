import { useTranslation } from 'react-i18next';
import {
  useEffect,
  useState,
} from 'react';

import {
  useNavigate,
} from 'react-router-dom';

import {
  useAuthentication,
} from '../../app/authentication/useAuthentication';

import {
  clearAuthenticationReturnPath,
  readAuthenticationReturnPath,
} from '../../app/authentication/authenticationNavigation';

import {
  paths,
} from '../../app/router/paths';

export function AuthenticationCallbackPage() {
  const { t } = useTranslation();
  const { authenticated } =
    useAuthentication();

  const navigate = useNavigate();

  const [returnPath] =
    useState(readAuthenticationReturnPath);

  useEffect(() => {
    clearAuthenticationReturnPath();

    navigate(
      authenticated
        ? returnPath
        : paths.login,
      {
        replace: true,
        state: authenticated ? undefined : { from: returnPath, authenticationFailed: true },
      },
    );
  }, [
    authenticated,
    navigate,
    returnPath,
  ]);

  return (
    <main className="auth-page">
      <div className="auth-card card" role="status">
        <h1>{t("authentication.signingYouIn")}</h1>
        <p>{t("authentication.openingYourWorkspace")}</p>
      </div>
    </main>
  );
}
