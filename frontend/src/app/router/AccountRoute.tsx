import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router-dom';
import { useCurrentUser } from '../session/useCurrentUser';
import { accountAccessIssue } from '../session/accountAccess';
import { useAuthentication } from '../authentication/useAuthentication';
import { paths } from './paths';
import { Card } from '../../shared/components/ui/Card';
import { Button } from '../../shared/components/ui/Button';
import { Alert } from '../../shared/components/ui/Alert';
import { DevelopmentAccountSelector } from '../authentication/stub/DevelopmentAccountSelector';

export function AccountRoute() {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const { logout, logoutError, signingOut } = useAuthentication();
  if (account.isPending) return <main className="auth-page"><Card className="auth-card" role="status">
    <h1>{t("common.openingYourWorkspace")}</h1><p>{t("common.loadingYourAccount")}</p>
  </Card></main>;
  if (account.isError || account.data?.active !== true) {
    const issue = accountAccessIssue(account.error, account.data?.active);
    return <main className="auth-page"><Card className="auth-card">
      <h1>{issue.title}</h1><p>{issue.message}</p>
      <DevelopmentAccountSelector />
      {logoutError && <Alert tone="error">{logoutError}</Alert>}
      <div className="account-actions">
        <Button variant="secondary" loading={account.isFetching} onClick={() => { void account.refetch(); }}>{t("common.tryAgain")}</Button>
        <Button loading={signingOut} onClick={() => { void logout({ redirectUri: `${window.location.origin}${paths.login}` }); }}>{t("common.signOut")}</Button>
      </div>
    </Card></main>;
  }
  return <Outlet />;
}
