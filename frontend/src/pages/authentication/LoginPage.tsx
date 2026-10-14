import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthentication } from '../../app/authentication/useAuthentication';
import { normalizeInternalPath, readAuthenticationReturnPath, saveAuthenticationReturnPath } from '../../app/authentication/authenticationNavigation';
import { paths } from '../../app/router/paths';
import { Card } from '../../shared/components/ui/Card';
import { Button } from '../../shared/components/ui/Button';
import { Alert } from '../../shared/components/ui/Alert';
import { Icon } from '../../shared/components/ui/Icon';
import { DevelopmentAccountSelector } from '../../app/authentication/stub/DevelopmentAccountSelector';

interface LoginLocationState { from?: string; authenticationFailed?: boolean; }

export function LoginPage() {
  const { t } = useTranslation();
  const { mode, authenticated, login, sessionExpired } = useAuthentication();
  const location = useLocation();
  const [loginPending, setLoginPending] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const state = location.state as LoginLocationState | null;
  const authenticationFailed = state?.authenticationFailed || new URLSearchParams(location.search).get('signin') === 'failed';
  const returnPath = normalizeInternalPath(state?.from ?? (authenticationFailed ? readAuthenticationReturnPath() : undefined));

  if (authenticated) return <Navigate to={returnPath} replace />;

  async function handleLogin() {
    setLoginPending(true);
    setLoginError(null);
    saveAuthenticationReturnPath(returnPath);
    try {
      await login({ redirectUri: `${window.location.origin}${paths.authenticationCallback}` });
    } catch {
      setLoginPending(false);
      setLoginError(t("authentication.authenticationFailedPleaseTryAgain"));
    }
  }

  return <main className="auth-page">
    <Card className="auth-card">
      <div className="auth-brand"><span className="brand__mark"><Icon name="calendar" size={23} /></span>{t("common.brand")}</div>
      <h1>{t("authentication.welcomeToYourWorkspace")}</h1>
      <p>{t("authentication.signInToKeepYourPeopleAndTheirPlans")}</p>
      <DevelopmentAccountSelector />
      {sessionExpired && <Alert>{t("authentication.yourSessionHasEndedSignInAgainToContinue")}</Alert>}
      {authenticationFailed && <Alert tone="error">{t("authentication.signInWasnTCompletedPleaseTryAgain")}</Alert>}
      {loginError && <Alert tone="error">{loginError}</Alert>}
      <Button onClick={() => { void handleLogin(); }} loading={loginPending}>
        {loginPending ? t("authentication.signingIn") : mode === 'stub' ? t("authentication.continueWithDevelopmentAccount") : t("authentication.signIn")}
        {!loginPending && <Icon name="arrow" size={18} />}
      </Button>
      <p className="auth-footer">{mode === 'stub' ? t("authentication.localDevelopmentWorkspace") : t("authentication.useYourOrganizationAccountToContinue")}</p>
    </Card>
  </main>;
}
