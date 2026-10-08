import { Outlet } from 'react-router-dom';
import { useCurrentUser } from '../session/useCurrentUser';
import { accountAccessIssue } from '../session/accountAccess';
import { useAuthentication } from '../authentication/useAuthentication';
import { paths } from './paths';
import { Card } from '../../shared/components/ui/Card';
import { Button } from '../../shared/components/ui/Button';
import { Alert } from '../../shared/components/ui/Alert';

export function AccountRoute() {
  const account = useCurrentUser();
  const { logout, logoutError, signingOut } = useAuthentication();
  if (account.isPending) return <main className="auth-page"><Card className="auth-card" role="status">
    <h1>Opening your workspace</h1><p>Loading your account…</p>
  </Card></main>;
  if (account.isError || account.data?.active !== true) {
    const issue = accountAccessIssue(account.error, account.data?.active);
    return <main className="auth-page"><Card className="auth-card">
      <h1>{issue.title}</h1><p>{issue.message}</p>
      {logoutError && <Alert tone="error">{logoutError}</Alert>}
      <div className="account-actions">
        <Button variant="secondary" loading={account.isFetching} onClick={() => { void account.refetch(); }}>Try again</Button>
        <Button loading={signingOut} onClick={() => { void logout({ redirectUri: `${window.location.origin}${paths.login}` }); }}>Sign out</Button>
      </div>
    </Card></main>;
  }
  return <Outlet />;
}
