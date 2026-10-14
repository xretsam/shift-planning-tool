import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { useResourceDetail } from '../../app/api/useResourceQueries';
import { paths } from '../../app/router/paths';
import { routeId } from '../../shared/api/listState';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { Alert } from '../../shared/components/ui/Alert';
import { Button } from '../../shared/components/ui/Button';
import { QueryFeedback } from '../../shared/components/ui/QueryFeedback';
import { displayValue, fieldLabel } from '../../shared/i18n/messages';
import { canViewOwnContract } from '../../features/employee-workspace/model/workspace';
import { WorkspaceLinks } from '../../features/employee-workspace/components/WorkspaceLinks';
import '../../features/employee-workspace/styles.css';

export function MyContractDetailPage() {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const id = routeId(useParams().contractId);
  const query = useResourceDetail('contracts', id ?? 0);
  if (!id) return <Alert tone="error">{t('errors.backend.ENTITY_NOT_FOUND')}</Alert>;
  if (query.isPending || query.isError) return <QueryFeedback pending={query.isPending} error={query.error} retry={() => { void query.refetch(); }} />;
  if (!canViewOwnContract(account.data, query.data)) return <Alert tone="error">{t('workspace.ownOnly')}</Alert>;
  const contract = query.data;
  return <>
    <PageHeader eyebrow={t('workspace.myContracts')} title={t('contracts.detailTitle', { id: contract.id })} description={t('workspace.contractDescription')}
      actions={<Link className="button button--secondary button--md" to={paths.myContracts}>{t('workspace.backToContracts')}</Link>} />
    <WorkspaceLinks />
    <Card className="resource-section"><h2>{t('contracts.detailsTitle')}</h2><dl className="resource-details">
      {(['contractType', 'weeklyDays', 'weeklyHours', 'validFrom', 'validTo', 'status'] as const).map(field => <div key={field}><dt>{fieldLabel(field)}</dt><dd>{displayValue(contract[field], field)}</dd></div>)}
    </dl><p className="workspace-readonly">{t('workspace.readOnly')}</p>
      <Button variant="secondary" size="sm" loading={query.isFetching} onClick={() => { void query.refetch(); }}>{t('admin.refresh')}</Button>
    </Card>
  </>;
}
