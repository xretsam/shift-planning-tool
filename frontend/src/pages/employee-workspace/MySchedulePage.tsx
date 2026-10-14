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
import { SelectField } from '../../shared/components/ui/FormField';
import { FilterForm } from '../../shared/components/ui/FilterForm';
import { DataTable } from '../../shared/components/ui/DataTable';
import { Pagination } from '../../shared/components/ui/Pagination';
import { QueryFeedback } from '../../shared/components/ui/QueryFeedback';
import { displayValue } from '../../shared/i18n/messages';
import { validDate, utcToday, moveMonth, assignmentStatuses, type Assignment } from '../../features/shift-planning/model/planning';
import { usePlanningClock } from '../../features/shift-planning/components/usePlanningClock';
import { canViewMySchedule, canViewOwnAssignment, canDeclineOwnAssignment, myScheduleRequest, myCalendarRequest, invalidScheduleFilters } from '../../features/employee-workspace/model/workspace';
import { WorkspaceLinks } from '../../features/employee-workspace/components/WorkspaceLinks';
import { PersonalCalendar } from '../../features/employee-workspace/components/PersonalCalendar';
import { AssignmentStatus, AssignmentTiming } from '../../features/employee-workspace/components/AssignmentSummary';
import { DeclineAssignmentDialog } from '../../features/employee-workspace/components/DeclineAssignmentDialog';
import '../../features/shift-planning/styles.css';
import '../../features/employee-workspace/styles.css';

