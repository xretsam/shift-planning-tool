import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthentication } from '../../app/authentication/useAuthentication';
import { normalizeInternalPath, saveAuthenticationReturnPath } from '../../app/authentication/authenticationNavigation';
import { paths } from '../../app/router/paths';
import { Card } from '../../shared/components/ui/Card';
import { Button } from '../../shared/components/ui/Button';
import { Alert } from '../../shared/components/ui/Alert';
import { Icon } from '../../shared/components/ui/Icon';

interface LoginLocationState { from?: string; }

export function LoginPage() {
  const { mode, authenticated, login } = useAuthentication();
  const location = useLocation();
  const [loginPending, setLoginPending] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const returnPath = normalizeInternalPath((location.state as LoginLocationState | null)?.from);

  if (authenticated) return <Navigate to={returnPath} replace />;

  async function handleLogin() {
    setLoginPending(true);
    setLoginError(null);
    saveAuthenticationReturnPath(returnPath);
    try {
      await login({ redirectUri: `${window.location.origin}${paths.authenticationCallback}` });
    } catch (error) {
      setLoginPending(false);
      setLoginError(error instanceof Error ? error.message : 'Authentication failed. Please try again.');
    }
  }

  return <main className="auth-page">
    <Card className="auth-card">
      <div className="auth-brand"><span className="brand__mark"><Icon name="calendar" size={23} /></span>Shift Planning</div>
      <h1>Welcome to your workspace</h1>
      <p>Sign in to keep your people and their plans together.</p>
      {loginError && <Alert tone="error">{loginError}</Alert>}
      <Button onClick={() => { void handleLogin(); }} loading={loginPending}>
        {loginPending ? 'Signing in…' : mode === 'stub' ? 'Continue with development account' : 'Sign in'}
        {!loginPending && <Icon name="arrow" size={18} />}
      </Button>
      <p className="auth-footer">{mode === 'stub' ? 'Local development workspace' : 'Use your organization account to continue.'}</p>
    </Card>
  </main>;
}
