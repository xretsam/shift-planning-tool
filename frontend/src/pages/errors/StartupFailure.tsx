import { useTranslation } from 'react-i18next';
import { Card } from '../../shared/components/ui/Card';
import { Button } from '../../shared/components/ui/Button';
import { paths } from '../../app/router/paths';

export function StartupFailure() {
  const { t } = useTranslation();
  return <main className="auth-page"><Card className="auth-card">
    <h1>{t("errors.weCouldnTStartYourSession")}</h1>
    <p>{t("errors.checkYourConnectionAndTryAgainIfSignIn")}</p>
    <Button onClick={() => {
      if (window.location.pathname === paths.authenticationCallback) window.location.replace(`${paths.login}?signin=failed`);
      else window.location.reload();
    }}>{t("common.tryAgain")}</Button>
  </Card></main>;
}
