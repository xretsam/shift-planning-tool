import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { hasPermission } from '../../../app/session/authorization';
import { useResourceOptions } from '../../../app/api/useResourceQueries';
import { paths } from '../../../app/router/paths';
import { Alert } from '../../../shared/components/ui/Alert';
import { Badge } from '../../../shared/components/ui/Badge';
import { Button } from '../../../shared/components/ui/Button';
import { SelectField, TextField } from '../../../shared/components/ui/FormField';
import { QueryFeedback } from '../../../shared/components/ui/QueryFeedback';
import { displayValue } from '../../../shared/i18n/messages';
import { canViewDepartmentMembers } from '../../employees/model/employees';
import { canAssignShift, type Assignment, type Shift } from '../../shift-planning/model/planning';
import { usePlanningClock } from '../../shift-planning/components/usePlanningClock';
import { useAssignmentMutation } from '../api/useAssignmentMutation';
import { useAssignmentEligibility } from '../api/useAssignmentEligibility';
import { assignmentBlockReason, employeeBlockReason, assignmentError } from '../model/assignments';

export function AssignmentForm({ shift, assignments, refreshing, onSaved, refreshStaffing }: {
  shift: Shift; assignments?: Assignment[]; refreshing: boolean; onSaved: () => void; refreshStaffing: () => void;
}) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const now = usePlanningClock();
  const assignable = canAssignShift(account.data, shift, assignments, now);
  const canReadEmployees = canViewDepartmentMembers(account.data, shift.departmentId!);
  const users = useResourceOptions('users', { departmentId: shift.departmentId, active: true, sort: ['familyName,asc', 'id,asc'] }, assignable && canReadEmployees);
  const [employeeId, setEmployeeId] = useState('');
  const [search, setSearch] = useState('');
  const selectedId = Number(employeeId);
  const historyIds = new Set((assignments ?? []).map(row => row.assignedUserId));
  const choices = (users.data ?? []).filter(user => user.active && user.departmentId === shift.departmentId && !historyIds.has(user.id));
  const employee = choices.find(user => user.id === selectedId);
  const eligibility = useAssignmentEligibility(shift, assignable ? employee : undefined);
  const block = assignmentBlockReason(account.data, shift, assignments, now);
  const employeeBlock = employee && assignments ? employeeBlockReason(shift, employee, assignments, eligibility.contract.data, eligibility.overlaps) : undefined;
  const mutation = useAssignmentMutation(() => { setEmployeeId(''); onSaved(); });
  const selectedValid = Number.isSafeInteger(selectedId) && selectedId > 0 && !historyIds.has(selectedId) && (!canReadEmployees || Boolean(employee));
  const canSubmit = assignable && selectedValid && !refreshing && !mutation.isPending && (!canReadEmployees || users.isSuccess && !users.isFetching && eligibility.ready && !employeeBlock);
  const visibleChoices = choices.filter(user => user.id === selectedId || [user.fullName, user.email, user.personnelId].some(value => String(value ?? '').toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())));
  const refresh = () => { mutation.reset(); refreshStaffing(); eligibility.refresh(); if (canReadEmployees && assignable) void users.refetch(); };
  return <div className="assignment-form">
    {mutation.isError && <Alert tone="error">{assignmentError(mutation.error)} <Button variant="ghost" size="sm" disabled={refreshing || eligibility.checking} onClick={refresh}>{t('assignments.refreshChecks')}</Button></Alert>}
    {block && <p className="resource-description">{t(block)}</p>}
    {assignable && <>
      <p className="resource-description">{t('planning.eligibilityHint')}</p>
      <form onSubmit={event => {
        event.preventDefault();
        if (canSubmit && canAssignShift(account.data, shift, assignments, Date.now())) mutation.mutate({ kind: 'assign', shift, assignedUserId: selectedId, assignments: assignments! });
      }}>
        <div className="resource-inline-form">
          {canReadEmployees ? <>
            <TextField label={t('assignments.searchEmployees')} type="search" value={search} disabled={mutation.isPending} onChange={event => setSearch(event.target.value)} />
            <SelectField label={t('planning.employee')} required value={employeeId} disabled={users.isFetching || refreshing || mutation.isPending}
              onChange={event => { setEmployeeId(event.target.value); mutation.reset(); }}>
              <option value="">{t('planning.chooseEmployee')}</option>{visibleChoices.map(user => <option key={user.id} value={user.id}>{user.fullName || user.email}</option>)}
            </SelectField>
          </> : <TextField label={t('planning.employeeId')} type="number" step={1} min={1} required value={employeeId} disabled={refreshing || mutation.isPending}
            onChange={event => { setEmployeeId(event.target.value); mutation.reset(); }} hint={t('planning.employeeIdHint')} />}
          <Button type="submit" loading={mutation.isPending} disabled={!canSubmit}>{t('planning.assign')}</Button>
        </div>
      </form>
      {canReadEmployees && users.isError && <QueryFeedback error={users.error} retry={() => { void users.refetch(); }} />}
      {canReadEmployees && users.isSuccess && !choices.length && <Alert>{t('planning.noEmployees')}</Alert>}
      {!canReadEmployees && <Alert>{t('assignments.checksUnavailable')}</Alert>}
      {employee && <div className="assignment-checks" aria-busy={eligibility.checking}>
        <div className="resource-heading"><h3>{t('assignments.eligibilityFor', { name: employee.fullName })}</h3>
          <Button variant="ghost" size="sm" disabled={refreshing || mutation.isPending || eligibility.checking} onClick={refresh}>{t('assignments.refreshChecks')}</Button></div>
        {eligibility.checking || refreshing ? <p role="status">{t('assignments.checking')}</p> : eligibility.error ? <QueryFeedback error={eligibility.error} retry={refresh} /> : <>
          <Badge tone={employeeBlock ? 'warning' : 'success'}>{t(employeeBlock ?? 'assignments.ready')}</Badge>
          {eligibility.contract.data && <p className="resource-description">{t('assignments.contractDates', { from: eligibility.contract.data.validFrom, to: eligibility.contract.data.validTo })}
            {hasPermission(account.data, 'USER_VIEW') && eligibility.contract.data.id && <> <Link className="resource-link" to={paths.contractDetail(eligibility.contract.data.id)}>{t('assignments.viewContract')}</Link></>}
          </p>}
          {!!eligibility.overlaps?.length && <ul className="assignment-conflicts">{eligibility.overlaps.map(row => <li key={row.id}>
            {row.shiftId && <Link className="resource-link" to={paths.shiftDetail(row.shiftId)}>{row.shiftTypeName}</Link>}
            <span>{displayValue(row.shiftStartDateTime, 'shiftStartDateTime')}</span><span>{t('planning.ends', { end: displayValue(row.shiftEndDateTime, 'shiftEndDateTime') })}</span>
          </li>)}</ul>}
          <p className="field-hint">{t('assignments.finalValidation')}</p>
        </>}
      </div>}
    </>}
  </div>;
}
