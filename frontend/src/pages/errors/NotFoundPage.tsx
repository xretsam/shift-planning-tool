import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { paths } from '../../app/router/paths';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { EmptyState } from '../../shared/components/ui/EmptyState';

export function NotFoundPage() {
  const { t } = useTranslation();
  return <><PageHeader eyebrow="404" title={t("errors.pageNotFound")} />
    <Card><EmptyState title={t("errors.weCouldnTFindThatPage")} description={t("errors.theAddressMayHaveChangedReturnToYourWorkspace")}
      action={<Link className="button button--primary button--md" to={paths.root}>{t("errors.backToOverview")}</Link>} /></Card>
  </>;
}
