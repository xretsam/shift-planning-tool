import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { useResourceList, useResourceOptions } from '../../app/api/useResourceQueries';
import { paths } from '../../app/router/paths';
import { updateListParams } from '../../shared/api/listState';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { Alert } from '../../shared/components/ui/Alert';
import { Button } from '../../shared/components/ui/Button';
import { FilterForm } from '../../shared/components/ui/FilterForm';
import { SelectField } from '../../shared/components/ui/FormField';
import { DataTable } from '../../shared/components/ui/DataTable';
import { Pagination } from '../../shared/components/ui/Pagination';
import { QueryFeedback } from '../../shared/components/ui/QueryFeedback';
import { displayValue } from '../../shared/i18n/messages';
import { ShiftTypeAppearance } from '../../features/shift-types/components/ShiftTypeAppearance';
import { PlanningCalendar } from '../../features/shift-planning/components/PlanningCalendar';
import { ShiftFormDialog } from '../../features/shift-planning/components/ShiftFormDialog';
import { ShiftStatus, ShiftTiming } from '../../features/shift-planning/components/ShiftSummary';
import { AssignmentsView } from '../../features/shift-planning/components/AssignmentsView';
import { canViewDepartment, canCreateShift, validDate, utcToday, moveMonth, calendarDays, planningRequest, calendarRequest, invalidFilters, shiftStatuses, type Shift } from '../../features/shift-planning/model/planning';
import '../../features/shift-types/styles.css';
import '../../features/shift-planning/styles.css';

