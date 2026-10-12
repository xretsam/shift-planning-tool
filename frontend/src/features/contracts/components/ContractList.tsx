import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useResourceList, useResourceOptions } from '../../../app/api/useResourceQueries';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { paths } from '../../../app/router/paths';
import { updateListParams } from '../../../shared/api/listState';
import { Card } from '../../../shared/components/ui/Card';
import { Button } from '../../../shared/components/ui/Button';
import { Alert } from '../../../shared/components/ui/Alert';
import { DataTable } from '../../../shared/components/ui/DataTable';
import { FilterForm, type FilterField } from '../../../shared/components/ui/FilterForm';
import { SelectField } from '../../../shared/components/ui/FormField';
import { Pagination } from '../../../shared/components/ui/Pagination';
import { QueryFeedback } from '../../../shared/components/ui/QueryFeedback';
import { Badge } from '../../../shared/components/ui/Badge';
import { displayValue, valueLabel } from '../../../shared/i18n/messages';
import type { Employee } from '../../employees/model/employees';
import { ContractFormDialog } from './ContractFormDialog';
import { DeleteContractDialog } from './DeleteContractDialog';
import { contractListRequest, contractStatuses, contractTypes, canManageContracts, type Contract } from '../model/contracts';

export function ContractList({ employee }: { employee?: Employee }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const prefix = employee ? 'contracts.' : '';
  const request = useMemo(() => contractListRequest(params, employee?.id, prefix), [params, employee?.id, prefix]);
  const query = useResourceList('contracts', request);
  const employees = useResourceOptions('users', {});
  const [dialog, setDialog] = useState<{ kind: 'create' | 'edit' | 'delete'; contract?: Contract } | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fields: FilterField[] = [
    ...(!employee ? [{ name: 'userId', label: t('account.employee'), type: 'select' as const, options: (employees.data ?? []).map(user => ({ value: String(user.id), label: user.fullName ?? '' })) }] : []),
    { name: 'status', label: t('admin.status'), type: 'select', options: contractStatuses.map(status => ({ value: status, label: valueLabel(status) })) },
    { name: 'contractType', label: t('admin.contractType'), type: 'select', options: contractTypes.map(type => ({ value: type, label: valueLabel(type) })) },
  ];
  const values = Object.fromEntries(fields.map(field => [field.name, params.get(`${prefix}${field.name}`) ?? '']));
  useEffect(() => {
    if (query.data && request.page! > Math.max(0, query.data.totalPages - 1)) setParams(updateListParams(params, { page: Math.max(0, query.data.totalPages - 1) }, prefix), { replace: true });
  }, [query.data, request.page, params, prefix, setParams]);
  const columns = [
    ...(!employee ? [{ key: 'employee', header: t('account.employee'), cell: (contract: Contract) => <Link className="resource-link" to={paths.userDetail(contract.userId!)}>{displayValue(contract.userFullName)}</Link> }] : []),
    { key: 'type', header: t('admin.contractType'), cell: (contract: Contract) => <Link className="resource-link" to={paths.contractDetail(contract.id!)}>{valueLabel(contract.contractType ?? '')}</Link> },
    { key: 'hours', header: t('admin.hoursWeek'), cell: (contract: Contract) => displayValue(contract.weeklyHours) },
    { key: 'from', header: t('admin.validFrom'), cell: (contract: Contract) => displayValue(contract.validFrom) },
    { key: 'to', header: t('admin.validUntil'), cell: (contract: Contract) => displayValue(contract.validTo) },
    { key: 'status', header: t('admin.status'), cell: (contract: Contract) => <Badge tone={contract.status === 'ACTIVE' ? 'success' : 'neutral'}>{valueLabel(contract.status ?? '')}</Badge> },
    ...(canManageContracts(account.data, employee) ? [{ key: 'actions', header: t('departments.actions'), cell: (contract: Contract) => {
      const owner = employee?.id === contract.userId ? employee : employees.data?.find(user => user.id === contract.userId) ?? { id: contract.userId, active: true, permissions: [], maxAssignableRoleLevel: 0 };
      return canManageContracts(account.data, owner) ? <div className="resource-actions">
        <Button size="sm" variant="secondary" aria-label={t('contracts.editNamed', { id: contract.id })} onClick={() => { setSuccess(null); setDialog({ kind: 'edit', contract }); }}>{t('admin.editRecord')}</Button>
        <Button size="sm" variant="ghost" aria-label={t('contracts.deleteNamed', { id: contract.id })} onClick={() => { setSuccess(null); setDialog({ kind: 'delete', contract }); }}>{t('departments.deleteAction')}</Button>
      </div> : null;
    } }] : []),
  ];
  return <>
    {success && <Alert tone="success">{success}</Alert>}
    <div className="resource-heading"><h2>{t(employee ? 'contracts.historyTitle' : 'navigation.contracts')}</h2>
      <div className="resource-actions"><Button size="sm" variant="secondary" loading={query.isFetching} onClick={() => { void query.refetch(); }}>{t('admin.refresh')}</Button>
        {canManageContracts(account.data, employee) && <Button onClick={() => { setSuccess(null); setDialog({ kind: 'create' }); }}>{t('contracts.createAction')}</Button>}</div>
    </div>
    <Card className="resource-toolbar"><FilterForm key={JSON.stringify(values)} fields={fields} values={values}
      onApply={filters => setParams(updateListParams(params, { ...filters, page: 0 }, prefix))} /></Card>
    {employees.isError && <Alert>{t('contracts.employeeChoicesFailed')}</Alert>}
    <p className="resource-description" role="status">{query.isPending ? t('common.loadingRecords') : t('contracts.count', { count: query.data?.totalElements ?? 0 })}</p>
    {query.isError ? <QueryFeedback error={query.error} retry={() => { void query.refetch(); }} />
      : <DataTable caption={t('navigation.contracts')} rows={query.data?.content ?? []} columns={columns} rowKey={contract => contract.id!} loading={query.isPending} emptyMessage={t('contracts.empty')} />}
    <div className="resource-pagination"><SelectField label={t('admin.rowsPerPage')} value={request.size} onChange={event => setParams(updateListParams(params, { size: Number(event.target.value), page: 0 }, prefix))}>
      {[10, 20, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}
    </SelectField><Pagination page={request.page!} totalPages={query.data?.totalPages ?? 0} disabled={query.isFetching || query.isError}
      onPageChange={page => setParams(updateListParams(params, { page }, prefix))} /></div>
    {dialog?.kind === 'delete' && dialog.contract ? <DeleteContractDialog contract={dialog.contract} onClose={() => setDialog(null)} onDeleted={() => setSuccess(t('contracts.deleted'))} />
      : dialog && <ContractFormDialog contract={dialog.contract} employee={employee} onClose={() => setDialog(null)} onSaved={() => setSuccess(t('contracts.saved'))} />}
  </>;
}
