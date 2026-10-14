import { useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { useResourceList } from '../../app/api/useResourceQueries';
import { paths } from '../../app/router/paths';
import { updateListParams } from '../../shared/api/listState';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { Alert } from '../../shared/components/ui/Alert';
import { Button } from '../../shared/components/ui/Button';
import { SelectField, TextField } from '../../shared/components/ui/FormField';
import { FilterForm } from '../../shared/components/ui/FilterForm';
import { DataTable } from '../../shared/components/ui/DataTable';
import { Pagination } from '../../shared/components/ui/Pagination';
import { QueryFeedback } from '../../shared/components/ui/QueryFeedback';
import { Badge } from '../../shared/components/ui/Badge';
import { displayValue } from '../../shared/i18n/messages';
import { useActiveContract } from '../../features/contracts/api/useContractQueries';
import { contractListRequest, contractStatuses, contractTypes } from '../../features/contracts/model/contracts';
import { validDate, utcToday } from '../../features/shift-planning/model/planning';
import { canViewMyContracts, canViewOwnContract } from '../../features/employee-workspace/model/workspace';
import { WorkspaceLinks } from '../../features/employee-workspace/components/WorkspaceLinks';
import '../../features/employee-workspace/styles.css';

export function MyContractsPage() {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const request = useMemo(() => contractListRequest(params, account.data?.id ?? 0), [params, account.data?.id]);
  const allowed = canViewMyContracts(account.data);
  const validFilters = (!params.get('status') || contractStatuses.some(status => status === params.get('status')))
    && (!params.get('contractType') || contractTypes.some(type => type === params.get('contractType')));
  const history = useResourceList('contracts', request, allowed && validFilters);
  const date = params.get('contractDate') ?? utcToday();
  const active = useActiveContract(allowed ? account.data : undefined, date);
  const rows = (history.data?.content ?? []).filter(contract => canViewOwnContract(account.data, contract));
  const values = { status: params.get('status') ?? '', contractType: params.get('contractType') ?? '' };
  useEffect(() => {
    if (history.data && request.page! > Math.max(0, history.data.totalPages - 1)) setParams(updateListParams(params, { page: Math.max(0, history.data.totalPages - 1) }), { replace: true });
  }, [history.data, request.page, params, setParams]);
  return <>
    <PageHeader eyebrow={t('workspace.personal')} title={t('workspace.myContracts')} description={t('workspace.contractDescription')} />
    <WorkspaceLinks />
    <Card className="resource-section"><h2>{t('contracts.activeTitle')}</h2><p className="resource-description">{t('contracts.activeDescription')}</p>
      <div className="resource-inline-form"><TextField label={t('contracts.activeDate')} required type="date" value={date} onChange={event => setParams(updateListParams(params, { contractDate: event.target.value }), { replace: true })} /></div>
      {!validDate(date) ? <Alert>{t('contracts.selectDate')}</Alert> : active.isError ? <QueryFeedback error={active.error} retry={() => { void active.refetch(); }} />
        : active.isPending ? <QueryFeedback pending retry={() => { void active.refetch(); }} /> : active.data && canViewOwnContract(account.data, active.data) ? <>
          <Link className="resource-link" to={paths.myContractDetail(active.data.id!)}>{displayValue(active.data.contractType, 'contractType')}</Link>
          <p className="resource-description">{t('contracts.activeSummary', { from: active.data.validFrom, to: active.data.validTo, days: active.data.weeklyDays, hours: active.data.weeklyHours })}</p>
        </> : active.data ? <Alert tone="error">{t('workspace.ownOnly')}</Alert> : <p>{t('contracts.noActive')}</p>}
    </Card>
    <div className="resource-heading"><h2>{t('contracts.historyTitle')}</h2><Button variant="secondary" size="sm" loading={history.isFetching} onClick={() => { if (validFilters) void history.refetch(); if (validDate(date)) void active.refetch(); }}>{t('admin.refresh')}</Button></div>
    <Card className="resource-toolbar"><FilterForm key={JSON.stringify(values)} values={values} fields={[
      { name: 'status', label: t('admin.status'), type: 'select', options: contractStatuses.map(status => ({ value: status, label: displayValue(status, 'status') })) },
      { name: 'contractType', label: t('admin.contractType'), type: 'select', options: contractTypes.map(type => ({ value: type, label: displayValue(type, 'contractType') })) },
    ]} onApply={filters => setParams(updateListParams(params, { ...filters, page: 0 }))} /></Card>
    {!allowed || !validFilters ? <Alert tone="error">{t('workspace.invalidFilters')}</Alert> : <>
      <p className="resource-description" role="status">{history.isPending ? t('common.loadingRecords') : t('contracts.count', { count: history.data?.totalElements ?? 0 })}</p>
      {history.isError ? <QueryFeedback error={history.error} retry={() => { void history.refetch(); }} /> : <DataTable caption={t('contracts.historyTitle')} rows={rows} rowKey={contract => contract.id!} loading={history.isPending} emptyMessage={t('contracts.empty')} columns={[
        { key: 'type', header: t('admin.contractType'), cell: contract => <Link className="resource-link" to={paths.myContractDetail(contract.id!)}>{displayValue(contract.contractType, 'contractType')}</Link> },
        { key: 'hours', header: t('admin.hoursWeek'), cell: contract => displayValue(contract.weeklyHours) },
        { key: 'days', header: t('admin.daysPerWeek'), cell: contract => displayValue(contract.weeklyDays) },
        { key: 'from', header: t('admin.validFrom'), cell: contract => displayValue(contract.validFrom) },
        { key: 'to', header: t('admin.validUntil'), cell: contract => displayValue(contract.validTo) },
        { key: 'status', header: t('admin.status'), cell: contract => <Badge>{displayValue(contract.status, 'status')}</Badge> },
      ]} />}
      <div className="resource-pagination"><SelectField label={t('admin.rowsPerPage')} value={request.size} onChange={event => setParams(updateListParams(params, { size: Number(event.target.value), page: 0 }))}>{[10, 20, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}</SelectField>
        <Pagination page={request.page!} totalPages={history.data?.totalPages ?? 0} disabled={history.isFetching || history.isError} onPageChange={page => setParams(updateListParams(params, { page }))} /></div>
    </>}
  </>;
}
