import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router-dom';
import { useCurrentUser } from '../session/useCurrentUser';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { Button } from '../../shared/components/ui/Button';

export function AdminRoute() {
  const { t } = useTranslation();
  const account = useCurrentUser();
  if (account.isPending) return <p role="status">{t("common.checkingAdministratorAccess")}</p>;
  if (account.isError) return <Card><EmptyState icon="shield" title={t("common.unableToVerifyAccess")}
    description={t("common.yourApplicationAccountCouldNotBeLoadedCheckThat")}
    action={<Button onClick={() => { void account.refetch(); }}>{t("common.retry")}</Button>} /></Card>;
  if (!account.isAdmin) return <><PageHeader title={t("common.administratorAccessRequired")} />
    <Card><EmptyState icon="shield" title={t("common.thisWorkspaceIsRestricted")}
      description={t("common.onlyASystemAdministratorCanUseTheAdminData")} /></Card></>;
  return <Outlet />;
}
