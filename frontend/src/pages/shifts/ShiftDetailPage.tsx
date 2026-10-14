import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../app/session/useCurrentUser';
import { hasPermission } from '../../app/session/authorization';
import { useResourceDetail, useResourceOptions } from '../../app/api/useResourceQueries';
import { paths } from '../../app/router/paths';
import { routeId } from '../../shared/api/listState';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Card } from '../../shared/components/ui/Card';
import { Alert } from '../../shared/components/ui/Alert';
import { Button } from '../../shared/components/ui/Button';
import { QueryFeedback } from '../../shared/components/ui/QueryFeedback';
import { displayValue } from '../../shared/i18n/messages';
import { ShiftTypeAppearance } from '../../features/shift-types/components/ShiftTypeAppearance';
import { ShiftStatus, ShiftTiming } from '../../features/shift-planning/components/ShiftSummary';
import { ShiftFormDialog } from '../../features/shift-planning/components/ShiftFormDialog';
import { ShiftActionDialog } from '../../features/shift-planning/components/ShiftActionDialog';
import { StaffingSection } from '../../features/shift-planning/components/StaffingSection';
import { usePlanningClock } from '../../features/shift-planning/components/usePlanningClock';
import { canEditShift, canCreateShift, shiftActionAllowed, fullStaffingScope } from '../../features/shift-planning/model/planning';
import '../../features/shift-planning/styles.css';

export function ShiftDetailPage() {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const id = routeId(useParams().shiftId);
  const now = usePlanningClock();
  const query = useResourceDetail('shifts', id ?? 0);
  const assignments = useResourceOptions('shift-assignments', { shiftId: id, sort: ['id,asc'] }, Boolean(id && query.isSuccess));
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [action, setAction] = useState<'publish' | 'cancel' | 'delete' | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  if (!id) return <Alert tone="error">{t('errors.backend.ENTITY_NOT_FOUND')}</Alert>;
  if (query.isPending || query.isError) return <QueryFeedback pending={query.isPending} error={query.error} retry={() => { void query.refetch(); }} />;
  const record = query.data;
  const editable = canEditShift(account.data, record, now);
  const history = assignments.isSuccess && !assignments.isFetching ? assignments.data : undefined;
  const full = fullStaffingScope(account.data, record.departmentId);
  return <>
    <PageHeader eyebrow={t('navigation.shiftPlanning')} title={record.shiftTypeName ?? t('admin.shiftType')} description={record.departmentName}
      actions={<Link className="button button--secondary button--md" to={paths.shifts}>{t('planning.back')}</Link>} />
    {success && <Alert tone="success">{success}</Alert>}
    <Card className="resource-section"><div className="resource-heading"><ShiftTypeAppearance name={record.shiftTypeName} colorCode={record.colorCode} /><ShiftStatus status={record.status} /></div>
      <dl className="resource-details">
        <div><dt>{t('admin.department')}</dt><dd>{record.departmentId && hasPermission(account.data, 'DEPARTMENT_VIEW') ? <Link className="resource-link" to={paths.departmentDetail(record.departmentId)}>{record.departmentName}</Link> : displayValue(record.departmentName)}</dd></div>
        <div><dt>{t('planning.timing')}</dt><dd><ShiftTiming record={record} /></dd></div>
        <div><dt>{t('admin.requiredWorkers')}</dt><dd>{displayValue(record.requiredWorkers)}</dd></div>
        <div><dt>{t('admin.durationInMinutes')}</dt><dd>{displayValue(record.durationMinutes)}</dd></div>
        <div><dt>{t('admin.description')}</dt><dd>{displayValue(record.shiftTypeDescription)}</dd></div>
        <div><dt>{t('planning.note')}</dt><dd className="planning-note-value">{displayValue(record.note)}</dd></div>
      </dl>
      {canCreateShift(account.data, record.departmentId) && <>
        <p className="resource-description">{t(!editable ? 'planning.startedOrCancelled' : !full || history === undefined ? 'planning.historyUnavailable' : history.length ? 'planning.historyLocksTiming' : 'planning.lifecycleHint')}</p>
        <div className="resource-actions"><Button variant="secondary" disabled={!editable} onClick={() => { setSuccess(null); setEditing(true); }}>{t('admin.editRecord')}</Button>
          {(['publish', 'cancel', 'delete'] as const).map(kind => <Button key={kind} variant={kind === 'delete' ? 'ghost' : 'secondary'} disabled={!shiftActionAllowed(account.data, record, kind, history, now)} onClick={() => { setSuccess(null); setAction(kind); }}>{t(`planning.${kind}`)}</Button>)}
        </div>
      </>}
    </Card>
    <StaffingSection shift={record} assignments={assignments.data} pending={assignments.isPending} refreshing={assignments.isFetching || query.isFetching} error={assignments.error} refresh={() => { void assignments.refetch(); void query.refetch(); }} />
    {editing && <ShiftFormDialog record={record} assignments={history} onClose={() => setEditing(false)} onSaved={() => setSuccess(t('planning.saved'))} />}
    {action && <ShiftActionDialog record={record} action={action} onClose={() => setAction(null)} onSaved={() => { if (action === 'delete') navigate(paths.shifts); else setSuccess(t('planning.saved')); }} />}
  </>;
}
