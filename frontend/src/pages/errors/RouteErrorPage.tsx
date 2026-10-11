import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { paths } from '../../app/router/paths';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { Button } from '../../shared/components/ui/Button';

export function RouteErrorPage() {
  const { t } = useTranslation();
  return <><PageHeader title={t("errors.unableToOpenThisPage")} />
    <Card><EmptyState title={t("errors.somethingWentWrong")} description={t("errors.reloadThisPageToTryAgainOrReturnTo")}
      action={<div className="record-actions"><Button onClick={() => window.location.reload()}>{t("errors.reloadPage")}</Button>
        <Link to={paths.root} className="button button--secondary button--md">{t("errors.backToOverview")}</Link></div>} /></Card>
  </>;
}