export function ShiftsPage() {
  const { t, i18n } = useTranslation();
  const account = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'list' ? 'list' : params.get('view') === 'assignments' ? 'assignments' : 'calendar';
  const anchor = validDate(params.get('month')) ? params.get('month')! : utcToday();
  const days = useMemo(() => calendarDays(anchor), [anchor]);
  const request = useMemo(() => planningRequest(params), [params]);
  const range = useMemo(() => calendarRequest(params, days), [params, days]);
  const allowed = canViewDepartment(account.data, request.departmentId) && !invalidFilters(params);
  const calendarAllowed = allowed && range.dateFrom <= range.dateTo;
  const calendar = useResourceOptions('shifts', range, view === 'calendar' && calendarAllowed);
  const list = useResourceList('shifts', request, view === 'list' && allowed);
  const departments = useResourceOptions('departments', {});
  const types = useResourceOptions('shift-types', { departmentId: request.departmentId, sort: ['name,asc', 'id,asc'] }, view !== 'assignments' && canViewDepartment(account.data, request.departmentId));
  const [creating, setCreating] = useState<{ date?: string } | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const query = view === 'calendar' ? calendar : list;
  const values = Object.fromEntries(['departmentId', 'shiftTypeId', 'status', 'dateFrom', 'dateTo'].map(key => [key, params.get(key) ?? '']));
  const monthLabel = new Intl.DateTimeFormat(i18n.resolvedLanguage, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${anchor}T00:00:00Z`));
  useEffect(() => {
    if (view === 'list' && list.data && request.page > Math.max(0, list.data.totalPages - 1)) setParams(updateListParams(params, { page: Math.max(0, list.data.totalPages - 1) }), { replace: true });
  }, [view, list.data, request.page, params, setParams]);
  return <>
    <PageHeader eyebrow={t('navigation.workspace')} title={t('navigation.shiftPlanning')} description={t('planning.description')}
      actions={canCreateShift(account.data) && <Button onClick={() => { setSuccess(null); setCreating({}); }}>{t('planning.create')}</Button>} />
    {success && <Alert tone="success">{success}</Alert>}
    <div className="planning-views" role="group" aria-label={t('planning.view')}>
      {(['calendar', 'list', 'assignments'] as const).map(option => <Button key={option} variant={view === option ? 'primary' : 'secondary'} aria-pressed={view === option}
        onClick={() => setParams(updateListParams(params, { view: option, page: 0, status: view === 'assignments' || option === 'assignments' ? '' : params.get('status') ?? '', shiftId: '', assignedUserId: '' }))}>{t(`planning.${option}`)}</Button>)}
    </div>
    {view === 'assignments' ? <AssignmentsView /> : <>
      <Card className="resource-toolbar"><FilterForm key={JSON.stringify(values)} values={values} fields={[
        { name: 'departmentId', label: t('admin.department'), type: 'select', options: (departments.data ?? []).filter(row => canViewDepartment(account.data, row.id)).map(row => ({ value: String(row.id), label: row.name ?? '' })) },
        { name: 'shiftTypeId', label: t('admin.shiftType'), type: 'select', options: (types.data ?? []).filter(row => canViewDepartment(account.data, row.departmentId)).map(row => ({ value: String(row.id), label: `${row.name} · ${row.departmentName}` })) },
        { name: 'status', label: t('admin.status'), type: 'select', options: shiftStatuses.map(status => ({ value: status, label: displayValue(status, 'status') })) },
        { name: 'dateFrom', label: t('planning.dateFrom'), type: 'date' }, { name: 'dateTo', label: t('planning.dateTo'), type: 'date' },
      ]} onApply={changes => setParams(updateListParams(params, { ...changes, page: 0 }))} /></Card>
      {(departments.isError || types.isError) && <Alert>{t('planning.filterChoicesFailed')}</Alert>}
      {view === 'calendar' && <div className="resource-heading planning-month"><h2>{monthLabel}</h2><div className="resource-actions">
        <Button size="sm" variant="secondary" onClick={() => setParams(updateListParams(params, { month: moveMonth(anchor, -1) }))}>{t('planning.previousMonth')}</Button>
        <Button size="sm" variant="secondary" onClick={() => setParams(updateListParams(params, { month: utcToday() }))}>{t('planning.today')}</Button>
        <Button size="sm" variant="secondary" onClick={() => setParams(updateListParams(params, { month: moveMonth(anchor, 1) }))}>{t('planning.nextMonth')}</Button>
      </div></div>}
      {!allowed ? <Alert tone="error">{t('planning.invalidFilters')}</Alert> : <>
        <div className="resource-heading"><p role="status">{query.isPending && (view === 'list' || calendarAllowed) ? t('common.loadingRecords') : t('planning.count', { count: view === 'calendar' ? calendarAllowed ? calendar.data?.length ?? 0 : 0 : list.data?.totalElements ?? 0 })}</p>
          <Button size="sm" variant="secondary" disabled={view === 'calendar' && !calendarAllowed} loading={query.isFetching} onClick={() => { void query.refetch(); }}>{t('admin.refresh')}</Button></div>
        {query.isError && (view === 'list' || calendarAllowed) ? <QueryFeedback error={query.error} retry={() => { void query.refetch(); }} /> : view === 'calendar' ? <>
          {calendar.isPending && calendarAllowed ? <QueryFeedback pending retry={() => { void calendar.refetch(); }} /> : <PlanningCalendar anchor={anchor} days={days} rows={calendarAllowed ? calendar.data ?? [] : []} canCreate={canCreateShift(account.data)} onCreate={date => { setSuccess(null); setCreating({ date }); }} />}
        </> : <div className="planning-table"><DataTable caption={t('navigation.shiftPlanning')} rows={list.data?.content ?? []} rowKey={row => row.id!} loading={list.isPending} emptyMessage={t('planning.empty')} columns={[
          { key: 'type', header: t('admin.shiftType'), cell: (row: Shift) => <Link className="resource-link" to={paths.shiftDetail(row.id!)}><ShiftTypeAppearance name={row.shiftTypeName} colorCode={row.colorCode} /></Link> },
          { key: 'department', header: t('admin.department'), cell: row => displayValue(row.departmentName) },
          { key: 'timing', header: t('planning.timing'), cell: row => <ShiftTiming record={row} /> },
          { key: 'workers', header: t('admin.requiredWorkers'), cell: row => displayValue(row.requiredWorkers) },
          { key: 'status', header: t('admin.status'), cell: row => <ShiftStatus status={row.status} /> },
          { key: 'note', header: t('planning.note'), cell: row => displayValue(row.note) },
        ]} /></div>}
        {view === 'list' && <div className="resource-pagination"><SelectField label={t('admin.rowsPerPage')} value={request.size} onChange={event => setParams(updateListParams(params, { size: Number(event.target.value), page: 0 }))}>{[10, 20, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}</SelectField>
          <Pagination page={request.page} totalPages={list.data?.totalPages ?? 0} disabled={list.isFetching || list.isError} onPageChange={page => setParams(updateListParams(params, { page }))} /></div>}
      </>}
    </>}
    {creating && <ShiftFormDialog departmentId={request.departmentId} date={creating.date} onClose={() => setCreating(null)} onSaved={() => setSuccess(t('planning.saved'))} />}
  </>;
}
