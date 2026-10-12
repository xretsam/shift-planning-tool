import { useTranslation } from 'react-i18next';
import { Link, Outlet } from 'react-router-dom';
import { useCurrentUser } from '../session/useCurrentUser';
import { canAccessFeature, type Feature } from './featureAccess';
import { paths } from './paths';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { Button } from '../../shared/components/ui/Button';

export function FeatureRoute({ feature }: { feature: Feature }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  if (account.isPending) return <p role="status">{t('access.checking')}</p>;
  if (account.isError) return <Card><EmptyState icon="shield" title={t('common.unableToVerifyAccess')}
    description={t('access.loadFailed')}
    action={<Button onClick={() => { void account.refetch(); }}>{t('common.retry')}</Button>} /></Card>;
  if (!canAccessFeature(account.data, feature)) return <>
    <PageHeader title={t('access.deniedTitle')} />
    <Card><EmptyState icon="shield" title={t('access.deniedHeading')} description={t('access.deniedDescription')}
      action={<Link to={paths.root} className="button button--secondary button--md">{t('errors.backToOverview')}</Link>} /></Card>
  </>;
  return <Outlet />;
}