export function MySchedulePage() {
  const { t, i18n } = useTranslation();
  const account = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const now = usePlanningClock();
  const view = params.get('view') === 'list' ? 'list' : 'calendar';
  const anchor = validDate(params.get('month')) ? params.get('month')! : utcToday(now);
  const id = account.data?.id ?? 0;
  const request = useMemo(() => myScheduleRequest(params, id), [params, id]);
  const range = useMemo(() => myCalendarRequest(params, id, anchor), [params, id, anchor]);
  const allowed = canViewMySchedule(account.data) && !invalidScheduleFilters(params);
  const hasRange = range.dateFrom <= range.dateTo;
  const calendar = useResourceOptions('shift-assignments', range, allowed && hasRange && view === 'calendar');
  const list = useResourceList('shift-assignments', request, allowed && view === 'list');
  const query = view === 'calendar' ? calendar : list;
  const [declining, setDeclining] = useState<Assignment | null>(null);
  const [success, setSuccess] = useState(false);
  const rows = (list.data?.content ?? []).filter(row => canViewOwnAssignment(account.data, row));
  const calendarRows = (hasRange ? calendar.data ?? [] : []).filter(row => canViewOwnAssignment(account.data, row));
  const values = Object.fromEntries(['status', 'dateFrom', 'dateTo'].map(key => [key, params.get(key) ?? '']));
  const month = new Intl.DateTimeFormat(i18n.resolvedLanguage, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${anchor}T00:00:00Z`));
  useEffect(() => {
    if (view === 'list' && list.data && request.page! > Math.max(0, list.data.totalPages - 1)) setParams(updateListParams(params, { page: Math.max(0, list.data.totalPages - 1) }), { replace: true });
  }, [view, list.data, request.page, params, setParams]);
  return <>
    <PageHeader eyebrow={t('workspace.personal')} title={t('navigation.mySchedule')} description={t('workspace.scheduleDescription')} />
    <WorkspaceLinks />
    {success && <Alert tone="success">{t('workspace.declined')}</Alert>}
    <div className="planning-views" role="group" aria-label={t('planning.view')}>{(['calendar', 'list'] as const).map(option => <Button key={option}
      aria-pressed={view === option} variant={view === option ? 'primary' : 'secondary'} onClick={() => setParams(updateListParams(params, { view: option, page: 0 }))}>{t(`planning.${option}`)}</Button>)}</div>
    <Card className="resource-toolbar"><FilterForm key={JSON.stringify(values)} values={values} fields={[
      { name: 'status', label: t('admin.status'), type: 'select', options: assignmentStatuses.map(status => ({ value: status, label: displayValue(status, 'status') })) },
      { name: 'dateFrom', label: t('planning.dateFrom'), type: 'date' }, { name: 'dateTo', label: t('planning.dateTo'), type: 'date' },
    ]} onApply={filters => setParams(updateListParams(params, { ...filters, page: 0 }))} /></Card>
    {view === 'calendar' && <div className="resource-heading planning-month"><h2>{month}</h2><div className="resource-actions">
      <Button size="sm" variant="secondary" onClick={() => setParams(updateListParams(params, { month: moveMonth(anchor, -1) }))}>{t('planning.previousMonth')}</Button>
      <Button size="sm" variant="secondary" onClick={() => setParams(updateListParams(params, { month: utcToday(now) }))}>{t('planning.today')}</Button>
      <Button size="sm" variant="secondary" onClick={() => setParams(updateListParams(params, { month: moveMonth(anchor, 1) }))}>{t('planning.nextMonth')}</Button>
    </div></div>}
    {!allowed ? <Alert tone="error">{t('workspace.invalidFilters')}</Alert> : <>
      <div className="resource-heading"><p role="status">{query.isPending && (view === 'list' || hasRange) ? t('common.loadingRecords') : t('workspace.assignmentCount', { count: view === 'calendar' ? calendarRows.length : list.data?.totalElements ?? 0 })}</p>
        <Button variant="secondary" size="sm" loading={query.isFetching} disabled={view === 'calendar' && !hasRange} onClick={() => { void query.refetch(); }}>{t('admin.refresh')}</Button></div>
      {query.isError && (view === 'list' || hasRange) ? <QueryFeedback error={query.error} retry={() => { void query.refetch(); }} /> : view === 'calendar' ? calendar.isPending && hasRange
        ? <QueryFeedback pending retry={() => { void calendar.refetch(); }} /> : <PersonalCalendar anchor={anchor} rows={calendarRows} />
        : <div className="personal-schedule-table"><DataTable caption={t('navigation.mySchedule')} rows={rows} rowKey={row => row.id!} loading={list.isPending} emptyMessage={t('workspace.emptySchedule')} columns={[
          { key: 'shift', header: t('admin.shiftType'), cell: row => <Link className="resource-link" to={paths.myAssignmentDetail(row.id!)}>{row.shiftTypeName}</Link> },
          { key: 'time', header: t('planning.timing'), cell: row => <AssignmentTiming record={row} /> },
          { key: 'department', header: t('admin.department'), cell: row => displayValue(row.departmentName) },
          { key: 'status', header: t('admin.status'), cell: row => <AssignmentStatus status={row.status} /> },
          { key: 'actions', header: t('departments.actions'), cell: row => <Button variant="ghost" size="sm" disabled={query.isFetching || !canDeclineOwnAssignment(account.data, row, now)}
            title={!canDeclineOwnAssignment(account.data, row, now) ? t('workspace.declineUnavailable') : undefined} onClick={() => { setSuccess(false); setDeclining(row); }}>{t('workspace.decline')}</Button> },
        ]} /></div>}
      {view === 'list' && <div className="resource-pagination"><SelectField label={t('admin.rowsPerPage')} value={request.size} onChange={event => setParams(updateListParams(params, { size: Number(event.target.value), page: 0 }))}>{[10, 20, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}</SelectField>
        <Pagination page={request.page!} totalPages={list.data?.totalPages ?? 0} disabled={list.isFetching || list.isError} onPageChange={page => setParams(updateListParams(params, { page }))} /></div>}
    </>}
    {declining && <DeclineAssignmentDialog record={declining} onClose={() => setDeclining(null)} onSaved={() => setSuccess(true)} />}
  </>;
}
