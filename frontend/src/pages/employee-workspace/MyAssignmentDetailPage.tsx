import { useState } from 'react';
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
import { displayValue } from '../../shared/i18n/messages';
import { canViewDepartment } from '../../features/shift-planning/model/planning';
import { usePlanningClock } from '../../features/shift-planning/components/usePlanningClock';
import { canViewOwnAssignment, canDeclineOwnAssignment } from '../../features/employee-workspace/model/workspace';
import { AssignmentStatus, AssignmentTiming } from '../../features/employee-workspace/components/AssignmentSummary';
import { DeclineAssignmentDialog } from '../../features/employee-workspace/components/DeclineAssignmentDialog';
import { WorkspaceLinks } from '../../features/employee-workspace/components/WorkspaceLinks';
import '../../features/shift-planning/styles.css';
import '../../features/employee-workspace/styles.css';

export function MyAssignmentDetailPage() {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const id = routeId(useParams().assignmentId);
  const query = useResourceDetail('shift-assignments', id ?? 0);
  const owned = query.isSuccess && canViewOwnAssignment(account.data, query.data);
  const readShift = owned && Number.isSafeInteger(query.data?.departmentId) && canViewDepartment(account.data, query.data?.departmentId);
  const shift = useResourceDetail('shifts', query.data?.shiftId ?? 0, readShift);
  const now = usePlanningClock();
  const [declining, setDeclining] = useState(false);
  const [success, setSuccess] = useState(false);
  if (!id) return <Alert tone="error">{t('errors.backend.ENTITY_NOT_FOUND')}</Alert>;
  if (query.isPending || query.isError) return <QueryFeedback pending={query.isPending} error={query.error} retry={() => { void query.refetch(); }} />;
  if (!owned) return <Alert tone="error">{t('workspace.ownOnly')}</Alert>;
  const record = query.data;
  return <>
    <PageHeader eyebrow={t('navigation.mySchedule')} title={record.shiftTypeName ?? t('admin.shiftType')} description={record.departmentName}
      actions={<Link className="button button--secondary button--md" to={paths.schedule}>{t('workspace.backToSchedule')}</Link>} />
    <WorkspaceLinks />
    {success && <Alert tone="success">{t('workspace.declined')}</Alert>}
    <Card className="resource-section"><div className="resource-heading"><h2>{t('workspace.assignmentDetails')}</h2><AssignmentStatus status={record.status} /></div>
      <dl className="resource-details">
        <div><dt>{t('planning.timing')}</dt><dd><AssignmentTiming record={record} /></dd></div>
        <div><dt>{t('admin.department')}</dt><dd>{displayValue(record.departmentName)}</dd></div>
        <div><dt>{t('admin.durationInMinutes')}</dt><dd>{displayValue(record.shiftDurationMinutes)}</dd></div>
        <div><dt>{t('planning.assignedBy')}</dt><dd>{displayValue(record.assignedByUserFullName)}</dd></div>
        {readShift && shift.isSuccess && <div><dt>{t('planning.note')}</dt><dd className="planning-note-value">{displayValue(shift.data.note)}</dd></div>}
      </dl>
      <p className="resource-description">{t(canDeclineOwnAssignment(account.data, record, now) ? 'workspace.declineHint' : 'workspace.declineUnavailable')}</p>
      <div className="resource-actions"><Button variant="secondary" disabled={query.isFetching || !canDeclineOwnAssignment(account.data, record, now)} onClick={() => { setSuccess(false); setDeclining(true); }}>{t('workspace.decline')}</Button>
        <Button variant="ghost" loading={query.isFetching} onClick={() => { void query.refetch(); if (readShift) void shift.refetch(); }}>{t('admin.refresh')}</Button>
        {readShift && record.shiftId && <Link className="resource-link" to={paths.shiftDetail(record.shiftId)}>{t('workspace.viewShift')}</Link>}
      </div>
    </Card>
    {readShift && shift.isError && <Alert>{t('workspace.shiftUnavailable')}</Alert>}
    {declining && <DeclineAssignmentDialog record={record} onClose={() => setDeclining(false)} onSaved={() => setSuccess(true)} />}
  </>;
}
