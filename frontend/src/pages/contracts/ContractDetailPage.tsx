import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useResourceDetail } from '../../app/api/useResourceQueries';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { paths } from '../../app/router/paths';
import { routeId } from '../../shared/api/listState';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { Button } from '../../shared/components/ui/Button';
import { Alert } from '../../shared/components/ui/Alert';
import { QueryFeedback } from '../../shared/components/ui/QueryFeedback';
import { displayValue, fieldLabel } from '../../shared/i18n/messages';
import { ContractFormDialog } from '../../features/contracts/components/ContractFormDialog';
import { DeleteContractDialog } from '../../features/contracts/components/DeleteContractDialog';
import { canManageContracts } from '../../features/contracts/model/contracts';

export function ContractDetailPage() {
  const { t } = useTranslation();
  const id = routeId(useParams().contractId);
  const query = useResourceDetail('contracts', id ?? 0);
  const owner = useResourceDetail('users', query.data?.userId ?? 0, Boolean(query.data?.userId));
  const account = useCurrentUser();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saved, setSaved] = useState(false);
  if (!id) return <Alert tone="error">{t('errors.backend.ENTITY_NOT_FOUND')}</Alert>;
  if (query.isPending || query.isError) return <QueryFeedback pending={query.isPending} error={query.error} retry={() => { void query.refetch(); }} />;
  const contract = query.data;
  const editable = owner.isSuccess && canManageContracts(account.data, owner.data);
  return <>
    <PageHeader eyebrow={t('navigation.contracts')} title={t('contracts.detailTitle', { id: contract.id })} description={contract.userFullName}
      actions={<Link className="button button--secondary button--md" to={paths.contracts}>{t('contracts.backToList')}</Link>} />
    {saved && <Alert tone="success">{t('contracts.saved')}</Alert>}
    <Card className="resource-section"><h2>{t('contracts.detailsTitle')}</h2><dl className="resource-details">
      <div><dt>{t('account.employee')}</dt><dd><Link className="resource-link" to={paths.userDetail(contract.userId!)}>{contract.userFullName}</Link></dd></div>
      {(['contractType', 'weeklyDays', 'weeklyHours', 'validFrom', 'validTo', 'status'] as const).map(field => <div key={field}><dt>{fieldLabel(field)}</dt><dd>{displayValue(contract[field], field)}</dd></div>)}
    </dl>{editable && <div className="resource-actions"><Button variant="secondary" onClick={() => setEditing(true)}>{t('admin.editRecord')}</Button>
      <Button variant="ghost" onClick={() => setDeleting(true)}>{t('departments.deleteAction')}</Button></div>}
    </Card>
    {owner.isError && <Alert>{t('contracts.ownerUnavailable')}</Alert>}
    {editing && <ContractFormDialog contract={contract} employee={owner.data} onClose={() => setEditing(false)} onSaved={() => setSaved(true)} />}
    {deleting && <DeleteContractDialog contract={contract} onClose={() => setDeleting(false)} onDeleted={() => navigate(paths.contracts)} />}
  </>;
}
