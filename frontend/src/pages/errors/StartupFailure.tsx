import { Card } from '../../shared/components/ui/Card';
import { Button } from '../../shared/components/ui/Button';
import { paths } from '../../app/router/paths';

export function StartupFailure() {
  return <main className="auth-page"><Card className="auth-card">
    <h1>We couldn’t start your session</h1>
    <p>Check your connection and try again. If sign-in remains unavailable, contact your administrator.</p>
    <Button onClick={() => {
      if (window.location.pathname === paths.authenticationCallback) window.location.replace(`${paths.login}?signin=failed`);
      else window.location.reload();
    }}>Try again</Button>
  </Card></main>;
}
