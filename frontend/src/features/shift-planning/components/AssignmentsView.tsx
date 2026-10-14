import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { useResourceList, useResourceOptions } from '../../../app/api/useResourceQueries';
import { paths } from '../../../app/router/paths';
import { routeId, listState, updateListParams } from '../../../shared/api/listState';
import { Card } from '../../../shared/components/ui/Card';
import { Alert } from '../../../shared/components/ui/Alert';
import { Button } from '../../../shared/components/ui/Button';
import { Badge } from '../../../shared/components/ui/Badge';
import { FilterForm } from '../../../shared/components/ui/FilterForm';
import { SelectField } from '../../../shared/components/ui/FormField';
import { DataTable } from '../../../shared/components/ui/DataTable';
import { Pagination } from '../../../shared/components/ui/Pagination';
import { QueryFeedback } from '../../../shared/components/ui/QueryFeedback';
import { displayValue } from '../../../shared/i18n/messages';
import { canViewDepartment, fullStaffingScope, canCancelAssignment, assignmentStatuses, planningFilters, invalidFilters, type Assignment } from '../model/planning';
import { AssignmentCancelDialog } from '../../assignments/components/AssignmentCancelDialog';
import { usePlanningClock } from './usePlanningClock';

export function AssignmentsView() {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const now = usePlanningClock();
  const filters = planningFilters(params);
  const full = fullStaffingScope(account.data, filters.departmentId);
  const status = assignmentStatuses.find(value => value === params.get('status'));
  const request = { ...listState(params), departmentId: filters.departmentId, dateFrom: filters.dateFrom, dateTo: filters.dateTo,
    shiftId: routeId(params.get('shiftId') ?? undefined), assignedUserId: full ? routeId(params.get('assignedUserId') ?? undefined) : account.data?.id, status, sort: ['id,desc'] };
  const allowed = !invalidFilters(params) && canViewDepartment(account.data, request.departmentId)
    && (!params.get('assignedUserId') || full || request.assignedUserId === routeId(params.get('assignedUserId')!));
  const query = useResourceList('shift-assignments', request, allowed);
  const departments = useResourceOptions('departments', {});
  const [cancelling, setCancelling] = useState<Assignment | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const values = Object.fromEntries(['departmentId', 'shiftId', 'assignedUserId', 'status', 'dateFrom', 'dateTo'].map(key => [key, params.get(key) ?? '']));
  useEffect(() => {
    if (query.data && request.page > Math.max(0, query.data.totalPages - 1)) setParams(updateListParams(params, { page: Math.max(0, query.data.totalPages - 1) }), { replace: true });
  }, [query.data, request.page, params, setParams]);
  return <>
    {success && <Alert tone="success">{success}</Alert>}
    {!full && <Alert>{t('planning.partialStaffing')}</Alert>}
    <Card className="resource-toolbar"><FilterForm key={JSON.stringify(values)} values={values} fields={[
      { name: 'departmentId', label: t('admin.department'), type: 'select', options: (departments.data ?? []).filter(row => canViewDepartment(account.data, row.id)).map(row => ({ value: String(row.id), label: row.name ?? '' })) },
      { name: 'shiftId', label: t('admin.shiftId'), type: 'number' },
      { name: 'assignedUserId', label: t('planning.employeeId'), type: 'number', disabled: !full },
      { name: 'status', label: t('admin.status'), type: 'select', options: assignmentStatuses.map(value => ({ value, label: displayValue(value, 'status') })) },
      { name: 'dateFrom', label: t('planning.dateFrom'), type: 'date' }, { name: 'dateTo', label: t('planning.dateTo'), type: 'date' },
    ]} onApply={changes => setParams(updateListParams(params, { ...changes, page: 0 }))} /></Card>
    {!allowed ? <Alert tone="error">{t('planning.invalidFilters')}</Alert> : <>
      <div className="resource-heading"><p role="status">{query.isPending ? t('common.loadingRecords') : t('planning.assignmentCount', { count: query.data?.totalElements ?? 0 })}</p>
        <Button variant="secondary" size="sm" loading={query.isFetching} onClick={() => { void query.refetch(); }}>{t('admin.refresh')}</Button></div>
      {query.isError ? <QueryFeedback error={query.error} retry={() => { void query.refetch(); }} /> : <DataTable caption={t('planning.assignments')} rows={query.data?.content ?? []} rowKey={row => row.id!} loading={query.isPending} emptyMessage={t('planning.noAssignments')} columns={[
        { key: 'shift', header: t('admin.shiftType'), cell: row => row.shiftId && canViewDepartment(account.data, row.departmentId) ? <Link className="resource-link" to={paths.shiftDetail(row.shiftId)}>{row.shiftTypeName}</Link> : displayValue(row.shiftTypeName) },
        { key: 'start', header: t('planning.starts'), cell: row => displayValue(row.shiftStartDateTime, 'shiftStartDateTime') },
        { key: 'end', header: t('planning.endLabel'), cell: row => displayValue(row.shiftEndDateTime, 'shiftEndDateTime') },
        { key: 'department', header: t('admin.department'), cell: row => displayValue(row.departmentName) },
        { key: 'employee', header: t('planning.employee'), cell: row => displayValue(row.assignedUserFullName) },
        { key: 'assigner', header: t('planning.assignedBy'), cell: row => displayValue(row.assignedByUserFullName) },
        { key: 'status', header: t('admin.status'), cell: row => <Badge>{displayValue(row.status, 'status')}</Badge> },
        { key: 'actions', header: t('departments.actions'), cell: row => canCancelAssignment(account.data, row, now) && <Button variant="ghost" size="sm" onClick={() => setCancelling(row)}>{t('planning.cancelAssignment')}</Button> },
      ]} />}
      <div className="resource-pagination"><SelectField label={t('admin.rowsPerPage')} value={request.size} onChange={event => setParams(updateListParams(params, { page: 0, size: Number(event.target.value) }))}>{[10, 20, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}</SelectField>
        <Pagination page={request.page} totalPages={query.data?.totalPages ?? 0} disabled={query.isFetching || query.isError} onPageChange={page => setParams(updateListParams(params, { page }))} /></div>
    </>}
    {cancelling && <AssignmentCancelDialog record={cancelling} onClose={() => setCancelling(null)} onSaved={() => setSuccess(t('planning.assignmentCancelled'))} />}
  </>;
}
