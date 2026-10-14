import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { paths } from '../../../app/router/paths';
import { Card } from '../../../shared/components/ui/Card';
import { Alert } from '../../../shared/components/ui/Alert';
import { Button } from '../../../shared/components/ui/Button';
import { Badge } from '../../../shared/components/ui/Badge';
import { SelectField } from '../../../shared/components/ui/FormField';
import { DataTable } from '../../../shared/components/ui/DataTable';
import { QueryFeedback } from '../../../shared/components/ui/QueryFeedback';
import { displayValue } from '../../../shared/i18n/messages';
import { canViewDepartmentMembers } from '../../employees/model/employees';
import { AssignmentForm } from '../../assignments/components/AssignmentForm';
import { AssignmentCancelDialog } from '../../assignments/components/AssignmentCancelDialog';
import { staffingSummary } from '../../assignments/model/assignments';
import { canAssignDepartment, canCancelAssignment, fullStaffingScope, assignmentStatuses, type Shift, type Assignment } from '../model/planning';
import { usePlanningClock } from './usePlanningClock';
import '../../assignments/styles.css';

export function StaffingSection({ shift, assignments, pending, refreshing = false, error, refresh }: {
  shift: Shift; assignments?: Assignment[]; pending: boolean; refreshing?: boolean; error: unknown; refresh: () => void;
}) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const now = usePlanningClock();
  const full = fullStaffingScope(account.data, shift.departmentId);
  const canReadEmployees = canViewDepartmentMembers(account.data, shift.departmentId!);
  const [status, setStatus] = useState('');
  const [cancelling, setCancelling] = useState<Assignment | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const summary = assignments && !error ? staffingSummary(shift, assignments) : undefined;
  const rows = (assignments ?? []).filter(row => !status || row.status === status);
  return <Card className="resource-section">
    <div className="resource-heading"><h2>{t(full ? 'planning.staffing' : 'planning.yourAssignments')}</h2>
      <Button variant="secondary" size="sm" loading={refreshing} onClick={refresh}>{t('admin.refresh')}</Button></div>
    {success && <Alert tone="success">{success}</Alert>}
    {!full && <Alert>{t('planning.partialStaffing')}</Alert>}
    {full && summary && <div className="assignment-staffing" aria-busy={refreshing}>
      <p role="status">{t('planning.capacity', { assigned: summary.active, required: summary.required, remaining: summary.remaining })}</p>
      {summary.required > 0 && <meter min={0} max={summary.required} value={Math.min(summary.active, summary.required)} aria-label={t('assignments.staffingMeter', { assigned: summary.active, required: summary.required })} />}
    </div>}
    {pending || error ? <QueryFeedback pending={pending} error={error} retry={refresh} /> : <>
      <div className="assignment-history-filter"><SelectField label={t('assignments.historyStatus')} value={status} onChange={event => setStatus(event.target.value)}>
        <option value="">{t('common.anyOption')}</option>{assignmentStatuses.map(value => <option key={value} value={value}>{displayValue(value, 'status')}</option>)}
      </SelectField>{summary && <p>{t('assignments.historyCounts', { assigned: summary.active, declined: summary.declined, cancelled: summary.cancelled })}</p>}</div>
      <DataTable caption={t(full ? 'planning.staffing' : 'planning.yourAssignments')} rows={rows} rowKey={row => row.id!} emptyMessage={t('planning.noAssignments')} columns={[
        { key: 'employee', header: t('planning.employee'), cell: row => canReadEmployees && row.assignedUserId ? <Link className="resource-link" to={paths.userDetail(row.assignedUserId)}>{row.assignedUserFullName}</Link> : displayValue(row.assignedUserFullName) },
        { key: 'assigner', header: t('planning.assignedBy'), cell: row => displayValue(row.assignedByUserFullName) },
        { key: 'status', header: t('admin.status'), cell: row => <Badge tone={row.status === 'ASSIGNED' ? 'success' : 'neutral'}>{displayValue(row.status, 'status')}</Badge> },
        ...(canAssignDepartment(account.data, shift.departmentId) ? [{ key: 'actions', header: t('departments.actions'), cell: (row: Assignment) => <Button size="sm" variant="ghost"
          disabled={refreshing || !canCancelAssignment(account.data, row, now)} title={!canCancelAssignment(account.data, row, now) ? t(row.status !== 'ASSIGNED' ? 'assignments.processed' : 'assignments.started') : undefined}
          onClick={() => setCancelling(row)}>{t('planning.cancelAssignment')}</Button> }] : []),
      ]} />
    </>}
    {canAssignDepartment(account.data, shift.departmentId) && <AssignmentForm key={shift.id} shift={shift} assignments={error ? undefined : assignments}
      refreshing={pending || refreshing} refreshStaffing={refresh} onSaved={() => setSuccess(t('planning.assignmentSaved'))} />}
    {cancelling && <AssignmentCancelDialog record={cancelling} onClose={() => setCancelling(null)} onSaved={() => setSuccess(t('planning.assignmentCancelled'))} />}
  </Card>;
}
