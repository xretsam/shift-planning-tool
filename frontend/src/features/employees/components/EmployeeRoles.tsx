import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '../../../app/session/useCurrentUser';
import { useResourceOptions } from '../../../app/api/useResourceQueries';
import { Card } from '../../../shared/components/ui/Card';
import { Badge } from '../../../shared/components/ui/Badge';
import { Button } from '../../../shared/components/ui/Button';
import { SelectField } from '../../../shared/components/ui/FormField';
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog';
import { QueryFeedback } from '../../../shared/components/ui/QueryFeedback';
import { Alert } from '../../../shared/components/ui/Alert';
import { roleLabel } from '../../account/model/profile';
import { useEmployeeMutation } from '../api/useEmployeeMutation';
import { canChangeEmployeeRole, employeeError, type Employee, type Role } from '../model/employees';

export function EmployeeRoles({ employee }: { employee: Employee }) {
  const { t } = useTranslation();
  const account = useCurrentUser();
  const query = useResourceOptions('roles', {});
  const [selected, setSelected] = useState('');
  const [removing, setRemoving] = useState<Role | null>(null);
  const [success, setSuccess] = useState(false);
  const mutation = useEmployeeMutation(() => { setRemoving(null); setSelected(''); setSuccess(true); });
  const assignable = (query.data ?? []).filter(role => canChangeEmployeeRole(account.data, employee, role, true));
  return <Card className="resource-section"><h2>{t('account.assignedRoles')}</h2><p className="resource-description">{t('employees.roleDescription')}</p>
    {success && <Alert tone="success">{t('employees.rolesUpdated')}</Alert>}
    {mutation.isError && !removing && <Alert tone="error">{employeeError(mutation.error)}</Alert>}
    {employee.roles?.length ? employee.roles.map(name => {
      const role = query.data?.find(candidate => candidate.name === name);
      return <div key={name} className="resource-role"><Badge>{roleLabel(name)}</Badge>
        {role && canChangeEmployeeRole(account.data, employee, role, false) && <Button size="sm" variant="ghost" disabled={mutation.isPending}
          aria-label={t('employees.removeNamedRole', { role: roleLabel(name) })} onClick={() => { mutation.reset(); setSuccess(false); setRemoving(role); }}>{t('employees.removeRole')}</Button>}
      </div>;
    }) : <p>{t('account.noRolesAssigned')}</p>}
    {query.isError && <QueryFeedback error={query.error} retry={() => { void query.refetch(); }} />}
    {assignable.length > 0 && <form className="resource-inline-form" onSubmit={event => {
      event.preventDefault(); const role = assignable.find(candidate => String(candidate.id) === selected);
      if (role && !mutation.isPending) { setSuccess(false); mutation.mutate({ kind: 'assignRole', employee, role }); }
    }}><SelectField label={t('employees.roleToAssign')} value={selected} disabled={mutation.isPending} onChange={event => { setSelected(event.target.value); mutation.reset(); }}>
      <option value="">{t('employees.chooseRole')}</option>{assignable.map(role => <option key={role.id} value={role.id}>{roleLabel(role.name ?? '')}</option>)}
    </SelectField><Button type="submit" loading={mutation.isPending && !removing} disabled={!assignable.some(role => String(role.id) === selected)}>{t('employees.assignRole')}</Button></form>}
    {removing && <ConfirmDialog title={t('employees.removeRole')} description={t('employees.removeRoleDescription', { role: roleLabel(removing.name ?? ''), name: employee.fullName })}
      hint={employee.id === account.data?.id ? t('employees.selfRoleWarning') : undefined} action={t('employees.removeRole')} pending={mutation.isPending}
      allowed={canChangeEmployeeRole(account.data, employee, removing, false)} error={mutation.isError ? employeeError(mutation.error) : undefined}
      onClose={() => setRemoving(null)} onConfirm={() => mutation.mutate({ kind: 'removeRole', employee, role: removing })} />}
  </Card>;
}
