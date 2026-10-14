import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { hasPermission } from '../../../app/session/authorization';
import { useResourceOptions, useResourceDetail } from '../../../app/api/useResourceQueries';
import { paths } from '../../../app/router/paths';
import { Card } from '../../../shared/components/ui/Card';
import { Alert } from '../../../shared/components/ui/Alert';
import { Button } from '../../../shared/components/ui/Button';
import { Badge } from '../../../shared/components/ui/Badge';
import { SelectField, TextField } from '../../../shared/components/ui/FormField';
import { DataTable } from '../../../shared/components/ui/DataTable';
import { QueryFeedback } from '../../../shared/components/ui/QueryFeedback';
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog';
import { displayValue, errorMessage } from '../../../shared/i18n/messages';
import { useAssignmentMutation } from '../api/usePlanningMutation';
import { canAssignShift, canAssignDepartment, canCancelAssignment, fullStaffingScope, assignedCount, type Shift, type Assignment } from '../model/planning';
import { usePlanningClock } from './usePlanningClock';

export function AssignmentCancelDialog({ record, onClose, onSaved }: { record: Assignment; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const now = usePlanningClock();
  const current = useResourceDetail('shift-assignments', record.id!);
  const mutation = useAssignmentMutation(() => { onSaved(); onClose(); });
  return <ConfirmDialog title={t('planning.cancelAssignmentTitle')} description={t('planning.cancelAssignmentDescription', { name: record.assignedUserFullName })}
    hint={t('planning.cancelAssignmentHint')} action={t('planning.cancelAssignment')} pending={mutation.isPending} checking={current.isFetching}
    allowed={current.isSuccess && canCancelAssignment(account.data, current.data, now)}
    error={mutation.isError ? errorMessage(mutation.error) : current.isError ? errorMessage(current.error) : undefined} onClose={onClose}
    onConfirm={() => { if (current.isSuccess && !current.isFetching && canCancelAssignment(account.data, current.data, now)) mutation.mutate({ kind: 'cancel', record: current.data }); }} />;
}
export function StaffingSection({ shift, assignments, pending, error, refresh }: { shift: Shift; assignments?: Assignment[]; pending: boolean; error: unknown; refresh: () => void }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const now = usePlanningClock();
  const full = fullStaffingScope(account.data, shift.departmentId);
  const assignable = canAssignShift(account.data, shift, error ? undefined : assignments, now);
  const canReadEmployees = hasPermission(account.data, 'USER_VIEW') && (hasPermission(account.data, 'USER_VIEW_ALL') || hasPermission(account.data, 'SYSTEM_ADMIN') || account.data?.departmentId === shift.departmentId);
  const users = useResourceOptions('users', { departmentId: shift.departmentId, active: true, sort: ['familyName,asc', 'id,asc'] }, assignable && canReadEmployees);
  const [employee, setEmployee] = useState('');
  const [cancelling, setCancelling] = useState<Assignment | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const mutation = useAssignmentMutation(() => { setEmployee(''); setSuccess(t('planning.assignmentSaved')); });
  const alreadyAssigned = new Set((assignments ?? []).map(row => row.assignedUserId));
  const choices = (users.data ?? []).filter(user => user.active && user.departmentId === shift.departmentId && !alreadyAssigned.has(user.id));
  const selectedValid = Number.isSafeInteger(Number(employee)) && Number(employee) > 0 && !alreadyAssigned.has(Number(employee))
    && (!canReadEmployees || choices.some(user => user.id === Number(employee)));
  return <Card className="resource-section">
    <div className="resource-heading"><h2>{t(full ? 'planning.staffing' : 'planning.yourAssignments')}</h2><Button variant="secondary" size="sm" onClick={refresh}>{t('admin.refresh')}</Button></div>
    {success && <Alert tone="success">{success}</Alert>}
    {!full && <Alert>{t('planning.partialStaffing')}</Alert>}
    {full && assignments && !error && <p className="resource-description" role="status">{t('planning.capacity', { assigned: assignedCount(assignments), required: shift.requiredWorkers, remaining: Math.max(0, (shift.requiredWorkers ?? 0) - assignedCount(assignments)) })}</p>}
    {pending || error ? <QueryFeedback pending={pending} error={error} retry={refresh} /> : <DataTable caption={t('planning.staffing')} rows={assignments ?? []} rowKey={row => row.id!} emptyMessage={t('planning.noAssignments')} columns={[
      { key: 'employee', header: t('planning.employee'), cell: row => canReadEmployees && row.assignedUserId ? <Link className="resource-link" to={paths.userDetail(row.assignedUserId)}>{row.assignedUserFullName}</Link> : displayValue(row.assignedUserFullName) },
      { key: 'assigner', header: t('planning.assignedBy'), cell: row => displayValue(row.assignedByUserFullName) },
      { key: 'status', header: t('admin.status'), cell: row => <Badge tone={row.status === 'ASSIGNED' ? 'success' : 'neutral'}>{displayValue(row.status, 'status')}</Badge> },
      ...(canAssignDepartment(account.data, shift.departmentId) ? [{ key: 'actions', header: t('departments.actions'), cell: (row: Assignment) => <Button size="sm" variant="ghost" disabled={!canCancelAssignment(account.data, row, now)} onClick={() => setCancelling(row)}>{t('planning.cancelAssignment')}</Button> }] : []),
    ]} />}
    {canAssignDepartment(account.data, shift.departmentId) && <>
      <p className="resource-description">{t(assignable ? 'planning.eligibilityHint' : 'planning.assignmentLocked')}</p>
      {assignable && <form className="resource-inline-form" onSubmit={event => { event.preventDefault(); if (selectedValid && !pending && !mutation.isPending) { setSuccess(null); mutation.mutate({ kind: 'assign', shift, assignedUserId: Number(employee), assignments: assignments! }); } }}>
        {canReadEmployees ? <SelectField label={t('planning.employee')} required value={employee} disabled={users.isFetching || mutation.isPending} onChange={event => setEmployee(event.target.value)}>
          <option value="">{t('planning.chooseEmployee')}</option>{choices.map(user => <option key={user.id} value={user.id}>{user.fullName || user.email}</option>)}
        </SelectField> : <TextField label={t('planning.employeeId')} type="number" step={1} min={1} required value={employee} disabled={mutation.isPending} onChange={event => setEmployee(event.target.value)} hint={t('planning.employeeIdHint')} />}
        <Button type="submit" loading={mutation.isPending} disabled={!selectedValid || pending || canReadEmployees && !users.isSuccess}>{t('planning.assign')}</Button>
      </form>}
      {assignable && users.isError && <QueryFeedback error={users.error} retry={() => { void users.refetch(); }} />}
      {assignable && users.isSuccess && choices.length === 0 && <Alert>{t('planning.noEmployees')}</Alert>}
      {mutation.isError && <Alert tone="error">{errorMessage(mutation.error)}</Alert>}
    </>}
    {cancelling && <AssignmentCancelDialog record={cancelling} onClose={() => setCancelling(null)} onSaved={() => setSuccess(t('planning.assignmentCancelled'))} />}
  </Card>;
}
