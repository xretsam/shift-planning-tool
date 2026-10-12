import { useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { useResourceList } from '../../../app/api/useResourceQueries';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { listState, updateListParams } from '../../../shared/api/listState';
import { Card } from '../../../shared/components/ui/Card';
import { Alert } from '../../../shared/components/ui/Alert';
import { DataTable } from '../../../shared/components/ui/DataTable';
import { Pagination } from '../../../shared/components/ui/Pagination';
import { QueryFeedback } from '../../../shared/components/ui/QueryFeedback';
import { FilterForm } from '../../../shared/components/ui/FilterForm';
import { displayValue, valueLabel } from '../../../shared/i18n/messages';
import { canViewEmployeeAssignments, type Employee } from '../model/employees';
import type { components } from '../../../shared/api/generated/schema';

export function EmployeeAssignments({ employee }: { employee: Employee }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const allowed = canViewEmployeeAssignments(account.data, employee);
  const values = Object.fromEntries(['dateFrom', 'dateTo', 'status'].map(key => [key, params.get(`assignments.${key}`) ?? '']));
  const request = useMemo(() => ({ ...listState(params, 'assignments.'), assignedUserId: employee.id,
    dateFrom: params.get('assignments.dateFrom') || undefined, dateTo: params.get('assignments.dateTo') || undefined,
    status: ['ASSIGNED', 'DECLINED', 'CANCELLED'].includes(params.get('assignments.status') ?? '') ? params.get('assignments.status') as 'ASSIGNED' | 'DECLINED' | 'CANCELLED' : undefined }), [params, employee.id]);
  const query = useResourceList('shift-assignments', request, allowed);
  useEffect(() => { if (query.data && request.page > Math.max(0, query.data.totalPages - 1)) setParams(updateListParams(params, { page: Math.max(0, query.data.totalPages - 1) }, 'assignments.'), { replace: true }); }, [query.data, request.page, params, setParams]);
  type Assignment = components['schemas']['ShiftAssignmentResponse'];
  return <Card className="resource-section"><h2>{t('admin.assignments')}</h2>
    {!allowed ? <Alert>{t('employees.assignmentsUnavailable')}</Alert> : <>
      <p className="resource-description">{t('employees.assignmentDescription')}</p>
      <FilterForm key={JSON.stringify(values)} values={values} fields={[
        { name: 'dateFrom', label: t('admin.fromDate'), type: 'date' }, { name: 'dateTo', label: t('admin.toDate'), type: 'date' },
        { name: 'status', label: t('admin.status'), type: 'select', options: ['ASSIGNED', 'DECLINED', 'CANCELLED'].map(status => ({ value: status, label: valueLabel(status) })) },
      ]} onApply={filters => setParams(updateListParams(params, { ...filters, page: 0 }, 'assignments.'))} />
      {query.isError ? <QueryFeedback error={query.error} retry={() => { void query.refetch(); }} /> : <DataTable caption={t('admin.assignments')} rows={query.data?.content ?? []}
        rowKey={row => row.id!} loading={query.isPending} emptyMessage={t('employees.noAssignments')} columns={[
          { key: 'type', header: t('admin.shiftType'), cell: (row: Assignment) => displayValue(row.shiftTypeName) },
          { key: 'start', header: t('admin.starts'), cell: (row: Assignment) => displayValue(row.shiftStartDateTime, 'shiftStartDateTime') },
          { key: 'end', header: t('fields.endDateTime'), cell: (row: Assignment) => displayValue(row.shiftEndDateTime, 'shiftEndDateTime') },
          { key: 'status', header: t('admin.status'), cell: (row: Assignment) => valueLabel(row.status ?? '') },
        ]} />}
      <Pagination page={request.page} totalPages={query.data?.totalPages ?? 0} disabled={query.isFetching || query.isError}
        onPageChange={page => setParams(updateListParams(params, { page }, 'assignments.'))} />
    </>}
  </Card>;
}
